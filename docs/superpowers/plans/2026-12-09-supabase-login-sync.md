# Supabase Login and Sync Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Optional email-link login that syncs all of a person's GetStrong data through Supabase, offline first, merging across devices.

**Architecture:** Dexie hooks record every local write in an `outbox` table. A sync engine pushes the outbox to one Supabase table, `records` (one jsonb row per local row, keyed by table and key), then pulls rows changed since its cursor and applies them where they are newer. Conflicts resolve per row by the newest client timestamp, both in a push RPC on the server and when applying pulls.

**Tech Stack:** React 18, Dexie 4, `@supabase/supabase-js` 2, Supabase Postgres with RLS, pgTAP for database tests, vitest with fake-indexeddb.

**Spec:** `docs/superpowers/specs/2026-12-09-supabase-login-sync-design.md`

## Global Constraints

- The app works fully without an account and without network; nothing awaits the network before local writes.
- Supabase project ref `lkizlpqujvyixrmnsrlb`, URL `https://lkizlpqujvyixrmnsrlb.supabase.co`.
- Client env: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (the publishable key). Both live in `.env.local` (git-ignored) and Vercel env. Never commit them; never put the secret or service-role key anywhere in the client or repo.
- Every server table has RLS; a user only reads and writes rows where `user_id = auth.uid()`.
- Migrations live in `supabase/migrations/`, applied with `supabase db push`.
- Synced tables: `sessions`, `sessionExercises`, `sets`, `templates`, `stickyNotes`, `journal`, `exercises` (only rows with `isCustom: true`), `settings` (only keys in `SYNCED_SETTING_KEYS`).
- `SYNCED_SETTING_KEYS = ['unit', 'showRpe', 'restDefaultSec', 'restByExercise', 'waterReminders', 'favoriteExerciseIds', 'exerciseSort', 'barWeight', 'weeklyGoal']`. Never sync `activeRest`, `restPushEnabled`, `exerciseSeedVersion` or the sync's own state.
- Strings are plain English in the components, like the rest of the codebase. Use the shared `confirmAction` dialog for sign out and delete account.
- Commit as the repo's configured identity; stage files by name.

## Review Focus

1. A row deleted on one device while offline, then edited on another: the newer action wins on both after sync (delete newer → gone everywhere; edit newer → row comes back).
2. A pulled row must not re-enter the outbox and bounce back to the server forever.
3. First sign-in on a device that already has workouts uploads everything, including data written before sync existed.
4. Signing in on a second device with its own local data keeps both devices' workouts (no wipe on pull).
5. Built-in exercises re-seeded by `src/db/exercise-sync.ts` and device-only settings never reach the server.

---

### Task 1: Database: `records` table, RLS and push RPC

**Files:**
- Create: `supabase/migrations/20261209120000_records.sql`
- Create: `supabase/tests/records.test.sql`

**Interfaces:**
- Produces table `public.records(user_id uuid default auth.uid(), table_name text, record_key text, data jsonb, client_updated_at bigint, deleted boolean default false, updated_at timestamptz default now(), primary key (user_id, table_name, record_key))`, index on `(user_id, updated_at)`.
- Produces RPC `push_records(rows jsonb) returns void`: `rows` is an array of `{table_name, record_key, data, client_updated_at, deleted}`; upserts each for `auth.uid()` only when the incoming `client_updated_at` is `>=` the stored one. `security invoker`.
- Produces RPC `delete_my_data() returns void`: deletes all of `auth.uid()`'s rows in `records`.
- Trigger sets `updated_at = clock_timestamp()` on insert and update.

- [ ] **Step 1: Write pgTAP tests** in `supabase/tests/records.test.sql` for: RLS hides another user's rows (set `request.jwt.claims` for two users); `push_records` ignores an older `client_updated_at`; `push_records` applies a newer one and bumps `updated_at`; `delete_my_data` leaves the other user's rows.
- [ ] **Step 2: Run** `supabase start && supabase test db`. Expected: FAIL, table missing.
- [ ] **Step 3: Write the migration.** RLS policies for select, insert, update, delete with `user_id = auth.uid()`; `grant execute` on both RPCs to `authenticated` only.
- [ ] **Step 4: Run** `supabase db reset && supabase test db`. Expected: all pass.
- [ ] **Step 5: Push** with `supabase db push` and check `supabase migration list` shows it applied remotely.
- [ ] **Step 6: Commit** the migration and test.

### Task 2: Local change tracking

**Files:**
- Modify: `src/db/db.ts` (version 3)
- Create: `src/sync/sync-scope.ts`, `src/sync/change-tracker.ts`
- Test: `src/sync/change-tracker.test.ts`

**Interfaces:**
- Produces Dexie tables `outbox: '[tableName+recordKey], at'` holding `OutboxEntry { tableName: string; recordKey: string; at: number; isDelete: boolean }` and `syncState: 'key'` holding `{ key: string; value: unknown }`.
- Produces `SYNCED_TABLES: readonly string[]`, `SYNCED_SETTING_KEYS`, `isSyncedRow(tableName: string, row: unknown): boolean` and `recordKeyOf(tableName: string, row: unknown): string` (key path per table: `id`, `exerciseId` for stickyNotes, `date` for journal, `key` for settings).
- Produces `installChangeTracking(db: GetStrongDb): void` (called once from `createDb`) and `runWithoutTracking<T>(work: () => Promise<T>): Promise<T>`.

- [ ] **Step 1: Write failing tests:**
  - `should queue a put when a session is added or updated` → one outbox entry `{ tableName: 'sessions', isDelete: false }`.
  - `should queue a delete when sets are deleted with a where clause` → entries with `isDelete: true` for each set.
  - `should ignore built-in exercises and device-only settings` → no entries for an exercise with `isCustom: false` or for setting `activeRest`.
  - `should not queue writes made inside runWithoutTracking`.
  - `should keep only the latest entry per row` → put then delete leaves one entry with `isDelete: true`.
- [ ] **Step 2: Run** `bunx vitest run src/sync/change-tracker.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** as a Dexie DBCore middleware (`db.use({ stack: 'dbcore', name: 'changeTracking', create })`) that wraps `mutate` on synced tables. For `add`/`put` it reads keys and values from the request; for `delete` and `deleteRange` it reads the keys being removed first (a `getMany`/range query in the same transaction). Collected entries are written to `outbox` once the transaction completes, with `Dexie.ignoreTransaction(() => db.outbox.bulkPut(entries))`, so existing transactions need no scope changes. `runWithoutTracking` sets a module flag the middleware checks.
- [ ] **Step 4: Run** the tests, then `bun run test`. Expected: all pass with no changes to existing transactions.
- [ ] **Step 5: Commit.**

### Task 3: Sync engine

**Files:**
- Create: `src/sync/sync-remote.ts`, `src/sync/sync-engine.ts`
- Test: `src/sync/sync-engine.test.ts`

**Interfaces:**
- Consumes Task 2's outbox, `syncState`, `runWithoutTracking`, `recordKeyOf`.
- Produces `interface RemoteRecord { tableName: string; recordKey: string; data: unknown | null; clientUpdatedAt: number; isDeleted: boolean; updatedAt: string }`.
- Produces `interface SyncRemote { push(records: Omit<RemoteRecord, 'updatedAt'>[]): Promise<void>; pull(since: string | undefined, limit: number): Promise<RemoteRecord[]> }`.
- Produces `syncNow(db: GetStrongDb, remote: SyncRemote): Promise<{ pushed: number; pulled: number }>` and `queueEverythingForUpload(db: GetStrongDb): Promise<number>`.
- Cursor key in `syncState`: `'pullCursor'` (the largest `updatedAt` applied). Batch size 500 for push and pull.

- [ ] **Step 1: Write failing tests** against an in-memory fake `SyncRemote` that applies the same newer-wins rule as `push_records`:
  - `should push queued rows and clear the outbox`.
  - `should pull rows from another device and apply them without queueing them again` (Review Focus 2).
  - `should delete a local row when the remote copy is deleted and newer` and `should keep a local edit that is newer than a remote delete` (Review Focus 1).
  - `should merge two devices' workouts` (two dbs, one fake remote, both end with both sessions; Review Focus 4).
  - `should upload rows written before tracking existed via queueEverythingForUpload` (Review Focus 3).
  - `should leave the outbox untouched when push fails`.
- [ ] **Step 2: Run** `bunx vitest run src/sync/sync-engine.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.** Push: read outbox in `at` order, load each current row, send `data` (null when deleted) with `clientUpdatedAt = entry.at`; delete sent entries only if their `at` is unchanged. Pull: page until fewer than the batch size; skip a remote row when the outbox holds a newer entry for it; apply puts and deletes inside `runWithoutTracking`; advance the cursor after each page.
- [ ] **Step 4: Run** the tests. Expected: PASS.
- [ ] **Step 5: Commit.**

### Task 4: Supabase client, auth and remote

**Files:**
- Modify: `package.json` (add `@supabase/supabase-js@^2`)
- Create: `src/sync/supabase-client.ts`, `src/sync/supabase-remote.ts`, `src/sync/use-auth.ts`
- Test: `src/sync/supabase-remote.test.ts`

**Interfaces:**
- Produces `getSupabase(): SupabaseClient | undefined` (undefined when env vars are missing, so the app runs without them).
- Produces `createSupabaseRemote(client: SupabaseClient): SyncRemote` mapping to `rpc('push_records')` and `from('records').select().gt('updated_at', since).order('updated_at').limit(limit)`.
- Produces `useAuth(): { status: 'unavailable' | 'loading' | 'signedOut' | 'signedIn'; email?: string }`, `sendSignInLink(email: string): Promise<void>` (`signInWithOtp` with `emailRedirectTo: window.location.origin + '/settings'`), `signOut(): Promise<void>`, `deleteAccountData(): Promise<void>` (calls `delete_my_data`, then signs out).

- [ ] **Step 1: Install** with `bun add @supabase/supabase-js` (review the lockfile diff; do not run package scripts).
- [ ] **Step 2: Write failing tests** for `createSupabaseRemote` with a stubbed client: push sends snake_case rows to `push_records`; pull maps snake_case rows back and passes `since` to `.gt`.
- [ ] **Step 3: Implement**, run tests. Expected: PASS.
- [ ] **Step 4: Commit.**

### Task 5: Sync scheduling and Account section

**Files:**
- Create: `src/sync/use-sync.ts`, `src/settings/AccountSection.tsx`
- Modify: `src/App.tsx` (run `useSync()` once), `src/settings/SettingsPage.tsx` (Account section first), `src/session/ActiveSessionPage.tsx` (request a sync after finish)
- Test: `src/settings/AccountSection.test.tsx`

**Interfaces:**
- Consumes `useAuth`, `syncNow`, `createSupabaseRemote`, `queueEverythingForUpload`.
- Produces `useSync(): void` and `requestSync(): void`, plus `useSyncStatus(): { lastSyncedAt?: number; isSyncing: boolean; error?: string }` read from `syncState` keys `'lastSyncedAt'` and `'lastError'`.
- Sync runs when: signed in at start, `online` event, window focus, `requestSync()`, and every 5 minutes while visible. On the first sign-in per device (`syncState` key `'uploadedUserId'` differs from the user id), run `queueEverythingForUpload` before syncing.
- Account section copy: signed out → heading "Account", text "Sign in to back up your workouts and use GetStrong on more devices. Everything keeps working without an account.", email field, button "Email me a sign-in link", then status "Check your email for the link.". Signed in → "Signed in as {email}", "Synced {relative time}" or "Not synced yet", buttons "Sync now", "Sign out", "Delete account data". When `getSupabase()` is undefined the section is hidden.

- [ ] **Step 1: Write failing tests** for `AccountSection` with a mocked `use-auth` module: signed-out form sends the link; signed-in view shows the email and status; "Delete account data" asks through `confirmAction` with title "Delete your account data?" and only calls `deleteAccountData` after confirming; "Sign out" confirms with "Sign out?" and message "Your workouts stay on this device."
- [ ] **Step 2: Implement**, run `bun run test`. Expected: PASS.
- [ ] **Step 3: Commit.**

### Task 6: Config, deploy and live check

**Files:**
- Modify: `supabase/config.toml` (auth email link expiry 3600 s, site URL and redirect URLs already set)
- Modify: `docs/superpowers/specs/2026-12-09-supabase-login-sync-design.md` (record the single `records` table and outbox rulings)

- [ ] **Step 1: Push auth config** with `supabase config push` and check the dashboard's redirect URLs include `https://getstrong.pladsen.dev` and `http://localhost:5179`.
- [ ] **Step 2: Vercel env:** add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` for Production and Preview (`vercel env add` if the CLI is linked; otherwise ask the user).
- [ ] **Step 3: Local check** in the dev server: sign in with a link, log a workout, see it as a row in `records` via `supabase db query --linked --read-only "select table_name, count(*) from records group by 1"`.
- [ ] **Step 4: Run** `bun run test`, `bun run build`, `bun run lint`. Expected: all pass.
- [ ] **Step 5: Commit and push** to main.
