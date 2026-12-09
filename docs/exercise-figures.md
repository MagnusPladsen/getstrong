# Exercise figures

Each exercise can have a small figure: a side-view person showing the **start** and the **end** of the movement, side by side. The figures replace long how-to text with a picture the user can open from a View button.

- Poses: `scripts/exercise-figures/poses/<exerciseId>.json`, one file per exercise, hand-written.
- Drawing code: `scripts/exercise-figures/figure.ts`. Never draw SVG by hand: write a pose and let the code draw it.
- Output: `public/exercise-figures/<exerciseId>.svg` (400×200) and `src/exercises/exercise-figures.json`, the list of exercises that have one.
- References to copy from: `Barbell_Squat.json` (standing, barbell), `Barbell_Bench_Press_-_Medium_Grip.json` (lying on a bench), `Dumbbell_Bicep_Curl.json` (standing, dumbbells, motion arrow).

## Build and look

```bash
bun run figures:build
```

```bash
bun scripts/build-exercise-figures.ts Barbell_Squat --png /tmp/figures
```

- With ids, only those exercises are built. Without, all of them.
- `--png <dir>` also renders an 800 px PNG per figure with `rsvg-convert`. **Always open the PNG and look at it** before calling a figure done.
- `--sheet <file.html>` writes one page with every figure, for reviewing many at once.
- The build warns when a body point leaves the -60–200 range or a bone changes length by more than 35 % between the two poses. A warning is a hint, not a failure: lying and overhead poses foreshorten for real.

## The look (v3)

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
- `label` is a short plain-English description of the pose; it becomes the image's screen-reader text.
- `fist` (optional): knuckles about 10 px past `hand`, to bend the wrist. Only for wrist exercises.
- `near` / `far`: any of `shoulder`, `elbow`, `hand`, `fist`, `hip`, `knee`, `ankle`, `toes`. Leave out an arm or leg that is hidden; an arm needs all three of shoulder, elbow and hand, a leg needs knee and ankle.
- `toes`: `right` (default), `left`, `up` (feet in the air, lying) or `none` (feet hidden).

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
| `motion` | `d` (SVG path) | Lime dashed arc on the end pose, with a small arrow head at its end |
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

- **No ankle joint.** Shoes cannot tilt, so heel raises are hard. (Wrists can bend with `fist`.) Calf raises fake the raised heel by lifting the whole foot onto the block, with an up arrow.
- **Tilted `bench` keeps upright legs.** For incline and decline benches, use a rotated `pad` for the top and `frame` lines for the legs and struts.
- **No shapes for rollers, wheels, ropes, V-bars or trap bars.** Use a small `ball` for rollers and wheels, `cable` segments for a jump rope, two short `bar`s for a V-bar, and a `plate` for a trap bar.
- **Tall or long poses.** Use `scale` (0.8–0.85) on both poses rather than shortening bones. Lying and plank poses often need it too.
- **Front view.** Jumping jacks and the side bridge are drawn from the front, since a side view hides the movement.

## Not drawn

- Pallof_Press: the press itself is plain; the point is resisting a twist, which neither a side, front nor top view shows. It keeps its text how-to.

## Checklist for each figure

1. The pose is anatomically possible: joints bend the right way, knees never bend backwards, elbows point back or out.
2. Bone lengths match the table in both poses.
3. Hands are on the equipment; feet are on the floor, a pad or a bench.
4. The start and end really differ in the way the exercise moves.
5. Nothing is cut off at the frame edge; the floor line is visible when there is a floor.
6. The PNG has been opened and looked at.

## Reviewing

Build a sheet with `--sheet`, open it, and for each figure ask: would someone who has never done this exercise understand the movement from these two poses? Mark each as **good**, **fix** (say what) or **skip** (cannot be shown well). Fix, rebuild, and look again.
