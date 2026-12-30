# Exercise figures

Each exercise can have a small figure: a side-view person showing the **start** and the **end** of the movement, side by side. The figures replace long how-to text with a picture the user can open from a View button.

- Poses: `scripts/exercise-figures/poses/<exerciseId>.json`, one file per exercise, hand-written. A pose only holds joints and equipment.
- Drawing code, in `scripts/exercise-figures/`: `body.ts` draws the person from the joints, `figure.ts` holds the colours, the equipment and the layering, `geometry.ts` the maths and the path writer. Never draw SVG by hand: write a pose and let the code draw it.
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

## The look (v6)

A flat, athletic man in greys: no face, no gradients, no muscle colouring. The body is worked out from the joints, so every figure gets it without any work in the pose. The build is one set of constants at the top of `body.ts` (limb profiles, `TRUNK`, `HEAD`, `HAIR`, the front-view shapes): change it there and rebuild everything.

- **Trunk (side view).** One shape around the `hip`→`neck` line: a deep chest with a flat front, a broad upper back, a nearly straight waist and a thick neck that runs into the trapezius. The pelvis is close to a circle around the hip joint, so it looks the same however far the hip folds.
- **Glutes.** A disc behind the hip joint, placed half way between the back of the trunk and the back of the near thigh. It slides round the hip as the hip folds, so the seat is a round curve in a stand, a hip hinge and a deep squat, never a corner.
- **Shoulder.** The deltoid is a rounded cap centred on the `shoulder` joint, drawn over the top of the arm with its own dark edge. It overlaps the trunk, the arm grows out of it, and it turns with the arm (hanging, forward, overhead, pulled back). The far shoulder shows as a darker cap behind the trunk. Two cases drop the line between cap and upper arm and draw them as one shape: an elbow folded tighter than about 64° (hands on a bar on the upper back), and an upper arm that is short on the page because it points at the viewer (the cap and the arm are also drawn a little smaller then).
- **Limbs.** Each part is a closed shape with a different curve on each side: biceps and triceps, a forearm that is thick below the elbow, a quad sweep and a flatter hamstring, a calf high on the lower leg. The curves swap sides by themselves when the person faces left or the limb points up or back. A joint only gets a dark crease when it is folded sharply.
- **Head.** A slightly egg-shaped head with a small nose, a chin and a square jaw, and a short men's haircut: hair over the top and the upper back of the skull, a sideburn in front of the ear, the nape bare. When the near arm is lifted beside the head (press lockout, dead hang, hands behind the head) the head is drawn over the arm.
- **Hands and feet.** A fist when the hand is on a plate, bar, handle, dumbbell or kettlebell (drawn over the handle, so the hand wraps it) and when it rests against the head, a flat hand when it is planted on the floor, a relaxed mitten otherwise. Trainers with a heel, a toe box and a sole.
- **Clothes.** Darker training shorts over the pelvis and the top half of the thighs, a little looser than the leg. They also hide the hip joint, so trunk and thigh read as one body.
- **Depth.** Near-side arm slightly darker than the trunk, far-side limbs darker still and behind the body. Every part has the same dark edge (the tile colour as a stroke under the fill), which is what keeps an arm in front of the chest readable at phone size (a pose is about 170 px wide in the app).
- **Front view.** Shoulders clearly wider than the hips, a trapezius slope from a thick neck, lats under the armpit and a waist that tapers only slightly; the shoulder is part of the upper arm there. The head has a hair cap over the top down to the temples, with the neck visible below the jaw. Arms are drawn over the trunk with their dark edge; when a forearm passes over the middle of the head (arms pressed up at the viewer in a fly) the head is drawn on top instead. With the legs together a seam line keeps the two legs of the shorts apart.
- Equipment in dark iron greys. Lime is used only for movement cues: a `motion` arc on the end pose, and a dashed `ghost` plate where the bar started when the bar travels more than about 25 px.
- The person **faces right** (toes point right) unless the exercise needs otherwise. Two poses only: start = where a rep begins, end = the hardest point.
- Every figure is built twice from the same pose: dark colours for dark themes, light colours for light themes. `ExerciseFigure.tsx` picks the folder from the theme. The file is loaded as an image, so the app's theme colours cannot reach inside it; all colours live in the two palettes in `figure.ts`, and each file carries the ones it uses in one small `<style>` block.
- File size (both sets are precached by the PWA, about 1 MB each): paths are written in relative commands with one decimal, parts that must join without a line share one `<path>`, and a shape that is the same in both poses is written once and repeated with `<use>`. Because of those ids, show figures with `<img>` (as the app and `--sheet` do), never pasted inline next to each other.

### Which way the person faces

The code has to know where the chest is. It reads it from the knees, which only fold one way; if the legs are straight in one pose it uses the other pose. When both poses have straight legs it assumes the person faces right (or left, for an upright person with `"toes": "left"`). For the rare pose where that is wrong (lying on the back with straight legs and the head on the right), set `"chest": "up"` (or `down`, `left`, `right`) on the pose.

## Coordinate system

Each pose is drawn in its own 200×200 box: x grows right, y grows down. Keep the person inside roughly x 25–175, y 20–190.

Keep these lengths the same in both poses (a limb may look shorter only when it points toward the viewer):

| Part | Length (px) | Notes |
|---|---|---|
| Head | about 21 × 26 | `head` is its centre, about 17–18 px beyond the neck, in line with the spine |
| Neck → hip (spine) | 52 | the torso is drawn from `neck` to `hip` |
| Shoulder → elbow | 30 | shoulder sits 8–10 px below the neck, on the spine; the shoulder cap is drawn around it |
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
- `chest` (optional, side view): `up`, `down`, `left` or `right`, the way the chest points. Only when the code guesses wrong, see "Which way the person faces".
- `fist` (optional): knuckles about 10 px past `hand`, to bend the wrist. Only for wrist exercises.
- `near` / `far`: any of `shoulder`, `elbow`, `hand`, `fist`, `hip`, `knee`, `ankle`, `toes`. Leave out an arm or leg that is hidden; an arm needs all three of shoulder, elbow and hand, a leg needs knee and ankle.
- `toes`: `right` (default), `left`, `up` (the shoe turned a quarter turn, sole against a platform) or `none` (feet hidden).
- `footAngle` (optional, degrees): turns the shoe about the ankle, heel lifting. 30 = up on the toes (calf raise), 70 = toes on the floor in a plank or push-up (put the ankle 22.5 px above the ground), 165–180 = sole up (hanging with bent knees, kickback).

## Equipment

| `type` | Fields | Use |
|---|---|---|
| `plate` | `at`, `ghost?` | Barbell seen end-on (the bar points at the viewer). Put it where the hands hold the bar. `ghost: true` = dashed start position. For a bar on the upper back (squat, lunge, good morning) put it just behind and below the `neck`, about 12 px behind the spine and 6 px down it, with the hand on it and the elbow below |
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
- Torso: built from the two `shoulder`s and the two leg `hip`s. Keep the shoulders about 34 px apart and the hips about 18: narrower shoulders pull the arms onto the chest. Standing: shoulders at `[117, 61]` / `[83, 61]`, hips `[109, 104]` / `[91, 104]`, head `[100, 34]`, neck `[100, 52]`.
- Feet default to `toes: "front"` (a small front-facing shoe).
- Lying exercises (flyes) can be drawn **from above**: the same front-view body with no `ground`, over a bench drawn as a long `pad` under the torso.
- Keep the head upright and the chin above the shoulder line, also when the person leans toward the viewer: `head` about 16–18 px above `neck`. A head placed below the neck is drawn upside down.
- Reference: `Side_Lateral_Raise.json`.

## Known limits and workarounds

- **Upper arm pointing at the viewer** (upright rows, face pulls). Do not draw the elbow behind the body. Put it a little forward and up from the shoulder (about 14 px away) and let the forearm hang to the hands: a three-quarter cue that keeps the arm readable.
- **Hands behind the head** (crunches, sit-ups). Put `hand` within about 10 px of `head`, so the head covers it; a hand further out reads as a ponytail.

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
3. Hands are on the equipment (within about 8 px, or the hand stays open); feet are on the floor, a pad or a bench. No bar through the chest or the head.
4. The start and end really differ in the way the exercise moves.
5. Nothing is cut off at the frame edge; the floor line is visible when there is a floor.
6. The PNG has been opened and looked at.

## Reviewing

Build a sheet with `--sheet`, open it, and for each figure ask: would someone who has never done this exercise understand the movement from these two poses? Mark each as **good**, **fix** (say what) or **skip** (cannot be shown well). Fix, rebuild, and look again.
