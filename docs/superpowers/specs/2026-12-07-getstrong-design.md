# GetStrong — design

Date: 2026-12-07
Status: approved 2026-12-07 (owner's answers 2026-12-07: background rest alerts via push; four set types; English only)

## Intent and why

GetStrong is a free workout tracker in the spirit of the Strong iOS app, rebuilt with a better UI.
It ships as a PWA (installable web app) so it costs nothing to publish — no $99/yr Apple fee,
no $25 Google fee, no store review. Users add it to their home screen and it behaves like an app.

The owner wants fast, reliable logging mid-workout, data that never gets lost, and more care for
the person than other trackers give: motivation, mental-health content and a journal.

## Goals

- Log a workout fast with sweaty hands: start session, timer runs, add exercises, tap sets done.
- Never lose data: offline-first, durable on-device storage, manual backup.
- Large exercise library with how-to text, worked muscles and a highlighted muscle diagram.
- Prefill sets/reps/weight from the last time the exercise was done.
- Templates: built-in defaults plus user-made workout days (e.g. "Pull Day").
- Progress graphs per exercise.
- Journal, motivation, and a help section that treats the user as a whole person.
- Themeable: 10 colour themes, Volt as default.

## Non-goals (for now)

- Accounts, login, cloud sync, social features (see Later). The only server in v1 is the small
  push service for rest-timer alerts.
- Native App Store / Play Store builds.
- AI coaching or auto-generated programmes.
- Nutrition tracking.

## Anti-goals (would be a failure even if it works)

- Losing a user's workout history.
- Logging that is slower or fussier than Strong.
- Paywalls or caps on templates/exercises (the #1 complaint about competitors).
- Mental-health content that reads as medical advice or replaces professional help.

## Constraints

- Runs in mobile Safari (iOS) and Chrome (Android) as an installed PWA; works fully offline.
- All data stored on the device; no network needed after first load.
- Package manager: bun.
- Free to host if possible: static app (e.g. Cloudflare Pages) plus a tiny push service.
- Language: English only. No i18n framework.

## Approaches considered

1. **PWA: React + Vite + Tailwind + shadcn/ui + Dexie (IndexedDB)** — chosen. Free to publish,
   one codebase for both platforms, IndexedDB + `navigator.storage.persist()` gives durable storage.
2. React Native / Expo native apps — better OS integration, but brings back store fees and review.
3. Plain web app on localStorage — simplest, but localStorage is small and can be evicted; rejected
   because data safety is a core goal.

## Decided

### Brand
- Name: **GetStrong**.
- App icon: "Rep Counter" — lime (#A3E635) barbell with three rep dots below (third faded), on a
  #0A0A0A rounded square. Source SVG: theme canvas https://claude.ai/artifact/8xGk4RvcyCEi8zGc7UQ5rm
  (artboard "Icon 18 · Rep Counter"). Needs: favicon (16/32), apple-touch-icon 180, PWA 192/512,
  maskable 512.
- Fonts: Space Grotesk (headings, big numbers) + Inter (body).

### Themes
- Default **Volt**: lime #A3E635 on true black (#0A0A0A bg, #161616 surface, #222222 surface 2,
  #2A2A2A border, #FAFAFA text, #A3A3A3 muted, #1A2E05 text-on-accent).
- Selectable: Forest, Emerald Slate, Ember, Electric, Crimson, Violet, Gold, Teal, Sage Light
  (the only light theme). Exact values below (also on the theme canvas).

| Theme | bg | surface | surface 2 | border | text | muted | accent | on-accent |
|---|---|---|---|---|---|---|---|---|
| Volt (default) | #0A0A0A | #161616 | #222222 | #2A2A2A | #FAFAFA | #A3A3A3 | #A3E635 | #1A2E05 |
| Forest | #18181B | #232327 | #2E2E33 | #34343A | #F4F4F5 | #A1A1AA | #22C55E | #052E14 |
| Emerald Slate | #0F172A | #1E293B | #283548 | #334155 | #F1F5F9 | #94A3B8 | #34D399 | #022C22 |
| Ember | #1C1917 | #292524 | #35302E | #44403C | #FAFAF9 | #A8A29E | #FB923C | #431407 |
| Electric | #0B1220 | #141D30 | #1C2740 | #26334F | #F1F5FF | #94A3C4 | #60A5FA | #0B1A33 |
| Crimson | #18181B | #232327 | #2E2E33 | #3A3A40 | #F4F4F5 | #A1A1AA | #F87171 | #3B0A0A |
| Violet | #13111C | #1E1A2B | #282338 | #342D48 | #F5F3FF | #A59FC0 | #A78BFA | #1E1040 |
| Gold | #141414 | #1F1F1F | #2A2A2A | #333333 | #FAFAFA | #A3A3A3 | #FACC15 | #2A2100 |
| Teal | #0F1A1C | #182629 | #213235 | #2B4044 | #ECFEFF | #94B5B8 | #2DD4BF | #042F2B |
| Sage Light | #F6F7F3 | #FFFFFF | #EEF0EA | #DADDD4 | #1A1C18 | #5F6559 | #15803D | #FFFFFF |

Done-set rows use the accent at ~14% opacity (10% on Sage Light). The mockups on the canvas guide
layout and feel; they are not a pixel spec. *(Builder's call, made in the design pass.)*

Icon SVG (viewBox 0 0 100 100):

```svg
<rect width="100" height="100" rx="22" fill="#0A0A0A"/>
<rect x="12" y="35" width="76" height="6" rx="3" fill="#A3E635"/>
<rect x="20" y="20" width="9" height="36" rx="3" fill="#A3E635"/>
<rect x="31" y="26" width="6" height="24" rx="2" fill="#A3E635"/>
<rect x="71" y="20" width="9" height="36" rx="3" fill="#A3E635"/>
<rect x="63" y="26" width="6" height="24" rx="2" fill="#A3E635"/>
<circle cx="36" cy="74" r="5" fill="#A3E635"/>
<circle cx="50" cy="74" r="5" fill="#A3E635"/>
<circle cx="64" cy="74" r="5" fill="#A3E635" fill-opacity=".35"/>
```
For 16/32 px favicons use thicker plates and dots (as on the canvas).
- Implemented as CSS variables mapped into Tailwind/shadcn tokens; theme choice saved on device.

### Features
1. **Exercise library** — search ("lat pulldown"), filter by muscle group/equipment. Each exercise:
   name, category, equipment, primary + secondary muscles, short how-to steps, and a front/back body
   diagram with worked muscles highlighted (red/accent). Seeded with the ~150 most common gym exercises.
   *Source (call made in the design pass):* import from free-exercise-db (public domain), keep the
   ~150 most common, shorten the how-to text to 3–5 steps. The muscle list is mapped to whatever
   body-diagram component is chosen, and that same list drives filters and custom exercises.
2. **Custom exercises** — user creates their own and assigns a category (e.g. Shoulders) and muscles.
3. **Templates** — user-made workout days with an ordered exercise list and default set count.
   Built-in default templates ship too; the owner will supply their exact exercises later.
4. **Live session** — start empty or from a template. Elapsed timer runs from start. Add/remove/
   reorder exercises and sets while open. Each set has a done check. "Previous" column shows the
   last session's set; new sets prefill from it.
   **Set types** (each exercise has one, chosen in the library; custom exercises pick one):
   - weight × reps (bench press)
   - bodyweight reps, optional added weight (pull-ups, dips)
   - time (plank)
   - distance + time (running, rowing)
   Progress graphs and 1RM use only the types where they make sense (1RM only for weight × reps).
5. **Rest timer** — starts when a set is checked; −15s / +15s / Skip. When rest ends:
   - App open: sound + screen flash, plus vibration where the browser supports it (Android).
   - App in background or phone locked: a Web Push notification.
   **Push service:** when a rest timer starts, the app sends the end time and its anonymous push
   subscription to a tiny server, which sends the push at that time; Skip or a change cancels or
   reschedules it. Suggested: a Cloudflare Worker with Durable Object alarms (check the free-tier
   limits before choosing). No accounts: the push subscription is the only identifier, and no workout
   data is sent. On iPhone this only works when GetStrong is installed to the home screen (iOS 16.4+)
   and the user has allowed notifications; the app asks at the first rest timer and explains why.
6. **Notes** — per-exercise note for this session; **sticky note** per exercise that shows in every
   session; a general comment on the whole session.
7. **History** — list of finished sessions; open to view or edit.
8. **Progress graphs** — per exercise: top weight, estimated 1RM, volume over time.
9. **Journal** — structured entries: date, mood, sleep, bodyweight, energy, free-text notes.
10. **Motivation** — rotating positive quotes (home screen, active session, finish screen).
11. **Help & why-train pages** — static articles:
    - FAQs on low motivation, getting back after a break, body image / body dysmorphia.
    - Why train: being in good shape in your 20s–30s pays off hugely later in life; effects on
      depression, mood, motivation, brain/thinking, happiness and energy.
    - Every mental-health page states it is not medical advice and links to real help
      (doctor, helplines). Claims must be sourced.
    - Helplines: Norway first (*call made in the design pass*: the owner is in Norway), plus an
      international helpline directory for everyone else.
12. **Settings** — theme picker, units, rest-timer default, data export/import (JSON), storage
    status (whether persistent storage was granted).

### Data and safety
- Dexie (IndexedDB) for all data; request `navigator.storage.persist()` on first run and show status.
- JSON export/import for manual backup. Schema versioned with Dexie migrations from day one.
- Active session state written to the DB on every change, so a reload or crash loses nothing.

### Navigation
Bottom tab bar: Home · History · Workout · Exercises · Profile (as on the theme mockups).
Journal, Help, Settings and Progress live under Home/Profile.

## Later (not in v1)
- Backend + cloud sync + login.
- Supersets, drop sets, warm-up sets, plate calculator.

## Left to the builder
- Folder structure, component breakdown, routing library, chart library.
- Dexie schema details (tables: exercises, templates, sessions, sets, notes, journal, settings — or better).
- Body diagram implementation (an existing MIT-licensed body-map component or a custom SVG).
- Exact copy for quotes and help pages, within the rules above.
- Test approach.
