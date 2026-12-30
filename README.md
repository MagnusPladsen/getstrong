# GetStrong

A free, offline-first workout tracker that installs like an app. No account, no subscription, no template limits. Your data stays on your device.

**Live:** https://getstrong.pladsen.dev

## Features

- **Exercise library:** about 150 common exercises with how-to steps and a muscle diagram. Search and filter by muscle group or equipment, and add your own exercises.
- **Templates:** workout days with no limit on how many you make. A few defaults are included. Save any finished workout as a template.
- **Live workout:**
  - an elapsed timer;
  - sets prefilled from your last session;
  - weight × reps, bodyweight, time or distance sets;
  - per-exercise notes and sticky notes;
  - a rest timer with sound and vibration;
  - How to and Muscles buttons on every exercise.
- **Touch gestures:** swipe left to delete with Undo, drag to reorder, pull sheets down to close, swipe between weeks, months and tabs.
- **History and progress:** edit past workouts, and see per-exercise charts for top weight, estimated 1RM and volume.
- **Journal:** log mood, energy, sleep, bodyweight and notes each day.
- **Protein and food:** work out your daily protein target from bodyweight and goal, and log food, shakes, pre-workout, mass gainer and creatine against it.
- **Help:** why training matters, low motivation, getting back after a break, body image. The mental-health pages have helplines.
- **Themes:** 12 colour themes, and kg/lb units.
- **Backup:** JSON export and import.
- **Lock-screen rest alerts:** an optional Web Push alert when your rest ends. It sends only an anonymous push address and the end time.

## Install on your phone

- **iPhone:** open the site in Safari, tap Share, then **Add to Home Screen**.
- **Android:** open it in Chrome and tap **Install app**, either in Settings or in the browser menu.

## Development

Requires [Bun](https://bun.sh).

```bash
bun install
bun run dev      # dev server
bun run test     # Vitest
bun run build    # type-check and production build
bun run lint     # oxlint
```

The push service lives in `push-worker/`: a Cloudflare Worker with one Durable Object per device. Deploy it with `cd push-worker && bunx wrangler deploy`.

**Stack:** React 18, Vite, TypeScript, Tailwind CSS v4, shadcn/ui, Dexie (IndexedDB), React Router, vite-plugin-pwa.

Exercise data and thumbnail photos are adapted from [free-exercise-db](https://github.com/yuhonas/free-exercise-db), which is public domain. Rebuild thumbnails with `bun run thumbs:build`.

Other generated files: `bun run figures:build` redraws the exercise figures (see `docs/exercise-figures.md`), and `bun run articles:build` writes the article summaries (`src/help/article-summaries.ts`) after an article's title, summary, group or slug changes.

## License

[MIT](LICENSE)
