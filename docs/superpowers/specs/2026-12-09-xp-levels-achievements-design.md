# XP, levels and achievements

Status: agreed direction, not built yet. Prototypes: the "Combined, clickable" row on the
GetStrong prototypes canvas (profile and finished-workout screens).

## Why

Make training feel rewarding from the first week and keep giving goals for years:

- Many level-ups and achievements in the first month.
- Each level costs a little more than the last.
- Level 100 takes about 10 years of steady training (3 workouts a week), so it is nearly out of reach.

## Rules that hold everywhere

- **XP is derived, never stored.** It is computed from sessions, sets, records and achievements.
  - This keeps it the same on every device after sync.
  - It gives existing users their level straight away on update: show a one-time "You're level N" welcome.
  - Changing the numbers later only needs a recompute.
- **Only finished workouts count.** A workout must have at least 3 completed sets to count.
- **Anti-farming caps per workout:**
  - At most 40 sets count.
  - At most 4 records count.
  - At most 2 workouts a day earn the finish bonus.
- **What counts as a completed set:**
  - It is marked done.
  - It has reps, or time or distance for timed types.
  - Warm-ups count at a reduced rate.

## XP sources

| Source | XP | Notes |
|---|---|---|
| Finish a workout | 50 | |
| Completed working set | 5 | Warm-up set: 2 |
| Each exercise in the workout | 10 | First time ever doing that exercise: 25 |
| Personal record | 25 | Weight, reps or est. 1RM; at most 4 count per workout |
| Beat your last time | 20 | Volume above the last session of the same template |
| Day streak | 10 × streak day, max 50 | From day 2. Up to 2 rest days in a row keep the streak alive |
| Weekly goal hit | 75 + 25 × (streak weeks − 1), max 275 | Paid once, when the week's goal is reached |
| Achievement | 50 / 150 / 400 / 1,000 / 2,500 | Common / Uncommon / Rare / Epic / Legendary |

A typical workout is worth 200–250 XP: 50 for finishing, 16 sets (80), 5 exercises (50), a record and beating last time. Streak and achievement bonuses come on top.

## Level curve

XP needed to go from level L to L+1 is `round10(150 + 40·L + L²)`. The maximum level is 100.

| Level | Cost of next level |
|---|---|
| 1 | 190 |
| 5 | 380 |
| 10 | 650 |
| 20 | 1,350 |
| 50 | 4,650 |
| 75 | 8,780 |
| 99 | 13,910 |

Total XP to reach level 100 is 541,250.

Simulated progress for a steady lifter. Assumptions:
- 3 workouts a week at about 215 XP each;
- weekly goal streaks;
- achievement XP front-loaded: 2,600 in month 1, then tapering.

| Time | Level | Next level costs |
|---|---|---|
| 1 month | 13 | 840 |
| 3 months | 22 | 1,510 |
| 6 months | 29 | 2,150 |
| 1 year | 39 | 3,230 |
| 2 years | 52 | 4,930 |
| 5 years | 75 | 8,780 |
| ~10 years | 100 | max |

That is about one level per workout in the first month, one every 2–3 weeks after a year, and one a month in later years.

## Ranks

Each rank gives a name to a band of levels, so there is always a long-range goal. They could later unlock profile ring colours.

| Rank | From level | Reached at (steady lifter) |
|---|---|---|
| Rookie | 1 | start |
| Iron | 5 | week 1–2 |
| Steel | 10 | ~3 weeks |
| Titanium | 20 | ~3 months |
| Carbon | 35 | ~9 months |
| Diamond | 50 | ~2 years |
| Master | 65 | ~3.5 years |
| Legend | 80 | ~6 years |
| Mythic | 100 | ~10 years |

## Achievements

About 86 achievements, each with a tier that sets its XP and colour: Common (grey, 50), Uncommon (lime, 150), Rare (blue, 400), Epic (purple, 1,000), Legendary (gold, 2,500). Most Common and Uncommon ones fall in the first month (about 25–30 of them), and the higher tiers spread out over years.

| Group | Steps (tier) |
|---|---|
| Getting started | First workout, first template, first custom exercise, profile photo, first bodyweight log, first journal note, first timed set, first full week goal, sign in to sync (all Bronze) |
| Workouts finished | 5, 10 (C) · 25 (U) · 50, 100 (R) · 250 (E) · 500, 1,000 (L) |
| Sets completed | 50, 100 (C) · 500 (U) · 1k, 2.5k (R) · 5k (E) · 10k, 25k (L) |
| Total lifted | 1 t, 5 t (C) · 10 t (U) · 25 t, 50 t (R) · 100 t, 250 t (E) · 500 t, 1,000 t (L) |
| Personal records | 1, 5 (C) · 10 (U) · 25 (R) · 50, 100 (E) · 250 (L) |
| Weekly goal streak | 2 (C) · 4 (U) · 8, 12 (R) · 26 (E) · 52, 104 (L) |
| Day streak | 3, 5 (C) · 7 (U) · 14 (R) · 30 (E) |
| Exercise variety | 5, 10 (C) · 25 (U) · 50 (R) · 100 (E) |
| Time trained | 10 h (C) · 50 h (U) · 100 h (R) · 500 h (E) |
| Strength vs bodyweight | Bench 1× BW (R) · Squat 1.5× BW (R) · Deadlift 2× BW (R) · Bench 1.5× / Squat 2× / Deadlift 2.5× BW (E) |
| Strength clubs | Bench 100 kg, squat 140 kg, deadlift 180 kg (R) · total 500 kg (E) |
| Habits | Early bird ×10 (before 07:00), night owl ×10 (after 21:00), double day, comeback after 14+ days off, full week of all major muscle groups (U) |
| Body | Log bodyweight 7 days, 30 times (C/U) |

Every achievement is clickable and opens its own screen, earned or not. It shows the badge in its tier colour, tier and XP, what to do, how to get it, the date earned or a progress bar with what is left, and the series it belongs to. An all-achievements page lists every one with filters (all, earned, close to it, locked) and a tier legend. The profile shows the newest earned ones plus the next one close to unlock.

## Screens

These are in the prototypes.

- **Profile:**
  - XP ring around the photo, with a level badge and an XP bar.
  - Streak card.
  - Totals tiles, chart and achievement bubbles; every one opens its own screen: level, streak, workouts, lifted, records and achievements, plus a full screen for each achievement (earned or not: tier, XP, progress, how to get it, its series) and a page listing all achievements.
- **Finished workout:**
  - Confetti.
  - The XP bar fills, then the new level pops in.
  - "How you earned it" shows the breakdown.
  - Big stat tiles, plus buttons to records, vs last time, streak, muscles and goals.

## Left to the builder

- Exact achievement list text and icons.
- How "beat your last time" picks the comparison session when there is no template.
- Whether XP from deleted workouts is clawed back (proposed: yes, since XP is derived).
