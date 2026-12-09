# Community stats — design

## Why

Help people pick a template, and show what others train. Both were asked for on 2026-12-09.

## Goals

- Rank the built-in exercises and the built-in templates by how many people used them in the last 30 days.
- Show the rankings on Start, the Templates page and the Exercises list.
- Never show anything about one person.

## Non-goals

- No counting of custom exercises or custom templates, since their names can be personal.
- No live numbers. The stats can be up to a day old.
- No stats for people who never sign in. Their data never leaves the device.

## Anti-goals

- One heavy user deciding the list. The ranking is by people, not by workouts.
- Any query that lets a client read another person's records.

## Approaches

1. **Nightly summary (chosen):** pg_cron runs `refresh_community_stats()` once a night and writes a small `community_stats` table. Clients only read that table. It's cheap, matches the earlier decision to show only totals from a summary table, and is at most a day old.
2. **Live query:** a function adds everything up on every request. It's always current, but it gets slower as usage grows and every Start visit hits the database.
3. **Device uploads:** each app sends anonymous tallies. This duplicates server data and the tallies can be faked, so it was dropped.

## Server (migration)

- **Table:** `public.community_stats`
  - Columns: `kind` (`'exercise' | 'template'`), `item_id`, `rank`, `people` (nullable), `refreshed_at`.
  - Primary key: `(kind, item_id)`.
  - RLS allows select for anon and authenticated, with no write policies.
- **`refresh_community_stats()`:**
  - Runs as `security definer` with `search_path = ''`. Execute is revoked from public, anon and authenticated.
  - Scheduled nightly at 03:15 UTC with `cron.schedule`.
  - **Active users:** distinct `user_id` with a non-deleted `sessions` record whose `startedAt` falls in the last 30 days. People who opted out are excluded: a `settings` record `shareCommunityStats` whose value is `false`.
  - **Exercises:** distinct people per `sessionExercises.exerciseId` among those recent sessions, matched by user and `sessionId`. Ids that exist as any user's synced `exercises` record are excluded, because synced exercises are always custom.
  - **Templates:** distinct people per `sessions.templateId` that starts with `default-`.
  - **Threshold:** an item counts only if `people >= greatest(2, ceil(active_users * 0.05))`. This scales with the user base, as the user asked.
  - **Counts:** `people` is stored only when `active_users >= 50`, and is null below that, so small numbers are never shown.
  - **Output:** the top 20 per kind. The table is replaced in one transaction.

## Client

- **Setting:** `shareCommunityStats` (boolean, default true), added to the synced setting keys. Settings shows it as "Share my training in community stats" with one line on what is shared.
- **`src/community/community-stats.ts`:** `fetchCommunityStats()` reads the table through `getSupabase()`. It works signed out, and returns nothing when Supabase isn't configured or the request fails.
  - It caches the result in a device-only setting `communityStats` with the fetch time, and refetches at most every 12 hours.
  - It keeps only exercise ids found in the local seed.
- **`useCommunityStats()`:** reads the cache and starts a background refresh.
- **UI.** Every part is hidden when there are no stats.
  - **Start:** a "Popular with others" strip with the top 5 exercises. Each links to its exercise page and shows the people count when it exists.
  - **Start templates and the Templates page:** a "Popular" badge on templates in the top 3.
  - **Exercises list:** a "Popular" sort option that orders by community rank, with the rest after.
- **Help:** add a short paragraph to the privacy part of the help content.
- **What's new:** add a line to `WHATS_NEW`.

## Left to the builder

- The exact visuals, which follow the existing card and chip styles.
- Test fixtures.
- Whether the migration's SQL test lives in `supabase/tests`. It does if the existing tests run there.
