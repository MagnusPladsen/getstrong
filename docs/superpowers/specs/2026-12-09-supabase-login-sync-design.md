# Supabase login and sync — design (draft)

Status: draft, waiting on approval and a free Supabase project slot.

## Intent

Optional login so people never lose their training and can use GetStrong on more than one device.
The app must keep working fully offline and without an account. Sync later feeds the community
stats (popular exercises and templates), which only ever read server-side aggregates.

## Goals

- Sign in with an emailed magic link. No passwords to manage.
- Everything in the local database syncs: sessions, session exercises, sets, templates, custom
  exercises, sticky notes, journal and synced settings.
- Works offline first: every write lands in Dexie, sync runs in the background when online.
- Signing in on a second device merges both devices' data, nothing is lost.
- Sign out keeps local data on the device; delete account removes server data.

## Non-goals

- Real-time collaboration or sharing workouts between users.
- Social features beyond the aggregate community stats.
- Syncing device-only settings (theme, install prompt state, rest-timer push subscription).

## Anti-goals

- The app must never block on the network or on login.
- No user can ever read another user's rows (row-level security on every table).
- No service-role key in the client or the repo.

## Approaches

1. **Row-level sync, last write wins (recommended).** Each synced row carries `updatedAt` and a
   `deletedAt` tombstone. Dexie hooks mark changed rows; a sync loop pushes them with upsert and
   pulls rows changed since the last pull. Conflicts resolve per row by the newest `updatedAt`.
   Small, fits the existing Dexie code, free on Supabase, and supports multi-device use.
2. **Backup snapshot to Supabase Storage.** Upload the existing JSON export after each workout and
   restore on a new device. Very little code, but two devices overwrite each other and nothing
   merges, and the community stats would need a separate pipeline.
3. **A sync engine (Dexie Cloud, PowerSync, ElectricSQL).** Handles conflicts for us, but adds a
   paid or separately hosted service and a second source of truth next to Supabase.

## Design (approach 1)

### Database

- Migrations live in `supabase/migrations/*.sql`, applied with `supabase db push`.
- One Postgres table per synced Dexie table, same columns in snake_case, plus `user_id uuid`
  (default `auth.uid()`), `updated_at timestamptz`, `deleted_at timestamptz`.
- Primary key `(user_id, id)`; the built-in exercise catalogue is not synced, only custom
  exercises and per-exercise sticky notes.
- RLS on every table: select, insert, update only where `user_id = auth.uid()`.
- A trigger sets `updated_at = now()` server side, so device clocks don't decide the pull cursor.

### Client

- `src/sync/supabase-client.ts`: the one client, created from `VITE_SUPABASE_URL` and
  `VITE_SUPABASE_ANON_KEY` (anon key only; set in Vercel env, never committed).
- Dexie version 3 adds `updatedAt` and `deletedAt` to every synced table, an index on
  `updatedAt`, and a `syncState` table (last pull cursor per table).
- Deletes become tombstones (`deletedAt` set), and all reads filter them out.
- Sync loop: on sign-in, on app focus, after a workout finishes, and every few minutes while
  online. Push rows with `updatedAt > lastPushedAt`, then pull rows with
  `updated_at > lastPulledAt`, applying a pulled row only if it is newer than the local one.
- First sign-in on a device with local data uploads it, then pulls; matching ids merge.
- Settings screen: an Account section with sign in, sync status ("Synced 2 min ago"),
  sign out and delete account.

### Testing

- Unit tests for the merge rules against fake-indexeddb and a fake remote.
- Migrations and RLS tested against a local Supabase (`supabase start`, Docker is available).

## Left to the builder

- Retry and back-off details, batch sizes, and how sync errors show in the UI.
- Whether sync uses one `sync` RPC or per-table upserts.

## Needs a decision

- A free Supabase project: the free plan allows two active projects and both are in use
  (CVApp, DameDev Studio). Pause one, or upgrade the plan.
