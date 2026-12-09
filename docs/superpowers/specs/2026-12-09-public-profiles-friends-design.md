# Public profiles and friends

## Why

Training is more fun with friends. People want to share a safe version of their profile and follow
what their friends lift, without exposing journal, food or body data.

## Goals

- A public profile at `/u/<username>` with shareable data only.
- Friends: add by username or from a profile link; both sides must accept; remove any time.
- Friend activity: Home shows the latest workout of up to 2 friends; a Friends page shows all;
  tapping a friend shows their recent workouts and links to their public profile.

## Non-goals and anti-goals

- No feed comments, likes or chat.
- Never share journal, food, protein, bodyweight, measurements, email, set weights or custom exercise names.
- Nothing is public unless the person turns it on. Signed-out people never publish.

## Approaches

1. **Client-published snapshot (picked).** The app builds a small JSON summary from local data and
   stores it in `public_profiles.snapshot`. Readers only get it through security-definer functions
   that check `is_public`. Cheap, works with the local-first XP engine, and only fields we choose leave the device.
2. Server-computed from `records`. Would need the XP engine in SQL and exposes more raw data to queries. Rejected.
3. Direct RLS reads of other people's rows. Harder to keep field-level privacy. Rejected.

## Design

- `public_profiles(user_id, username unique ^[a-z0-9_]{3,20}$, is_public default false, snapshot jsonb ≤ 16 KB, updated_at)`.
  Owner-only RLS.
- `friendships(id, requester, addressee, status pending|accepted, created_at)`, one row per pair.
  Parties can read and delete; creating and accepting only through functions.
- Functions: `get_public_profile(username)` (anon + authenticated), `send_friend_request(username)`
  (accepts a reverse pending request instead of duplicating; max 50 outgoing pending),
  `accept_friend_request(id)`, `list_friends()` (snapshot only for accepted friends whose profile is public).
- Snapshot: level, rank, week streak, workouts, minutes, records, earned achievement count and the 6 latest,
  last 5 workouts (name, date, minutes, exercise count, built-in exercise names).
- Published after each sync when the profile is public.
- Settings → Account → Public profile: username, on/off switch, copy link.
- Profile: "Share profile" shares the link when public, else the text summary; new "Friends" link.

## Left to the builder

Visual layout of the pages, follows existing card styles.
