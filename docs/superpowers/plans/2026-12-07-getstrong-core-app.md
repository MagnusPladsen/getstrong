# GetStrong Core App Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** An installable, offline-first GetStrong PWA where a user can browse/search the exercise library, manage templates, log a live session with prefilled sets, notes and an in-app rest timer, see history, change theme and back up data.

**Architecture:** Single-page React app, no server. All data lives in IndexedDB through one Dexie database; repository modules (`*-repo.ts`) are the only code that touches Dexie, and UI reads through `useLiveQuery`. Every edit in a live session is written immediately, so a reload never loses work. A service worker (vite-plugin-pwa) makes it work offline.

**Tech Stack:** bun, Vite 6, React 18.3.1, TypeScript (strict), Tailwind CSS v4, shadcn/ui, React Router 7, Dexie 4 + dexie-react-hooks, react-body-highlighter 2.0.5, vite-plugin-pwa + @vite-pwa/assets-generator, Vitest + @testing-library/react + fake-indexeddb + jsdom.

**Spec:** `docs/superpowers/specs/2026-12-07-getstrong-design.md`

**Out of scope for this plan (own plans later):**
- Plan B: progress graphs, journal, motivation quotes, help & why-train pages.
- Plan C: Web Push service for rest-timer alerts while the phone is locked.

## Global Constraints

- Package manager: **bun** (`bun add`, `bun run`, `bunx`). Never npm/yarn.
- Language: English only, no i18n framework.
- Must work fully offline after first load in iOS Safari and Android Chrome, installed to home screen.
- Fonts: **Space Grotesk** (headings, big numbers) + **Inter** (body), self-hosted via `@fontsource/space-grotesk` and `@fontsource/inter` (no network font calls — offline).
- Default theme **Volt**; theme values copied exactly from the spec's theme table.
- Weights stored in **kg**; display converts when the unit setting is `lb` (1 kg = 2.20462 lb).
- Touch targets ≥ 44 px. Bottom tab bar: Home · History · Workout · Exercises · Profile.
- Never hard-delete exercises or templates that past sessions reference (archive instead).
- Git: personal repo. Before the first commit run `git config --local user.name "Magnus Pladsen"` and `git config --local user.email "93226629+MagnusPladsen@users.noreply.github.com"`. Commit with the `/commit` skill, staging named files only (never `git add -A`). Never push.
- TypeScript strict; no `any` in repo code.

## Review Focus

1. **Reload or crash mid-session** → reopening the app shows the same active session with every set and note intact. Test in Task 8.
2. **Comma decimals ("82,5") from Norwegian keyboards** → parsed as 82.5; empty input → `undefined`, not 0. Test in Task 11.
3. **Exercise never done before** → no prefill, "Previous" shows "—", nothing throws. Test in Task 9.
4. **Importing a broken, foreign or newer-version backup** → rejected with a readable error and existing data untouched. Test in Task 14.
5. **Archived custom exercise used in old sessions** → history still shows its name; it disappears from search and pickers. Test in Task 6.

---

## File Structure

```
getstrong/
  index.html
  vite.config.ts                 # react, tailwind, pwa plugins; vitest config
  pwa-assets.config.ts           # icon generation from public/icon.svg
  public/icon.svg                # Rep Counter icon (spec SVG)
  scripts/build-exercise-seed.ts # free-exercise-db -> src/exercises/exercise-seed.json
  scripts/common-exercises.txt   # allowlist of ~150 exercise names
  src/
    main.tsx  App.tsx  index.css
    test/setup.ts                # fake-indexeddb/auto, jest-dom
    lib/parse-number.ts
    lib/units.ts
    theme/themes.ts  theme/apply-theme.ts  theme/use-theme.ts
    db/types.ts  db/db.ts  db/storage-persist.ts  db/seed.ts
    exercises/exercise-seed.json  exercises/default-templates.ts
    exercises/exercise-repo.ts  exercises/muscles.ts
    exercises/ExerciseListPage.tsx  exercises/ExerciseDetailPage.tsx
    exercises/ExerciseForm.tsx  exercises/MuscleDiagram.tsx
    templates/template-repo.ts  templates/TemplatesPage.tsx  templates/TemplateEditorPage.tsx
    session/session-repo.ts  session/prefill.ts  session/notes-repo.ts
    session/ActiveSessionPage.tsx  session/ExerciseCard.tsx  session/SetRow.tsx
    session/ElapsedTimer.tsx  session/ExercisePicker.tsx
    rest-timer/rest-timer.ts  rest-timer/use-rest-timer.ts
    rest-timer/RestTimerBanner.tsx  rest-timer/rest-alert.ts
    history/HistoryPage.tsx  history/SessionDetailPage.tsx
    settings/settings-repo.ts  settings/backup.ts  settings/SettingsPage.tsx
    home/HomePage.tsx  profile/ProfilePage.tsx
    components/ui/               # shadcn-generated
    components/TabBar.tsx
```

Tests sit next to their module as `*.test.ts(x)`.

---

### Task 1: Project scaffold, app shell and tab bar

**Files:**
- Create: project via Vite template, `src/App.tsx`, `src/components/TabBar.tsx`, `src/test/setup.ts`, `vite.config.ts`
- Test: `src/App.test.tsx`

**Interfaces:**
- Produces: routes `/` (Home), `/history`, `/history/:sessionId`, `/workout`, `/exercises`, `/exercises/:exerciseId`, `/exercises/new`, `/templates`, `/templates/:templateId`, `/profile`, `/settings`. Placeholder page components for each until their task.
- Produces: `bun run test` (vitest run), `bun run dev`, `bun run build`.

- [ ] **Step 1: Scaffold** — in `~/git/getstrong` (the `docs/` folder already exists): `bun create vite . --template react-ts`, pin `react@18.3.1 react-dom@18.3.1`, add `tailwindcss @tailwindcss/vite react-router@7 @fontsource/inter @fontsource/space-grotesk`, dev deps `vitest jsdom @testing-library/react @testing-library/jest-dom @testing-library/user-event fake-indexeddb`. Run `bunx shadcn@latest init` (base color neutral, CSS variables on). `git init`, set the local identity from Global Constraints, add `.gitignore` (node_modules, dist).
- [ ] **Step 2: Configure Vitest** in `vite.config.ts`: `environment: 'jsdom'`, `setupFiles: ['src/test/setup.ts']`, `globals: true`. `setup.ts` imports `fake-indexeddb/auto` and `@testing-library/jest-dom/vitest`.
- [ ] **Step 3: Write the failing test**

```tsx
test('tab bar shows the five tabs and marks the active one', () => {
  render(<MemoryRouter initialEntries={['/workout']}><App /></MemoryRouter>);
  for (const label of ['Home', 'History', 'Workout', 'Exercises', 'Profile'])
    expect(screen.getByRole('link', { name: label })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Workout' })).toHaveAttribute('aria-current', 'page');
});
```

- [ ] **Step 4: Run** `bun run test src/App.test.tsx` — expect FAIL (App has no tab bar).
- [ ] **Step 5: Implement** `App` (routes above, `TabBar` fixed bottom, 72 px tall, icons as inline stroke SVGs like the mockups, `NavLink` for `aria-current`). `main.tsx` wraps `App` in `BrowserRouter` and imports the two fontsource packages.
- [ ] **Step 6: Run** `bun run test` — expect PASS. `bun run build` — expect success.
- [ ] **Step 7: Commit** — "chore: scaffold GetStrong app shell with tab bar".

### Task 2: Themes

**Files:**
- Create: `src/theme/themes.ts`, `src/theme/apply-theme.ts`, `src/theme/use-theme.ts`
- Modify: `src/index.css` (map CSS vars into Tailwind/shadcn tokens), `src/main.tsx`
- Test: `src/theme/themes.test.ts`

**Interfaces:**
- Produces: `type ThemeName = 'volt'|'forest'|'emerald-slate'|'ember'|'electric'|'crimson'|'violet'|'gold'|'teal'|'sage-light'`
- Produces: `interface ThemeColors { bg; surface; surface2; border; text; muted; accent; onAccent: string }`, `const THEMES: Record<ThemeName, { label: string; isLight: boolean; colors: ThemeColors }>`, `const DEFAULT_THEME: ThemeName = 'volt'`
- Produces: `applyTheme(name: ThemeName, root?: HTMLElement): void` — sets `--gs-bg`, `--gs-surface`, `--gs-surface-2`, `--gs-border`, `--gs-text`, `--gs-muted`, `--gs-accent`, `--gs-on-accent`, and `color-scheme`.
- Produces: `useTheme(): { theme: ThemeName; setTheme(name: ThemeName): void }` — persisted in `localStorage['gs-theme']` (read before first paint in `main.tsx` to avoid a flash; wrapped in try/catch).

- [ ] **Step 1: Write the failing tests**

```ts
test('has the ten themes with Volt as default', () => {
  expect(Object.keys(THEMES)).toHaveLength(10);
  expect(DEFAULT_THEME).toBe('volt');
  expect(THEMES.volt.colors).toEqual({ bg: '#0A0A0A', surface: '#161616', surface2: '#222222',
    border: '#2A2A2A', text: '#FAFAFA', muted: '#A3A3A3', accent: '#A3E635', onAccent: '#1A2E05' });
  expect(THEMES['sage-light'].isLight).toBe(true);
});
test('applyTheme writes CSS variables', () => {
  applyTheme('ember', document.documentElement);
  expect(document.documentElement.style.getPropertyValue('--gs-accent')).toBe('#FB923C');
});
```

- [ ] **Step 2: Run** — expect FAIL.
- [ ] **Step 3: Implement** with every value from the spec's theme table. In `index.css` point shadcn tokens at the `--gs-*` vars (`--background: var(--gs-bg)`, `--primary: var(--gs-accent)`, `--primary-foreground: var(--gs-on-accent)`, `--card: var(--gs-surface)`, `--muted-foreground: var(--gs-muted)`, `--border: var(--gs-border)`).
- [ ] **Step 4: Run** — expect PASS.
- [ ] **Step 5: Commit** — "feat: add ten colour themes with Volt default".

### Task 3: Database schema and persistent storage

**Files:**
- Create: `src/db/types.ts`, `src/db/db.ts`, `src/db/storage-persist.ts`, `src/settings/settings-repo.ts`
- Test: `src/db/db.test.ts`, `src/db/storage-persist.test.ts`, `src/settings/settings-repo.test.ts`

**Interfaces:**
- Produces types:

```ts
type SetType = 'weight_reps' | 'bodyweight_reps' | 'time' | 'distance_time';
type MuscleGroup = 'chest'|'back'|'shoulders'|'arms'|'legs'|'core'|'cardio'|'full_body';
type Muscle = 'abdominals'|'abductors'|'adductors'|'biceps'|'calves'|'chest'|'forearms'|'glutes'|
  'hamstrings'|'lats'|'lower_back'|'middle_back'|'neck'|'quadriceps'|'shoulders'|'traps'|'triceps';
interface Exercise { id: string; name: string; group: MuscleGroup; equipment: string;
  primaryMuscles: Muscle[]; secondaryMuscles: Muscle[]; instructions: string[];
  setType: SetType; isCustom: boolean; archived: boolean }
interface Template { id: string; name: string; isDefault: boolean; archived: boolean;
  exercises: { exerciseId: string; sets: number }[]; updatedAt: number }
interface Session { id: string; name: string; templateId?: string; startedAt: number; endedAt?: number; comment: string }
interface SessionExercise { id: string; sessionId: string; exerciseId: string; order: number; note: string }
interface SetEntry { id: string; sessionId: string; sessionExerciseId: string; exerciseId: string; order: number;
  weightKg?: number; reps?: number; durationSec?: number; distanceM?: number; done: boolean; completedAt?: number }
interface StickyNote { exerciseId: string; text: string; updatedAt: number }
interface Setting { key: string; value: unknown }
```

- Produces: `class GetStrongDb extends Dexie` with tables `exercises`, `templates`, `sessions`, `sessionExercises`, `sets`, `stickyNotes`, `settings`; version 1 indexes:
  `exercises: 'id, name, group, isCustom, archived'`, `templates: 'id, name, archived'`, `sessions: 'id, startedAt, endedAt'`, `sessionExercises: 'id, sessionId, exerciseId, [sessionId+order]'`, `sets: 'id, sessionId, sessionExerciseId, exerciseId, [sessionExerciseId+order]'`, `stickyNotes: 'exerciseId'`, `settings: 'key'`.
- Produces: `createDb(name = 'getstrong'): GetStrongDb`, `export const db = createDb()`, `newId(): string` (crypto.randomUUID). Repos take `db: GetStrongDb` as first parameter so tests use `createDb(uniqueName)`.
- Produces: `requestPersistentStorage(): Promise<'granted'|'denied'|'unsupported'>`, `getPersistenceStatus(): Promise<'granted'|'not-granted'|'unsupported'>`.
- Produces (in `src/settings/settings-repo.ts`, created here because Tasks 9 and 12 need it): `getSetting<T>(db, key: string, fallback: T): Promise<T>`, `setSetting(db, key: string, value: unknown): Promise<void>`. Keys: `unit` ('kg'|'lb', default 'kg'), `restDefaultSec` (default 90), `activeRest`.

- [ ] **Step 1: Write the failing tests** — `createDb('t1')` opens with all seven table names; `requestPersistentStorage()` returns `'unsupported'` when `navigator.storage` is undefined and `'granted'` when a stubbed `navigator.storage.persist` resolves `true`; `getSetting(db, 'unit', 'kg')` returns `'kg'` until `setSetting(db, 'unit', 'lb')`.
- [ ] **Step 2: Run** — expect FAIL.
- [ ] **Step 3: Implement.** `main.tsx` calls `requestPersistentStorage()` once on startup.
- [ ] **Step 4: Run** — expect PASS.
- [ ] **Step 5: Commit** — "feat: add Dexie schema and persistent storage request".

### Task 4: Exercise seed and default templates

**Files:**
- Create: `scripts/build-exercise-seed.ts`, `scripts/common-exercises.txt`, `src/exercises/exercise-seed.json` (generated, committed), `src/exercises/default-templates.ts`, `src/db/seed.ts`
- Test: `src/db/seed.test.ts`, `scripts/build-exercise-seed.test.ts`

**Interfaces:**
- Consumes: types and `createDb` from Task 3.
- Produces: `mapExercise(raw: FreeExerciseDbEntry): Exercise` (pure, exported from the script), `seedIfEmpty(db): Promise<void>`, `DEFAULT_TEMPLATES: { name: string; exerciseNames: string[]; sets: number }[]`.

Source: `https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/dist/exercises.json` (Unlicense / public domain). The script downloads it, keeps only names listed in `common-exercises.txt` (one exact name per line, ~150 lines, written by the implementer — must include Barbell Bench Press - Medium Grip, Barbell Squat, Barbell Deadlift, Wide-Grip Lat Pulldown, Pullups, Standing Military Press, Dumbbell Bicep Curl, Triceps Pushdown, Leg Press, Seated Cable Rows, Plank, Running, Treadmill; adjust spelling to the dataset), and **exits non-zero listing any name not found**.

Mapping rules for `mapExercise`:
- `id` = dataset id; `instructions` = first 5 entries; `isCustom: false`, `archived: false`.
- Muscles: dataset `'lower back'` → `lower_back`, `'middle back'` → `middle_back`, rest unchanged.
- `setType`: dataset `category === 'cardio'` → `distance_time`; name contains "Plank" or "Hold" → `time`; `equipment === 'body only'` → `bodyweight_reps`; else `weight_reps`.
- `group` from first primary muscle: chest→chest; lats/middle_back/lower_back/traps→back; shoulders/neck→shoulders; biceps/triceps/forearms→arms; quadriceps/hamstrings/glutes/calves/adductors/abductors→legs; abdominals→core; cardio category → cardio.
- Default templates (placeholders until the owner supplies real ones): **Push Day** (Barbell Bench Press - Medium Grip, Standing Military Press, Triceps Pushdown), **Pull Day** (Wide-Grip Lat Pulldown, Seated Cable Rows, Dumbbell Bicep Curl), **Leg Day** (Barbell Squat, Leg Press, Barbell Deadlift) — 3 sets each, `isDefault: true`.

- [ ] **Step 1: Write the failing tests**

```ts
test('mapExercise maps a cardio entry to distance_time', () => {
  expect(mapExercise({ ...rawRunning }).setType).toBe('distance_time');
});
test('mapExercise maps body-only to bodyweight_reps and planks to time', () => { /* Pullups, Plank */ });
test('mapExercise converts "middle back" and caps instructions at 5', () => { /* ... */ });
test('seedIfEmpty inserts the seed and default templates once', async () => {
  const db = createDb('seed-1');
  await seedIfEmpty(db); await seedIfEmpty(db);
  expect(await db.exercises.count()).toBe(seed.length);
  expect((await db.templates.toArray()).map(t => t.name).sort()).toEqual(['Leg Day', 'Pull Day', 'Push Day']);
});
```

- [ ] **Step 2: Run** — expect FAIL.
- [ ] **Step 3: Implement** script + mapping; run `bun scripts/build-exercise-seed.ts` and commit the JSON. `seedIfEmpty` resolves template `exerciseNames` to ids and throws if one is missing. Call it from `main.tsx` after the DB opens.
- [ ] **Step 4: Run** — expect PASS; the JSON has 140–160 entries.
- [ ] **Step 5: Commit** — "feat: seed ~150 exercises from free-exercise-db and default templates".

### Task 5: Exercise library — search, list, detail and muscle diagram

**Files:**
- Create: `src/exercises/exercise-repo.ts`, `src/exercises/muscles.ts`, `src/exercises/ExerciseListPage.tsx`, `src/exercises/ExerciseDetailPage.tsx`, `src/exercises/MuscleDiagram.tsx`
- Test: `src/exercises/exercise-repo.test.ts`, `src/exercises/MuscleDiagram.test.tsx`

**Interfaces:**
- Produces: `searchExercises(db, query: string, filters?: { group?: MuscleGroup; equipment?: string }): Promise<Exercise[]>` — case-insensitive, every whitespace-separated query word must appear in the name, excludes archived, sorted by name.
- Produces: `listEquipment(db): Promise<string[]>` — distinct equipment values of non-archived exercises, sorted.
- Produces: `getExercise(db, id: string): Promise<Exercise | undefined>` (includes archived).
- Produces: `MUSCLE_TO_DIAGRAM: Record<Muscle, string[]>` mapping to react-body-highlighter slugs: abdominals→['abs','obliques'], abductors→['abductors'], adductors→['adductor'], biceps→['biceps'], calves→['calves'], chest→['chest'], forearms→['forearm'], glutes→['gluteal'], hamstrings→['hamstring'], lats→['upper-back'], lower_back→['lower-back'], middle_back→['upper-back'], neck→['neck'], quadriceps→['quadriceps'], shoulders→['front-deltoids','back-deltoids'], traps→['trapezius'], triceps→['triceps'].
- Produces: `<MuscleDiagram primary={Muscle[]} secondary={Muscle[]} />` — front and back views side by side; primary in `#EF4444`, secondary in `#EF4444` at 50% opacity; `role="img"` with an aria-label listing the muscles.

- [ ] **Step 1: Write the failing tests**

```ts
test('search finds Lat Pulldown from "lat pull"', async () => {
  expect((await searchExercises(db, 'lat pull')).map(e => e.name)).toContain('Wide-Grip Lat Pulldown');
});
test('search filters by group and equipment and hides archived', async () => { /* ... */ });
test('MuscleDiagram labels the worked muscles', () => {
  render(<MuscleDiagram primary={['lats']} secondary={['biceps']} />);
  expect(screen.getByRole('img', { name: /lats.*biceps/i })).toBeInTheDocument();
});
```

- [ ] **Step 2: Run** — expect FAIL.
- [ ] **Step 3: Implement.** `bun add react-body-highlighter@2.0.5`. List page: search box (autofocus off on mobile), group filter chips, equipment select, rows with name + group + equipment, "+" button to `/exercises/new`. Detail page: name, chips for muscles, `MuscleDiagram`, numbered instructions, sticky note (from Task 10, leave a slot), "Edit" for custom exercises.
- [ ] **Step 4: Run** — expect PASS.
- [ ] **Step 5: Commit** — "feat: exercise library search, detail and muscle diagram".

### Task 6: Custom exercises

**Files:**
- Modify: `src/exercises/exercise-repo.ts`
- Create: `src/exercises/ExerciseForm.tsx`
- Test: `src/exercises/exercise-repo.test.ts`

**Interfaces:**
- Produces: `createCustomExercise(db, input: { name: string; group: MuscleGroup; equipment: string; primaryMuscles: Muscle[]; secondaryMuscles: Muscle[]; setType: SetType; instructions?: string[] }): Promise<Exercise>` — trims name; throws `Error('Name is required')` when empty and `Error('An exercise with this name already exists')` on a case-insensitive clash with a non-archived exercise.
- Produces: `updateCustomExercise(db, id, patch: Partial<…same input…>): Promise<void>` (throws for non-custom), `archiveExercise(db, id): Promise<void>`.

- [ ] **Step 1: Write the failing tests** — create → appears in search under its group; duplicate name rejected; empty name rejected; **Review Focus 5:** archive an exercise that a finished session uses → `searchExercises` no longer returns it, `getExercise` still returns its name.
- [ ] **Step 2: Run** — expect FAIL.
- [ ] **Step 3: Implement** repo functions and `ExerciseForm` (name, group select, equipment, muscle multi-select from the `Muscle` list, set type select with labels "Weight × reps", "Bodyweight reps", "Time", "Distance + time"). Used by `/exercises/new` and edit.
- [ ] **Step 4: Run** — expect PASS.
- [ ] **Step 5: Commit** — "feat: create, edit and archive custom exercises".

### Task 7: Templates

**Files:**
- Create: `src/templates/template-repo.ts`, `src/templates/TemplatesPage.tsx`, `src/templates/TemplateEditorPage.tsx`, `src/session/ExercisePicker.tsx`
- Test: `src/templates/template-repo.test.ts`

**Interfaces:**
- Produces: `listTemplates(db): Promise<Template[]>` (non-archived, defaults first then by name), `createTemplate(db, name: string): Promise<Template>`, `updateTemplate(db, id, patch: { name?: string; exercises?: Template['exercises'] }): Promise<void>`, `duplicateTemplate(db, id): Promise<Template>` (name + " (copy)", `isDefault: false`), `archiveTemplate(db, id): Promise<void>`.
- Produces: `<ExercisePicker onPick={(exercise: Exercise) => void} onClose={() => void} />` — full-screen sheet with the Task 5 search; reused by Task 11.

- [ ] **Step 1: Write the failing tests** — create, rename, set exercise list with set counts, reorder persists order, duplicate a default template gives an editable copy, archive hides it.
- [ ] **Step 2: Run** — expect FAIL.
- [ ] **Step 3: Implement** repo + pages. Templates are reachable from Workout tab ("Start from template") and Home. Editor: name field, ordered exercise list with set count stepper (1–10), drag handle or up/down buttons, "Add exercise" opens `ExercisePicker`.
- [ ] **Step 4: Run** — expect PASS.
- [ ] **Step 5: Commit** — "feat: workout templates with editor".

### Task 8: Session repository

**Files:**
- Create: `src/session/session-repo.ts`
- Test: `src/session/session-repo.test.ts`

**Interfaces:**
- Consumes: `buildPrefilledSet` from Task 9 (Task 8 first ships with empty sets; Task 9 wires prefill in).
- Produces:
  - `startSession(db, opts: { templateId?: string; now?: number }): Promise<Session>` — throws `Error('A workout is already in progress')` if an active session exists; from a template it creates one `SessionExercise` per template exercise with `sets` empty `SetEntry`s; name = template name or "Workout".
  - `getActiveSession(db): Promise<Session | undefined>` (no `endedAt`).
  - `addExerciseToSession(db, sessionId, exerciseId): Promise<SessionExercise>` — appended, with one set.
  - `removeExerciseFromSession(db, sessionExerciseId): Promise<void>` (deletes its sets).
  - `moveExercise(db, sessionExerciseId, direction: 'up'|'down'): Promise<void>`.
  - `addSet(db, sessionExerciseId): Promise<SetEntry>`, `updateSet(db, setId, patch: Pick<SetEntry,'weightKg'|'reps'|'durationSec'|'distanceM'>): Promise<void>`, `removeSet(db, setId): Promise<void>`, `moveSet(db, setId, direction: 'up'|'down'): Promise<void>`.
  - `toggleSetDone(db, setId, now?: number): Promise<SetEntry>` — sets `completedAt` when done.
  - `finishSession(db, sessionId, now?: number): Promise<void>` — drops sets that are not done and have no values; drops exercises left with no sets.
  - `discardSession(db, sessionId): Promise<void>`.
  - `getSessionDetail(db, sessionId): Promise<{ session: Session; exercises: { sessionExercise: SessionExercise; exercise: Exercise; sets: SetEntry[] }[] }>`.

- [ ] **Step 1: Write the failing tests** — start from template creates exercises and sets in order; second `startSession` throws; add/remove/move exercise; add/update/remove/move set; toggle done sets `completedAt`; finish removes empty sets; **Review Focus 1:** write sets and mark some done, then `createDb` again with the same name → `getActiveSession` and `getSessionDetail` return identical data.
- [ ] **Step 2: Run** — expect FAIL.
- [ ] **Step 3: Implement** using Dexie transactions for multi-table writes.
- [ ] **Step 4: Run** — expect PASS.
- [ ] **Step 5: Commit** — "feat: session repository with crash-safe writes".

### Task 9: Previous sets and prefill

**Files:**
- Create: `src/session/prefill.ts`, `src/lib/units.ts`
- Modify: `src/session/session-repo.ts` (`addSet`, `addExerciseToSession`, `startSession` use prefill)
- Test: `src/session/prefill.test.ts`, `src/lib/units.test.ts`

- Produces: `kgToDisplay(kg: number, unit: 'kg'|'lb'): number` (1 decimal), `displayToKg(value: number, unit: 'kg'|'lb'): number`.

**Interfaces:**
- Produces: `getPreviousSets(db, exerciseId: string, beforeSessionId?: string): Promise<SetEntry[]>` — done sets from the most recent **finished** session (by `startedAt`) containing the exercise, excluding `beforeSessionId`, ordered by `order`; `[]` when none.
- Produces: `buildPrefilledSet(previous: SetEntry[], current: SetEntry[], index: number): Pick<SetEntry,'weightKg'|'reps'|'durationSec'|'distanceM'>` — values of `previous[index]`; else the last of `current`; else all undefined.
- Produces: `formatPrevious(set: SetEntry | undefined, setType: SetType, unit: 'kg'|'lb'): string` — `"80 × 8"` (weight_reps), `"+10 × 8"` / `"× 12"` (bodyweight), `"1:30"` (time), `"5.0 km · 25:00"` (distance_time); `"—"` when undefined.

- [ ] **Step 1: Write the failing tests** — previous comes from the latest finished session, ignores the active one; prefill uses same index, then falls back to last current set; **Review Focus 3:** exercise with no history → `getPreviousSets` returns `[]`, `buildPrefilledSet` returns all-undefined, `formatPrevious(undefined, …)` returns `"—"`; `formatPrevious` cases for all four set types and lb conversion (`80 kg` → `"176.4 × 8"`).
- [ ] **Step 2: Run** — expect FAIL.
- [ ] **Step 3: Implement** and wire into the session repo.
- [ ] **Step 4: Run** `bun run test src/session` — expect PASS (Task 8 tests still green).
- [ ] **Step 5: Commit** — "feat: prefill sets from the previous session".

### Task 10: Notes — per-exercise, sticky, session comment

**Files:**
- Create: `src/session/notes-repo.ts`
- Test: `src/session/notes-repo.test.ts`

**Interfaces:**
- Produces: `setExerciseNote(db, sessionExerciseId, text): Promise<void>`, `getStickyNote(db, exerciseId): Promise<string>` (`''` when none), `setStickyNote(db, exerciseId, text): Promise<void>` (empty text deletes the row), `setSessionComment(db, sessionId, text): Promise<void>`.

- [ ] **Step 1: Write the failing tests** — sticky note set in one session is returned for the same exercise in a later session; per-exercise note stays with its session only; clearing a sticky note removes it; session comment saved.
- [ ] **Step 2: Run** — expect FAIL.
- [ ] **Step 3: Implement.** Add the sticky note to the exercise detail page slot from Task 5 (editable).
- [ ] **Step 4: Run** — expect PASS.
- [ ] **Step 5: Commit** — "feat: exercise notes, sticky notes and session comments".

### Task 11: Active session screen

**Files:**
- Create: `src/lib/parse-number.ts`, `src/session/ActiveSessionPage.tsx`, `src/session/ExerciseCard.tsx`, `src/session/SetRow.tsx`, `src/session/ElapsedTimer.tsx`
- Test: `src/lib/parse-number.test.ts`, `src/session/SetRow.test.tsx`, `src/session/ActiveSessionPage.test.tsx`

**Interfaces:**
- Consumes: Tasks 7–10 (units from Task 9).
- Produces: `parseNumberInput(raw: string): number | undefined` — trims, accepts `,` or `.` as decimal separator, returns `undefined` for empty or non-numeric.
- Produces: `parseDuration(raw: string): number | undefined` — `"90"` → 90, `"1:30"` → 90, `"1:02:00"` → 3720.
- Produces: `formatElapsed(ms: number): string` — `"42:15"`, `"1:02:03"` past an hour.

Screen (matches the Volt mockup): header with session name, date and **Finish** button; elapsed timer card (from `startedAt`, so it survives reloads) with total volume; one `ExerciseCard` per exercise (name in accent, muscle chips, ⋮ menu: move up/down, remove, edit note; sticky note banner; set table; "+ Add set"); "+ Add exercise" opens `ExercisePicker`; per-exercise note field and a session comment field at the bottom. `SetRow` columns depend on `setType`: weight_reps → kg/lb + reps; bodyweight_reps → "+kg" + reps; time → duration; distance_time → km + duration. Inputs use `inputMode="decimal"`, save on blur and on Enter. Done rows tinted with the accent at 14% opacity (10% on Sage Light). Set ⋮ menu: move up/down, remove. Workout tab with no active session shows "Start empty workout" and the template list.

- [ ] **Step 1: Write the failing tests**

```ts
test.each([['82,5', 82.5], ['82.5', 82.5], [' 100 ', 100], ['', undefined], ['abc', undefined]])(
  'parseNumberInput(%j) -> %j', (raw, out) => expect(parseNumberInput(raw)).toBe(out)); // Review Focus 2
test('parseDuration', () => { expect(parseDuration('1:30')).toBe(90); expect(parseDuration('1:02:00')).toBe(3720); });
test('formatElapsed', () => { expect(formatElapsed(2535000)).toBe('42:15'); expect(formatElapsed(3723000)).toBe('1:02:03'); });
test('SetRow shows the right inputs per set type', () => { /* weight_reps: 'kg' and 'Reps'; time: 'Time'; distance_time: 'km' and 'Time' */ });
test('typing 82,5 and blurring saves 82.5 kg', async () => { /* render ActiveSessionPage on a test db, assert db set.weightKg === 82.5 */ });
```

- [ ] **Step 2: Run** — expect FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** — expect PASS.
- [ ] **Step 5: Manual check** — `bun run dev`, open on a phone-size viewport: start Push Day, log two sets, reload the page, confirm everything is still there, finish.
- [ ] **Step 6: Commit** — "feat: live workout screen".

### Task 12: In-app rest timer

**Files:**
- Create: `src/rest-timer/rest-timer.ts`, `src/rest-timer/use-rest-timer.ts`, `src/rest-timer/RestTimerBanner.tsx`, `src/rest-timer/rest-alert.ts`
- Modify: `src/session/ActiveSessionPage.tsx` (start timer when a set is marked done)
- Test: `src/rest-timer/rest-timer.test.ts`, `src/rest-timer/RestTimerBanner.test.tsx`

**Interfaces:**
- Produces (pure, timestamp-based so a sleeping phone doesn't drift): `interface RestTimerState { startedAt: number; endsAt: number; durationSec: number }`, `startRest(durationSec: number, now: number): RestTimerState`, `adjustRest(state, deltaSec: number): RestTimerState` (never below `now`-relative 0; `durationSec` updated), `remainingSec(state, now: number): number` (≥ 0, ceil), `isFinished(state, now): boolean`.
- Produces: `useRestTimer(): { state?: RestTimerState; start(durationSec?: number): void; adjust(delta: number): void; skip(): void }` — state persisted in `settings` key `activeRest` so it survives reloads; on finish calls `playRestAlert()` once and clears.
- Produces: `playRestAlert(): void` — Web Audio beep (two 880 Hz tones, 150 ms), `navigator.vibrate?.([200, 100, 200])`, and toggles a 600 ms full-screen accent flash via a `rest-finished` window event that `RestTimerBanner` listens to.
- Default rest duration: settings key `restDefaultSec`, default **90**.
- Plan C will call into `startRest`/`adjustRest`/`skip` to schedule the push; keep those the only state changes.

- [ ] **Step 1: Write the failing tests** — `remainingSec` after 30 s of a 90 s rest is 60; `adjustRest(+15)` → 75 remaining at that moment; `adjustRest(-15)` past zero clamps to 0; after `endsAt`, `isFinished` true; banner shows "1:24", buttons "−15s", "+15s", "Skip" with accessible names.
- [ ] **Step 2: Run** — expect FAIL.
- [ ] **Step 3: Implement.** Banner matches the mockup (accent background, progress bar).
- [ ] **Step 4: Run** — expect PASS.
- [ ] **Step 5: Commit** — "feat: in-app rest timer with sound, flash and vibration".

### Task 13: History

**Files:**
- Create: `src/history/HistoryPage.tsx`, `src/history/SessionDetailPage.tsx`
- Modify: `src/session/session-repo.ts` (add `listFinishedSessions`, `deleteSession`)
- Test: `src/session/session-repo.test.ts`, `src/history/HistoryPage.test.tsx`

**Interfaces:**
- Produces: `listFinishedSessions(db): Promise<{ session: Session; durationMs: number; exerciseCount: number; volumeKg: number }[]>` newest first; `deleteSession(db, sessionId): Promise<void>` (cascade).
- Volume = Σ weightKg × reps over done `weight_reps` sets.

- [ ] **Step 1: Write the failing tests** — list order, duration and volume; delete cascades; the page groups sessions by month and shows name, date, duration, volume.
- [ ] **Step 2: Run** — expect FAIL.
- [ ] **Step 3: Implement.** Detail page reuses `ExerciseCard`/`SetRow` in an edit mode (values editable, no timers) plus the session comment; "Delete workout" asks for confirmation.
- [ ] **Step 4: Run** — expect PASS.
- [ ] **Step 5: Commit** — "feat: workout history with edit and delete".

### Task 14: Settings, backup and storage status

**Files:**
- Create: `src/settings/backup.ts`, `src/settings/SettingsPage.tsx`, `src/profile/ProfilePage.tsx`, `src/home/HomePage.tsx`
- Test: `src/settings/backup.test.ts`

**Interfaces:**
- Consumes: `getSetting`/`setSetting` from Task 3.
- Produces: `exportData(db): Promise<BackupFile>` where `BackupFile = { app: 'getstrong'; schemaVersion: 1; exportedAt: string; tables: Record<string, unknown[]> }` (all seven tables); `downloadBackup(file: BackupFile): void` (`getstrong-backup-YYYY-MM-DD.json`).
- Produces: `importData(db, json: string): Promise<{ sessions: number; exercises: number }>` — **replaces** all data inside one transaction after validation. Throws `Error('This is not a GetStrong backup')` when `app` is wrong or JSON fails to parse, `Error('This backup is from a newer version of GetStrong')` when `schemaVersion > 1`.

- [ ] **Step 1: Write the failing tests** — export → import into an empty db round-trips every table; **Review Focus 4:** invalid JSON, wrong `app`, and `schemaVersion: 2` each throw the message above and leave existing rows unchanged.
- [ ] **Step 2: Run** — expect FAIL.
- [ ] **Step 3: Implement.** Settings page: theme picker (10 swatches using `THEMES`), unit toggle, rest default (30–300 s, step 15), Export button, Import button (file input + confirm "This replaces all data on this device"), storage status line from `getPersistenceStatus()` with a "Ask again" button. Profile page links to Settings and Templates. Home page: "Start workout" button, active-session banner if one is running, list of templates, last 3 workouts.
- [ ] **Step 4: Run** — expect PASS.
- [ ] **Step 5: Commit** — "feat: settings, theme picker and JSON backup".

### Task 15: PWA — manifest, offline, icons

**Files:**
- Create: `public/icon.svg`, `public/favicon.svg` (same design with plates and dots ~1.5× thicker, for 16/32 px), `pwa-assets.config.ts`
- Modify: `vite.config.ts`, `index.html`
- Test: `src/pwa.test.ts`

**Interfaces:**
- Produces: built `dist/` with `manifest.webmanifest`, `sw.js`, icons 64/192/512, maskable 512, `apple-touch-icon-180x180.png`, `favicon.ico`.

Values: `name: 'GetStrong'`, `short_name: 'GetStrong'`, `display: 'standalone'`, `orientation: 'portrait'`, `background_color: '#0A0A0A'`, `theme_color: '#0A0A0A'`, `start_url: '/'`. `registerType: 'autoUpdate'`, Workbox precaches all built assets (fonts included). `public/icon.svg` = the spec's icon SVG wrapped in `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">`. `index.html`: `<meta name="apple-mobile-web-app-capable" content="yes">`, `apple-mobile-web-app-status-bar-style` `black-translucent`, viewport with `viewport-fit=cover`; pad the tab bar with `env(safe-area-inset-bottom)`.

- [ ] **Step 1: Write the failing test** — import the manifest object exported from `vite.config.ts` (export it as `manifest`) and assert the values above.
- [ ] **Step 2: Run** — expect FAIL.
- [ ] **Step 3: Implement.** `bun add -d vite-plugin-pwa @vite-pwa/assets-generator`; preset `minimal-2023` with background `#0A0A0A`.
- [ ] **Step 4: Run** `bun run test` — expect PASS. `bun run build && ls dist` — expect `sw.js`, `manifest.webmanifest` and the icon files.
- [ ] **Step 5: Manual check** — `bun run build && bunx vite preview --host`, open on a phone on the same network, add to home screen, turn on airplane mode, relaunch: the app opens and a workout can be logged.
- [ ] **Step 6: Commit** — "feat: installable offline PWA with GetStrong icons".
