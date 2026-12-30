# Exercise figures

Each exercise can have a small figure: a side-view person showing the **start** and the **end** of the movement, side by side. The figures replace long how-to text with a picture the user can open from a View button.

- Poses: `scripts/exercise-figures/poses/<exerciseId>.json`, one file per exercise, hand-written.
- Drawing code: `scripts/exercise-figures/figure.ts`. Never draw SVG by hand: write a pose and let the code draw it.
- Output: `public/exercise-figures/<exerciseId>.svg` (400×200, dark tile), the same figure with a light tile in `public/exercise-figures/light/`, and `src/exercises/exercise-figures.json`, the list of exercises that have one.
- References to copy from: `Barbell_Squat.json` (standing, barbell), `Barbell_Bench_Press_-_Medium_Grip.json` (lying on a bench), `Dumbbell_Bicep_Curl.json` (standing, dumbbells, motion arrow).

## Build and look

```bash
bun run figures:build
```

```bash
bun scripts/build-exercise-figures.ts Barbell_Squat --png /tmp/figures
```

- With ids, only those exercises are built. Without, all of them.
- `--png <dir>` also renders an 800 px PNG per figure with `rsvg-convert` (skipped with a note when it is not installed; then open the `--sheet` page in a browser instead). **Always open the PNG and look at it** before calling a figure done.
- `--sheet <file.html>` writes one page with every figure, for reviewing many at once.
- The build warns when a body point leaves the -60–200 range or a bone changes length by more than 35 % between the two poses. A warning is a hint, not a failure: lying and overhead poses foreshorten for real.

## The look (v4)

- Every figure is built twice from the same pose: dark colours for dark themes, light colours for light themes. `ExerciseFigure.tsx` picks the folder from the theme. The file is loaded as an image, so the app's theme colours cannot reach inside it; all colours live in the two palettes in `figure.ts`, and each file carries them in one small `<style>` block.
- Limbs are one smooth shape: a joint only gets a dark crease when it is folded sharply, and the near thigh merges with the trunk unless the hip is folded.
- The shadow sits under the person, as wide as the pose.
- File size: a shape and its dark edge are one element (class `o`: the tile colour as a stroke painted under the fill), parts that must join without a line share one `<path>`, and the `<style>` block only lists the colours the figure uses. Both sets are precached by the PWA, so keep new drawing code just as lean.

- Side view, a flat pictogram: round head, tapered limbs (thick near the body, thin at the hands and feet), shaped shoes, round hands.
- The person **always faces right** (toes point right) unless the exercise needs otherwise.
- Near-side arm and leg in light grey, far-side ones darker and drawn behind the body. The darker far side is what gives depth; draw it whenever both limbs are visible.
- Equipment in dark iron greys. **No muscle colouring.**
- Lime is used only for movement cues: a `motion` arc on the end pose for a curving movement, and a dashed `ghost` plate where the bar started when the bar travels more than about 25 px.
- Two poses only. Start = where a rep begins. End = the hardest point (bottom of a squat, top of a curl, bar on the chest).

## Coordinate system

Each pose is drawn in its own 200×200 box: x grows right, y grows down. Keep the person inside roughly x 25–175, y 20–190.

Keep these lengths the same in both poses (a limb may look shorter only when it points toward the viewer):

| Part | Length (px) | Notes |
|---|---|---|
| Head | radius 11.5 | centre about 17 px beyond the neck, in line with the spine |
| Neck → hip (spine) | 52 | the torso is drawn from `neck` to `hip` |
| Shoulder → elbow | 30 | shoulder sits 8–10 px below the neck, on the spine |
| Elbow → hand | 29 | |
| Hip → knee | 41 | |
| Knee → ankle | 36 | |

- **Standing:** `ground` 190, ankle at y 180, hip about (100, 104), neck (100, 52), head (100, 34).
- **Far side, standing:** same points shifted 5 px left (`x - 5`).
- **Lying on a bench:** `bench` at `[38, 138]`, width 108; `ground` 162; head (46, 113), neck (58, 116), hip (122, 120). Far side shifted `[+4, -3]`.
- **Seated:** hip on the seat top, thigh roughly level, shin down to the floor.
- **Hanging:** no `ground`; a `bar` above the hands.
- **Overhead (press lockouts, pull-ups):** keep the normal coordinates, even if hands or plate go above y 0, and set `"scale": 0.8` on **both** poses. The pose shrinks toward the floor centre, so everything fits. Check the PNG.

## Pose file

```json
{
  "id": "Dumbbell_Bicep_Curl",
  "poses": [
    {
      "label": "standing, arms straight down holding the dumbbells",
      "ground": 190,
      "body": {
        "head": [100, 34], "neck": [100, 52], "hip": [100, 104],
        "near": { "shoulder": [102, 62], "elbow": [102, 94], "hand": [103, 123], "knee": [100, 145], "ankle": [100, 180], "toes": "right" },
        "far": { "shoulder": [96, 62], "elbow": [95, 94], "hand": [95, 123], "hip": [95, 104], "knee": [95, 145], "ankle": [95, 180], "toes": "right" }
      },
      "equipment": [{ "type": "dumbbell", "at": [103, 127] }]
    },
    { "label": "…", "ground": 190, "body": { … }, "equipment": [ … ] }
  ]
}
```

- `id` must match the exercise id in `src/exercises/exercise-seed.json`.
- `label` is a short plain-English description of the pose, for whoever edits the file and for build warnings. The file itself carries no title or aria text: the component sets the image's `alt`.
- `fist` (optional): knuckles about 10 px past `hand`, to bend the wrist. Only for wrist exercises.
- `near` / `far`: any of `shoulder`, `elbow`, `hand`, `fist`, `hip`, `knee`, `ankle`, `toes`. Leave out an arm or leg that is hidden; an arm needs all three of shoulder, elbow and hand, a leg needs knee and ankle.
- `toes`: `right` (default), `left`, `up` (feet in the air, lying) or `none` (feet hidden).
- `footAngle` (optional, degrees): turns the shoe about the ankle, heel lifting. 30 = up on the toes (calf raise), 70 = toes on the floor in a plank or push-up (put the ankle 22.5 px above the ground), 165–180 = sole up (hanging with bent knees, kickback).

## Equipment

| `type` | Fields | Use |
|---|---|---|
| `plate` | `at`, `ghost?` | Barbell seen end-on (the bar points at the viewer). Put it where the hands hold the bar. `ghost: true` = dashed start position |
| `dumbbell` | `at`, `angle?`, `far?` | Centre just past the hand. `far: true` + `layer: "back"` for the far hand's dumbbell |
| `kettlebell` | `at` | `at` is the handle; the bell hangs below |
| `bar` | `from`, `to` | A straight bar seen from the side: pull-up bar, cable handle, EZ bar along its length |
| `cable` + `pulley` | `from`, `to` / `at` | Cable machines: pulley on the frame, cable to the hands |
| `bench` | `at`, `width`, `angle?`, `height?` | Flat or inclined (`angle` in degrees, negative raises the right end) |
| `pad` | `at`, `width`, `height`, `angle?` | Machine seats, back pads, roller pads |
| `frame` | `points` | Machine frames and uprights, as a thick polyline |
| `box`, `mat`, `ball` | | Plyo box, floor mat, medicine or stability ball |
| `motion` | `d` (SVG path) | Lime dashed arc on the end pose. End `d` with a head marker `m… l… l…` (wing, tip, wing): only its tip and direction are used, the code draws the same solid arrow head everywhere. Keep the line at least 28 px long |
| `path` | `from`, `to` | Short lime dashed line, no arrow head |

Every item may take `layer`: `back` (behind the person; default for plates, benches, pads, frames), `middle` (between torso and near limbs) or `front` (over everything; default for hand-held things and motion).

## Machines

Machines are drawn simple: a `frame` for the uprights, `pad`s where the body touches, and a `cable` + `pulley` or a `bar`/handle where the hands push or pull. Do not try to draw the whole machine; three or four shapes that show where the person sits and what they move are enough.

## Cardio and odd ones

For treadmill, bike, rower and similar, draw the person mid-movement in both poses (two phases of the stride or stroke) with simple equipment shapes. If an exercise cannot be shown clearly in two side-view poses, skip it and list it in the review.

## Front view

Set `"view": "front"` on both poses when the movement goes sideways (lateral raises, flyes, abductor/adductor) or twists.

- The person faces the viewer. `near` is their left side (on the viewer's right), `far` their right. Both are drawn in the same light colour.
- Torso: the polygon between the two `shoulder`s and the two leg `hip`s. Standing: shoulders at `[117, 61]` / `[83, 61]`, hips `[109, 104]` / `[91, 104]`, head `[100, 34]`, neck `[100, 52]`.
- Feet default to `toes: "front"` (a small front-facing shoe).
- Lying exercises (flyes) can be drawn **from above**: the same front-view body with no `ground`, over a bench drawn as a long `pad` under the torso.
- Reference: `Side_Lateral_Raise.json`.

## Known limits and workarounds

- **Ankles.** Shoes tilt with `footAngle` (see above). Wrists bend with `fist`.
- **Tilted `bench` keeps upright legs.** For incline and decline benches, use a rotated `pad` for the top and `frame` lines for the legs and struts.
- **No shapes for rollers, wheels, ropes, V-bars or trap bars.** Use a small `ball` for rollers and wheels, `cable` segments for a jump rope, two short `bar`s for a V-bar, and a `plate` for a trap bar.
- **Tall or long poses.** Use `scale` (0.8–0.85) on both poses rather than shortening bones. Lying and plank poses often need it too.
- **Front view.** Jumping jacks and the side bridge are drawn from the front, since a side view hides the movement.
- **Sideways resistance.** A cable that pulls from the side (Pallof press) cannot be seen side-on: draw the tower behind the person with the pulley at hand height, and show the press itself.
- **Flyes on a bench** are drawn from above the feet: arms pressed up appear above the head, then open out to the sides.

## Checklist for each figure

1. The pose is anatomically possible: joints bend the right way, knees never bend backwards, elbows point back or out.
2. Bone lengths match the table in both poses.
3. Hands are on the equipment; feet are on the floor, a pad or a bench.
4. The start and end really differ in the way the exercise moves.
5. Nothing is cut off at the frame edge; the floor line is visible when there is a floor.
6. The PNG has been opened and looked at.

## Reviewing

Build a sheet with `--sheet`, open it, and for each figure ask: would someone who has never done this exercise understand the movement from these two poses? Mark each as **good**, **fix** (say what) or **skip** (cannot be shown well). Fix, rebuild, and look again.
