# Exercise figures

Each exercise can have a small figure: a side-view person showing the **start** and the **end** of the movement, side by side (one above the other for a person who lies down, see "Wide figures"), with the worked muscles filled in. The figures replace long how-to text with a picture the user can open from a View button.

- Poses: `scripts/exercise-figures/poses/<exerciseId>.json`, one file per exercise, hand-written. A pose only holds joints and equipment.
- Drawing code, in `scripts/exercise-figures/`: `body.ts` draws the person and the muscles from the joints, `figure.ts` holds the colours, the equipment and the layering, `geometry.ts` the maths and the path writer, `visibility.ts` measures how much of the lit muscles can be seen, `moving.ts` works out which parts move, `cue.ts` how strong the cue for them is and which equipment moves, `tones.ts` and `contrast.ts` hold the tones and the contrast rules. Never draw SVG by hand: write a pose and let the code draw it.
- Output: `public/exercise-figures/<exerciseId>.svg` (400×200, dark tile; a wide figure is 200×200), the same figure with a light tile in `public/exercise-figures/light/`, `src/exercises/exercise-figures.json` (the exercises that have one), `exercise-figures-plain.json` (the ones that pick nothing out) and `exercise-figures-data.json` (per figure: `v`, a name for the drawing that changes when it does; `wide` when it is laid out wide; `thumb`, the square a thumbnail shows).
- In the app: `src/exercises/figure-url.ts` (address, set and layout of a figure), `figure-colors.ts` and `use-figure-src.ts` (theme colours), `FigureImage.tsx` (shows a figure or a part of it), `ExerciseFigure.tsx`, `ExerciseThumb.tsx`, `src/session/FigurePreview.tsx`, `src/pwa/warm-figures.ts`.
- References to copy from: `Barbell_Squat.json` (standing, barbell), `Barbell_Bench_Press_-_Medium_Grip.json` (lying on a bench), `Dumbbell_Bicep_Curl.json` (standing, dumbbells, motion arrow).

## Build and look

```bash
bun run figures:build
```

```bash
bun scripts/build-exercise-figures.ts Barbell_Squat --png /tmp/figures
```

- With ids, only those exercises are built. Without, all of them.
- `--out <dir>` writes the figures to another folder and leaves the app's files and index files alone. Use it to try a look and compare it with the current one.
- `--png <dir>` also renders an 800 px PNG per figure with `rsvg-convert` (skipped with a note when it is not installed; then open the `--sheet` page in a browser instead). **Always open the PNG and look at it** before calling a figure done.
- `--sheet <file.html>` writes one page with every figure, for reviewing many at once.
- The build warns when a body point leaves the -60–200 range or a bone changes length by more than 35 % between the two poses. Keep that list empty too: fix the pose, or, when the bone really points at the viewer in one pose (the upper arm at the bottom of a bench press, at the top of an upright row), say so with `foreshortened` on that pose (see "Pose file"). Never stretch or bend another bone to hide a short one.
- The build also lists every pose in which **the primary muscles are hard to see**: less than 50 px² of primary colour left in view once arms, legs and equipment are drawn over it (`MIN_PRIMARY_AREA` in `visibility.ts`, which paints the pose onto a small grid to find out). That list must stay empty, and `visibility.test.ts` fails when it is not. Fix it in the pose: move the arm, the dumbbell or the knee that covers the muscle.
- The build checks **arms against the head** in every pose (`headArmReport` in `visibility.ts`, same grid). It is an error, and the build exits with a failure, when the head is painted over more than 4 px² of a near arm. It warns when the near arm (both arms in a front view) covers more than a third of the head, when an arm bone passes within 5 px of the middle of the head (the last 30 % of the forearm is left out, so a fist can rest at the ear), and when a far hand is half hidden by the head (more than a quarter of it behind the head while more than 15 % still shows). Both lists must stay empty, and `visibility.test.ts` fails when they are not. Fix it in the pose, see "Arms and the head" below.

- The build checks **motion arrows** (`arrowGaps` in `visibility.ts`, same grid): it warns when an arrow head is closer than 5 px, or its dashed line closer than 3 px, to the person, the equipment or the floor line. That list must stay empty too, and `visibility.test.ts` fails when it is not. Move the arrow into open space next to the limb that moves; aim for 7 px or more.

- The build checks **the cue for what moves** (`weakCues` in the build script, with `contrast.ts` and `movingAreas` in `visibility.ts`). For every figure, in the dark and in the light set: the outline of every part of the person, far and still ones included, is at least 2.2:1 against the tile; in a figure that picks parts out, the outline of a moving part is at least 2:1 (broad cue), 2.1:1 (small) or 2.2:1 (spot) against the outline of a still part and never more than 2.8:1 (`MAX_CUE_CONTRAST`: more reads as a bright limb on a dark body), at least 1.3:1 on the far side, and the fills at least 1.07:1 apart; and at least 150 px² of the moving parts is in view in each pose, so the cue is not hidden behind a thigh, a bench or a plate. Two more for the stronger outline itself (`movingOutline` in `visibility.ts`): at least 60 px² of it is in view in each pose, and no more than 35 % of it lies right against a lit muscle, where a bright green swallows a bright line (see "Parts that move"). That list must stay empty, and `cue.test.ts` fails when it is not.
- The build checks **room around the person** (`tightSides` in `visibility.ts`): it warns when the person comes closer than 12 px to the left, top or right side of the 200×200 pose box (the tile's edge is at 4.5, so a hand or a foot would touch it). The same check (`tightGear`) warns when a plate, a dumbbell, a kettlebell, a bar, a ball or an arrow comes closer than 7 px to any side of the pose box. Frames, cables, benches and pads may run to the edge, as a machine does. That list must stay empty too. Fix it with `scale` on both poses, or move the whole pose sideways first when it sits off centre. Do not shrink more than the check asks for, see "Size" below.

## The look (v13)

The person is drawn in the style and the colours of the app's muscle map (`src/exercises/BodyFigure.tsx`): a flat dark-grey athletic body in one colour, a lighter outline around every part and thin lighter lines between its muscles, no face, no hair and no clothes. The muscles the exercise works are filled in: **primary muscles bright, secondary muscles in a darker green**. The body is worked out from the joints, so every figure gets it without any work in the pose. The build is one set of constants in `body.ts` (limb profiles, `TRUNK`, `HEAD`, the muscle shapes, the front-view shapes): change it there and rebuild everything.

### Muscles

- **Where they come from.** `build-exercise-figures.ts` reads `primaryMuscles` and `secondaryMuscles` from `src/exercises/exercise-seed.json` and passes them to `drawFigure` as data (`MuscleLevels`). A pose file never names a muscle. A muscle listed as both is primary. To change what lights up, change the seed, not the figure.
- **Every muscle id has a shape** (`MUSCLE_IDS` in `figure.ts`, kept equal to `MUSCLES` in `src/db/types.ts` by a test). A muscle that cannot be seen in a view is left out without a warning: adductors from the side; glutes, hamstrings, lower back, middle back and triceps from the front.
- **No clipping.** A muscle is a closed shape built from the same curves as the part it sits on. Where it reaches the edge of a limb or of the trunk it reuses that edge (`bellyData`, `edgedData`), so it cannot stick out and the file needs no `<clipPath>`. Shapes that do not touch an edge (front-view chest and abs, the glute disc) stay a little inside the body.
- **In view in both poses.** At least one primary muscle must be plainly visible in the start and in the end pose; the build checks it (see "Build and look").
- **Biceps and triceps.** Half an upper arm is a strip about 6 px wide on a phone, so a **primary** biceps or triceps is drawn bigger: its belly reaches past the bone when the other one is not worked, its side of the arm bulges a little more (`PUMP`), and it is painted over the lower part of the shoulder cap unless the shoulder is primary too. In a tight curl the upper arm is drawn over the forearm, so the forearm cannot hide the biceps.
- **Chest.** The pectoral covers the upper front of the trunk and wraps under the shoulder. When the chest is primary its front is painted again over the root of the near upper arm (the pectoral inserts on the arm), further the more the arm presses out of the chest, and a shoulder that is not primary itself is drawn smaller. The shoulder cap always stays on top.
- **Back.** The lat runs from the armpit down to the lower back, the middle back from the shoulder blade down, and the trapezius up the back of the neck, so part of each still shows when the near arm is pulled back or the shoulder is shrugged.
- **Limbs.** A limb muscle is a belly on one side of the bone: pointed where it starts and ends, following the limb's own edge in between. Biceps and triceps share the upper arm, quadriceps and hamstrings the thigh, the calf sits high on the back of the lower leg, the forearm is one spindle. Which side is which follows the way the joint folds; a limb that is straight in one pose uses the side from the other pose, so a muscle never jumps from front to back between start and end.
- **Trunk (side view).** Chest, abdominals, lower back, lats, middle back and traps each run along a stretch of the trunk's edge and come back through the body (`TrunkMuscle`). They are placed relative to the chest side, so they stay right when the person faces left, lies down or hangs. Abdominals and lower back are broad on purpose: the abs cover the front of the waist from the hip to under the chest and the lower back the rear of it from the hip halfway up, so some of each still shows beside a hanging arm or a forearm that rests across the body.
- **Glutes and shoulders.** The glute is a disc behind the hip joint, drawn over pelvis and thigh with its own outline; the deltoid is the shoulder cap. Both are always drawn as parts of the body and change colour when worked. The hip abductors are a small patch above the hip joint.
- **Front view.** Chest and abs as left and right halves, the abs with three lines across them when they are worked, obliques (part of `abdominals`) as a slanted patch on each flank, a lat wedge under the armpit, traps between neck and shoulder, the deltoid as the top of the upper arm, biceps as a spindle down its middle, forearms, quadriceps, adductors as a broad patch on the inside of the thigh, abductors as the same patch on the outside (they reach past the bone, so the two thigh machines read as opposites), calves on both sides of the shin.
- **Far side.** Far-side limbs are one darker grey behind the body and are never filled in. In a front view both sides are near.
- **Seams.** A thin line in the outline colour runs along thigh and shin between front and back, under the chest and above the lower back, as on the muscle map. Each limb part also has its own outline, so there is a line at every joint.

### Parts that move

Many body parts are drawn in every figure, so the figure picks out the ones that move between the start and the end pose. It is the same in both poses, so the eye can follow one limb from the start to the end.

- **Parts that move** get a somewhat brighter and slightly thicker outline and a fill one step stronger than the plain body. **Parts that stay put** get a slightly weaker fill and a slightly dimmer outline. Worked muscles keep their colours on both.
- **How strong (v13): a little more than subtle.** At how-to size (358 px) you find the part that moves within a second or two, but the person reads as one body in one colour family, never as a bright limb pasted on a dark body. Lit muscles are clearly the most eye-catching thing, and in the 96 px preview tile the arrow carries most of the cue. v13 halved every difference of v12 at once: the dimming of still parts (fill and outline), the brightness and the extra width of the moving outline, the halo, and the two equipment shades. In numbers, dark set / light set: moving outline against still outline 2.2:1 / 2.1:1 at `broad` (v12: 4.4 / 4.6), 2.3 / 2.2 at `small`, 2.4 / 2.3 at `spot`; moving fill against still fill 1.27:1 / 1.09:1 (v12: 1.61 / 1.18); the still fill is now about the plain body grey (`#3b3b42` / `#dadae0`). Do not turn one of these up alone: they add up, and the sum is what was too strong. `MAX_CUE_CONTRAST` in `contrast.ts` fails the build above 2.8:1.
- **A lit muscle keeps off the stronger outline.** On a part that moves, a worked muscle follows an edge 2.6 px inside the part's own (`LIT_GAP` in `body.ts`): limb bellies, the shoulder cap, the glute disc and the trunk muscles alike. So the stronger outline runs round the whole silhouette with a thin band of body colour inside it, and both the line and the green read. Without the gap a bright thigh swallows its own outline (lunges, split squats, the thigh machines). On a part that stays put the muscle still reaches the edge, as on the muscle map. The build measures it, see "Build and look".
- **The less moves, the stronger the cue** (`cue.ts`). The build adds up the rough area of the moving parts as a share of the person (a far-side limb counts for 35 %) and picks one of three levels:
  - `broad`, 27 % or more (the legs in a squat, the trunk in a deadlift): outline 2.8 wide (the plain outline is 2.4), a lighter grey, `#a6a6ae`, in the dark set and a dark grey, `#55555c`, in the light set. In the dark set it stays well darker than the primary green, so the lit muscles are the brightest thing in the figure.
    At this level the outline of a moving part that carries a lit muscle is 3.8 wide (`LIT_EDGE_WIDTH` in `tones.ts`; 5.2 up to v12, which read as a white ring): a bright thigh takes the eye off a thin line around it (lunges, split squats, squats). The colour stays the same.
  - `small`, 13–27 % (the arms in a press or a pulldown, the lower legs in a leg curl): outline 2.9 wide, `#aaaab2` (dark set) or `#53535a` (light set).
  - `spot`, under 13 % (a forearm in a curl or a pushdown, the foot in a calf raise, the wrist): outline 3 wide, `#b0b0b7` or `#505056`, a very soft **halo** behind each near moving part (a second copy of its shape as a 9 px line at 6 % or 5 % opacity), and an arrow drawn 20 % larger. In the small preview a pose is 96 px wide, so such a part is about 4 px across there, and the arrow is what points at it.
  - The three levels are small steps apart on purpose. Up to v12 `small` and `spot` were near white and near black: the outline, not the lit muscle, was what the eye found first, and the limb looked pasted on. They are still the strongest lines in the figure.
  - A pose file can set the level itself with `"cue": "broad" | "small" | "spot"` when the rule picks one that hides the point of the exercise. The shrugs do: only the shoulders are picked out (`"moving": ["upper arm"]`) at `broad`, so the small trapezius is found before the arm.
  - The fill of a moving part is the same at every level: a lighter one would swallow a secondary muscle.
- **Equipment that moves** gets the cue too. A piece of equipment moves when it is not written at the very same place in the other pose (`movingEquipment`; the layer does not count): a barbell, a dumbbell, a cable and its handle, a band, a machine lever or roller. It is drawn in slightly brighter metal with a slightly thicker outline (2.3 against 2); a lever (`frame`) gets a quiet outline, since it is long and the person comes first. Equipment that stays (bench, rack, machine frame, pull-up bar, pulley) is drawn a touch dimmer than the plain equipment. Both shades sit half way between the plain equipment colour and what v12 used. Arrows and the dashed start plate are not changed. In a figure that picks nothing out, all equipment keeps the plain look.
- **Nothing to pick out.** When nothing moves (plank, hollow hold, wall sit) or the whole body moves (running, burpees, rowing), every part keeps the plain look. The build lists those ids in `src/exercises/exercise-figures-plain.json`, and `ExerciseFigure.tsx` leaves out the caption line about the stronger outline for them.
- **Worked out from the poses** (`moving.ts`, `detectMoving`). The parts are head, trunk, and upper arm, forearm (with the hand), thigh, shin and foot on each side:
  - A bone moves when it turns about 15° or more, or shortens as much toward the viewer. It must change both on the page and against the trunk, so limbs that are only carried do not count: the arms that hang in a deadlift, the legs in a push-up, the arms across the chest in a sit-up.
  - A forearm or shin that keeps its direction still moves when the bone above it moves and the hand or ankle travels 9 px or more from the shoulder or hip (a press, a knee raise).
  - A shoulder that travels 4 px or more against the neck moves the whole arm (shrugs). A `fist` that turns 4 px or more about the wrist moves the forearm (wrist curls).
  - A foot moves when its `footAngle` changes 15° or more or `toes` changes (calf raise), or when its shin moves and the ankle travels 9 px or more on the page. A planted foot under a squat stays put.
  - The trunk, and the head with it, moves when it turns 24° or more, the hips fold with it (not a body that tips as one plank), and it turns at least half as far as the thighs. So a deadlift and a sit-up move the trunk, and a squat does not.
  - In a side view a far bone that shadows the near one in both poses (vectors within 8 px) takes the near one's verdict.
  - When every arm and leg bone moves, in a figure that shows both arms and legs, the whole body moves and nothing is picked out.
- **Override in the pose file.** When the rule picks parts that do not match how the exercise feels, list the parts yourself with `"moving"` (see "Pose file"). 17 of the 168 figures do: split squats and step-ups (the legs, not the arms that are carried), barbell hip thrust and glute bridge, dips and pike push-ups (the arms only), a few where the trunk is the point (cable crunch, stiff-legged deadlift), bird dog (one leg and the other arm), the wall sit and the side bridge (holds, so nothing) and the farmers walk (the whole person walks, so nothing: the arrow says which way).
- **Holds get no arrow.** Plank, side bridge, wall sit and hollow hold show how to get into the position and the position itself: nothing is picked out and no `motion` arrow is drawn. A test keeps it so.
- **How it is drawn.** `tones.ts` turns the moving parts into a tone per body part (`body`, `far`, `still`, `farStill`, `move`, `farMove`); `body.ts` draws each part in its tone. The level only changes the style block of the file (outline colour and width, from `CUE_PALETTES` and `CUE_EDGE_WIDTH`) and adds the halo paths. Tests in `moving.test.ts` keep the rule stable: in a curl the forearm moves and the trunk and legs do not, and in a plank nothing moves.

### Body

- **Trunk (side view).** One shape around the `hip`→`neck` line: a deep chest with a flat front, a broad upper back, a nearly straight waist and a thick neck that runs into the trapezius. The pelvis is close to a circle around the hip joint, so it looks the same however far the hip folds.
- **Glutes.** A disc behind the hip joint, placed half way between the back of the trunk and the back of the near thigh. It slides round the hip as the hip folds, so the seat is a round curve in a stand, a hip hinge and a deep squat, never a corner.
- **Shoulder.** The deltoid is a rounded cap centred on the `shoulder` joint, drawn over the top of the arm with its own outline. It overlaps the trunk, the arm grows out of it, and it turns with the arm (hanging, forward, overhead, pulled back). The far shoulder shows as a darker cap behind the trunk. Two cases drop the line between cap and upper arm and draw them as one shape: an elbow folded tighter than about 64° (hands on a bar on the upper back), and an upper arm that is short on the page because it points at the viewer (the cap and the arm are also drawn a little smaller then). A worked shoulder is always drawn as its own cap, so it can be seen.
- **Limbs.** Each part is a closed shape with a different curve on each side: biceps and triceps, a forearm that is thick below the elbow, a quad sweep and a flatter hamstring, a calf high on the lower leg. The curves swap sides by themselves when the person faces left or the limb points up or back.
- **Head.** A slightly egg-shaped head with a chin, a jaw and a flat front, which is enough to show which way the person looks. No nose, no face, no hair. The near arm is closer to the viewer than the head, so it is always drawn over the head, whole and with its outline: upper arm, forearm and hand read as one limb from shoulder to hand. The far arm is always under the head. The pose keeps the arm off the middle of the head, see "Arms and the head".
- **Hands and feet.** A fist when the hand is on a plate, bar, handle, dumbbell or kettlebell (drawn over the handle, so the hand wraps it) and when it rests against the head, a flat hand when it is planted on the floor, a relaxed mitten otherwise. Feet are shaped like a trainer with a heel and a toe box, in the body colour.
- **Depth.** Every part has the same outline, lighter than the body in the dark set and darker in the light set (a stroke under the fill, so only its outer half shows). It is what keeps an arm in front of the chest, a hand at the head or a thigh over the trunk readable at phone size (a pose is about 170 px wide in the app). Far-side limbs get a dimmer outline.
- **Front view.** Shoulders clearly wider than the hips, a trapezius slope from a thick neck, lats under the armpit and a waist that tapers only slightly; the shoulder is part of the upper arm there. Arms are drawn over the trunk and over the head with their outline; arms pressed up at the viewer (the start of a fly) go up beside the head and meet above it.

### Colours, equipment and files

- Equipment in dark iron greys. The accent lime is used for movement cues: a `motion` arc on the end pose, and a dashed `ghost` plate where the bar started when the bar travels more than about 25 px.
- The person **faces right** (toes point right) unless the exercise needs otherwise. Two poses only: start = where a rep begins, end = the hardest point.
- Every figure is built twice from the same pose: dark colours for dark themes, light colours for light themes. `ExerciseFigure.tsx` picks the folder from the theme. The file is loaded as an image, so the app's theme colours cannot reach inside it; all colours live in the two palettes in `figure.ts` (`PALETTES`), and each file carries the ones it uses in one small `<style>` block.
- **Dark set:** a dark-grey body with a lighter outline on the dark tile, far limbs darker with a dim outline; primary muscles bright lime, secondary a dark green. **Light set:** a pale-grey body with a darker outline on the light tile, far limbs paler; primary muscles a strong deep green, secondary a pale green, as on the muscle map in a light theme. In both sets the primary colour is the strong one and the secondary the muted one.
- **Theme colours.** The files are built in two colours of green: the dark set in the default theme's lime, the light set in the light sage theme's green. In every other theme the app repaints the muscles and the arrows in that theme's accent, so the figure and the muscle map show the same colour (pink in the pink themes). It does not build a set per theme: `useFigureSrc` reads the file, `repainted` in `figure-colors.ts` adds a second `<style>` that overrules the classes `p`, `s`, `x`, `s-p`, `s-s`, `s-x`, and the result is shown with `<img>` from a `data:` address. So muscles and arrows must only ever be coloured through those classes, never with a colour written on a shape (a test checks it). `muscleColors(accent, set)` works the two colours out with the same rules the files are built to: the primary is the accent, moved toward white (dark set) or black (light set) only as far as it takes to reach 3.3:1 against the fill of a moving part; the secondary is the same colour taken toward the tile until it is 1.31:1 against that fill, which leaves the two levels 2.5:1 or more apart. `figure-colors.test.ts` checks that for every theme, and `layout.test.ts` checks that `PALETTES` holds exactly what `muscleColors` gives for the two built accents and that `FIGURE_GREYS` equals the greys of the files. Change a grey or an accent in one place and the tests name the other.
- **Contrast rules** (checked by `scripts/exercise-figures/figure.test.ts` for both palettes): primary against the body grey at least 3:1; primary against secondary at least 2.5:1 and secondary against the body at least 1.3:1, so the two levels differ in lightness and not only in hue (for colour-blind people); the outline at least 3:1 against the tile and 2:1 against the body, so the silhouette reads; the body at least 1.25:1 and both greens at least 1.5:1 against the tile; the far limbs between tile and body, with an outline of at least 1.5:1 against the tile. For the parts that move and the parts that stay put: primary at least 3:1 and secondary at least 1.3:1 against both fills; the still fill weaker than the body but at least 1.15:1 against the tile, its outline at least 2.2:1 against the tile, on the far side too; the moving outline between 2:1 and 2.8:1 against the still outline (see "Build and look"); a far part never as strong as a near one. The build's check that a primary muscle is in view counts the same pixels whatever the tone, because the muscle keeps its colour.
- File size (about 1.34 MB a set, fetched in the background after the first launch and kept by the service worker, never part of the precache; keep each under 1.5 MB, the build warns when a set is over): paths are written in relative commands with one decimal, parts and muscles of one colour that belong together share one `<path>`, and a shape that is the same in both poses is written once and repeated with `<use>`. Because of those ids, show figures with `<img>` (as the app and `--sheet` do), never pasted inline next to each other.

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
- **Lying on a bench:** `bench` at `[38, 138]`, width 108 (its top is at y 127); `ground` 162; head (53, 113), neck (70, 117), hip (122, 120), shoulder (79, 117), knee (163, 115), ankle (155, 150). Far side shifted `[+4, -3]`.
- **Seated:** hip on the seat top, thigh roughly level, shin down to the floor.
- **Hanging:** no `ground`; a `bar` above the hands.
- **Overhead (press lockouts, pull-ups):** keep the normal coordinates, even if hands or plate go above y 0, and set `scale` on **both** poses (see "Size"; about 0.87–0.92). The pose shrinks toward the floor centre, so everything fits. Check the PNG.

## Size

A figure is drawn as large as its tile allows: the person 12 px inside the left, top and right side, loose equipment and arrows 7 px inside every side, the floor no lower than y 190. `scale` shrinks a pose toward the middle of its floor line (toward the middle of the box when there is no floor), and both poses of a figure share one scale. Of the 168 figures 31 are scaled, 11 of them below 0.9 and none below 0.86.

- **Find the scale, do not guess it.** Move the pose so it sits in the middle of the room it has (a hanging pose usually has to move down, a lying one sideways), then take the largest scale at which the build stays quiet.
- **A body stretched out on the floor** is longer than the tile (about 210 px from fingers to toes), so it cannot reach full size. Keep it as short as an honest pose allows: arms reached overhead go out in a Y, so they are about 13 % shorter on the page (they point a little at the viewer); face down, the toes are tucked under (`toes: "right"`, `footAngle` about 100, the ankle 18 px above the floor); face up, the feet point at the ceiling (`footAngle` about -85). Reference: `gs_Superman_Pull.json`, `gs_Hollow_Hold.json`.
- **A bar pressed overhead** reaches above the box with a full plate: use `radius: 20` on the plates and the largest scale that then fits. Reference: `Standing_Military_Press.json`.
- A test fails when a figure is scaled below 0.85 or its two poses differ in scale.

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
- `moving` (optional, next to `id`): the parts to pick out as moving, in place of what the build works out from the two poses. Any of `head`, `trunk`, `upper arm`, `forearm`, `thigh`, `shin`, `foot`; a limb part stands for both sides, or write `near thigh` or `far forearm` for one side. `[]` picks nothing out. The build fails on a name it does not know. See "Parts that move".
- `label` is a short plain-English description of the pose, for whoever edits the file and for build warnings. The file itself carries no title or aria text: the component sets the image's `alt`.
- `chest` (optional, side view): `up`, `down`, `left` or `right`, the way the chest points. Only when the code guesses wrong, see "Which way the person faces".
- `foreshortened` (optional): a list of `upper arm`, `forearm`, `thigh`, `shin`. Marks bones that are drawn short in this pose because they point at the viewer, on both sides of the body. The length check then accepts that the bone is shorter here than in the other pose (it still warns when it is longer).
- `legs` (optional, front view): `over` draws the thighs over the trunk and over the shins. For a seated person whose knees point at the viewer (thigh machines), so the whole thigh and its muscle show.
- `nearArm` (optional): `under` draws the head over the near arm (over both arms in a front view). No figure uses it and the build fails when the two then overlap; it is only for an arm that really is behind the head and does not touch it on the page. `over` is the default.
- `fist` (optional): knuckles about 10 px past `hand`, to bend the wrist. Only for wrist exercises.
- `near` / `far`: any of `shoulder`, `elbow`, `hand`, `fist`, `hip`, `knee`, `ankle`, `toes`. Leave out an arm or leg that is hidden; an arm needs all three of shoulder, elbow and hand, a leg needs knee and ankle.
- `toes`: `right` (default), `left`, `up` (the foot turned a quarter turn, sole against a platform) or `none` (feet hidden).
- `footAngle` (optional, degrees): turns the shoe about the ankle, heel lifting. 30 = up on the toes (calf raise), 70 = toes on the floor in a plank or push-up (put the ankle 22.5 px above the ground), 165–180 = sole up (hanging with bent knees, kickback). Negative lifts the toes: about -60 for the free foot of a leg that points across the page (leg raise, bench dip, leg extension), about -130 for a leg that points at the ceiling. It reads as a foot; `toes: "up"` there looks like a block, so keep `up` for a sole flat against a platform. For a leg that points left use `toes: "left"` with the same negative angle; face down, `toes: "right"` with about 120.

## Equipment

| `type` | Fields | Use |
|---|---|---|
| `plate` | `at`, `ghost?`, `radius?` | Barbell seen end-on (the bar points at the viewer). Put it where the hands hold the bar. `ghost: true` = dashed start position. `radius` (default 23) draws a smaller plate, on the plate and on its ghost: only where the full plate is what forces the figure to shrink (20 on the standing military press and the push press). For a bar on the upper back (squat, lunge, good morning) put it just behind and below the `neck`, about 12 px behind the spine and 6 px down it, with the hand on it and the elbow below |
| `dumbbell` | `at`, `angle?`, `far?` | Centre just past the hand. `far: true` + `layer: "back"` for the far hand's dumbbell |
| `kettlebell` | `at` | `at` is the handle; the bell hangs below |
| `bar` | `from`, `to` | A straight bar seen from the side: pull-up bar, cable handle, EZ bar along its length |
| `cable` + `pulley` | `from`, `to` / `at` | Cable machines: pulley on the frame, cable to the hands |
| `bench` | `at`, `width`, `angle?`, `height?` | Flat or inclined (`angle` in degrees, negative raises the right end) |
| `pad` | `at`, `width`, `height`, `angle?` | Machine seats, back pads, roller pads |
| `frame` | `points` | Machine frames and uprights, as a thick polyline |
| `box`, `mat`, `ball` | | Plyo box, floor mat, medicine or stability ball |
| `motion` | `d` (SVG path) | Lime dashed arc on the end pose. End `d` with a head marker `m… l… l…` (wing, tip, wing): only its tip and direction are used, the code draws the same solid arrow head everywhere. Keep the line at least 28 px long, and in open space: the build warns when it comes close to the person or the equipment |
| `path` | `from`, `to` | Short lime dashed line, no arrow head |

Every item may take `layer`: `back` (behind the person; default for plates, benches, pads, frames), `middle` (between torso and near limbs) or `front` (over everything; default for hand-held things and motion).

## Machines

Machines are drawn simple: a `frame` for the uprights, `pad`s where the body touches, and a `cable` + `pulley` or a `bar`/handle where the hands push or pull. Do not try to draw the whole machine; three or four shapes that show where the person sits and what they move are enough.

## Cardio and odd ones

For treadmill, bike, rower and similar, draw the person mid-movement in both poses (two phases of the stride or stroke) with simple equipment shapes. If an exercise cannot be shown clearly in two side-view poses, skip it and list it in the review.

## Front view

Set `"view": "front"` on both poses when the movement goes sideways (lateral raises, flyes, abductor/adductor) or twists.

- The person faces the viewer. `near` is their left side (on the viewer's right), `far` their right. Both are drawn in the body colour, and both get the worked muscles.
- Torso: built from the two `shoulder`s and the two leg `hip`s. Keep the shoulders about 34 px apart and the hips about 18: narrower shoulders pull the arms onto the chest. Standing: shoulders at `[117, 61]` / `[83, 61]`, hips `[109, 104]` / `[91, 104]`, head `[100, 34]`, neck `[100, 52]`.
- Feet default to `toes: "front"` (a small front-facing shoe).
- Lying exercises (flyes) can be drawn **from above**: the same front-view body with no `ground`, over a bench drawn as a long `pad` under the torso.
- Keep the head upright and the chin above the shoulder line, also when the person leans toward the viewer: `head` about 16–18 px above `neck`. A head placed below the neck is drawn upside down.
- Reference: `Side_Lateral_Raise.json`.

## Arms and the head

The near arm is drawn over the head and the far arm under it, always. What the pose has to do is keep the head readable: an arm that runs up the middle of the head hides it, and a far hand that pokes out past the head reads as a lump. The build warns about both (see "Build and look").

- **Overhead press, seen from the side.** The upper arm goes up just in front of the face: elbow about 14 px forward of the shoulder and level with the head, the forearm upright above it, the hand above and a little in front of the head. The far arm is the same arm 5 px back. Reference: `Dumbbell_Shoulder_Press.json`. With a barbell locked out the other way works too: the head pushed 8 px forward and the arms straight up behind the face (`Standing_Military_Press.json`).
- **Hanging** (pull-up, chin-up, leg raise). Arms up in front of the ears: elbow about 10 px forward of the shoulder, and the head leaning 3–4 px back from the spine line, between and a little behind the arms. Reference: `Pullups.json`.
- **Overhead triceps extension.** The upper arm is beside the ear and would cover the head. Tilt it back (elbow about 15 px behind the shoulder with the forearm folded, 13 px with the arm straight, shoulder 2 px behind the spine line) and tip the head forward (about 9 px forward of the neck and 14 px above it), so the whole head stays in view with a gap in front of the arm and the forearm drops behind it. The start pose is the folded one, the end pose the straight arm. Reference: `Standing_Dumbbell_Triceps_Extension.json`.
- **Hands behind the head** (crunch, sit-up, air bike). The elbow points forward and up from the chest, so shoulder, elbow and head make a triangle; the forearm comes to the ear and `hand` sits about 6 px from `head` on the elbow's side. When the trunk is upright (the top of a sit-up) keep the elbow at chin height or lower and the fist at the ear, so the forearm passes under the face and not across it. It is drawn as a small fist over the head (a hand within 14 px of `head` is a fist). The far hand goes behind the head, about 2 px from the near one, so only the far forearm shows.
- **Lying presses.** The arm rises from the shoulder, over the chest: the hand stays on the chest side of the shoulder, never over the face. At the bottom the forearm stays upright and keeps its 29 px, with the hand just above the chest; the elbow then sits at or below the bench top and the upper arm is short on the page, because it points at the viewer: mark it `foreshortened`. A dumbbell goes over the chest, a few px clear of the chin. Reference: `Dumbbell_Bench_Press.json`.
- **Pull-ups and chin-ups, top.** The chin is above the bar, the hand on the bar in front of the neck and the elbow below it, a little forward, so the forearm is nearly upright under the face and never across it.
- **Hands pulled to the face** (face pull). Stop the fist in front of the mouth and keep the forearm at chin height, so the head stays whole above the arm.
- **Arms stretched past the head** (superman, ab roller, pullover). Lift the head a few px and keep the arm along its lower edge, or bend the elbow so the arm clears the face.
- **Front view.** Arms pressed up at the viewer go up outside the head (elbows about 21 px out from the middle) and the hands meet above it. Reference: `Dumbbell_Flyes.json`.

## Known limits and workarounds

- **Upper arm pointing at the viewer** (upright rows, face pulls). Do not draw the elbow behind the body. Put it a little forward and up from the shoulder (about 14 px away) and let the forearm hang to the hands: a three-quarter cue that keeps the arm readable.
- **Dumbbells at the sides** (lunges, split squats, step-ups). A dumbbell hanging straight down covers the thigh that is worked. Let the arm hang a little behind the hip (hand about 9 px behind the shoulder), so the dumbbell sits behind the thigh.
- **Rows and presses.** An upper arm that lies across the trunk hides the back or the chest. In a bent-over row put the shoulder about 3.5 px toward the chest side of the spine line (the shoulder hangs) and pull the elbow back until it is a little above the back line: the arm then lies under the lit back and not over it. Reference: `One-Arm_Dumbbell_Row.json`. In a press let the elbow drop below the bench, so the chest stays in view.
- **Cables near the face.** Put the pulley far enough forward that the cable runs clear of the face and the chest, and give a cable that ends at a hand by the head `layer: "middle"`, so the head and the fist are drawn over it.
- **Dumbbell over a worked thigh.** `layer: "middle"` on the near dumbbell draws it behind the near leg: both ends still show and the thigh stays in view (`Stiff-Legged_Dumbbell_Deadlift.json`).

- **Ankles.** Shoes tilt with `footAngle` (see above). Wrists bend with `fist`.
- **Tilted `bench` keeps upright legs.** For incline and decline benches, use a rotated `pad` for the top and `frame` lines for the legs and struts.
- **No shapes for rollers, wheels, ropes, V-bars or trap bars.** Use a small `ball` for rollers and wheels, `cable` segments for a jump rope, two short `bar`s for a V-bar, and a `plate` for a trap bar.
- **Tall or long poses.** Use `scale` on both poses rather than shortening bones, and see "Size" for how to keep it high.
- **A bar the person hangs under** (inverted row). Seen end-on the bar is a dot behind the fist. Draw it along the page as the pull-up bar is, with a rack upright at each end (`frame`s, `bar` in `layer: "back"`), the hands on it and the body hanging under it at an angle.
- **Dumbbell curls** are drawn with both arms curling together: the far forearm and its dumbbell follow the near ones a few px behind, so both show. One-arm exercises (concentration curl, one-arm row, kickback) keep the far arm where it rests.
- **Front view.** Jumping jacks and the side bridge are drawn from the front, since a side view hides the movement.
- **Sideways resistance.** A cable that pulls from the side (Pallof press) cannot be seen side-on: draw the tower behind the person with the pulley at hand height, and show the press itself.
- **Flyes on a bench** are drawn from above the feet: arms pressed up frame the head and meet above it, then open out to the sides.

## Wide figures

A person lying or stretched out on the floor is three or four times as long as high. In a square tile it had to be drawn at about half size and most of the tile stayed empty. Such a figure is laid out **wide**: two tiles of 200×100, the start above the end, in a file of 200×200. The app shows each tile at full width with its own caption (`ExerciseFigure.tsx`), so the person is about twice as large as before.

- `wideFitOf` in `layout.ts` decides and fits. It takes the room both poses need at full size (the person plus 12 px, equipment and arrows plus 7 px, down to 10 px under the floor line) and fits that room into the wide tile with **one** scale and shift for both poses, so nothing jumps between start and end. The pose's own `scale` is not used. A figure is wide when that scale is 0.8 or more (`MIN_WIDE_SCALE`), the room is at least 1.5 times as long as high (`MIN_WIDE_SHAPE`; a seated person gains nothing) and both poses stand on the same floor line. The scale is capped at 1.1 so a short pose does not turn into a close-up.
- `"layout": "wide"` or `"layout": "pair"` in the pose file overrules the rule. Five files ask for wide (the two lying leg raises, flutter kicks, incline push-up, inverted row): raised legs or a bar make the room tall, yet the person is clearly larger wide. Do not ask for wide when the fit is under 0.55 (`MIN_ASKED_WIDE_SCALE`, a test checks it); a square tile then shows the person larger.
- The build warns ("too close to the tile edge") when a fitted person leaves its wide tile, and writes `wide` into `exercise-figures-data.json`. The app takes the layout and the shape of every box from that file, so the room is kept before the picture has loaded and nothing shifts.
- The small preview on the workout card keeps its size (192×96): for a wide figure it shows the end pose alone in one wide tile. Two wide tiles would double the height of the card, and two half-size ones would be what the square tiles were.
- Write the pose as before, in the 200×200 box at any `scale` that passes the checks. Run the build and look: the summary line says how many figures are wide.

## Thumbnails

An exercise without a photo shows its own figure as its thumbnail (`ExerciseThumb.tsx`), on the tile colour of the set and in the theme's colours: the end pose, cropped by CSS from the same file, so no extra files are built. `thumbOf` in `layout.ts` picks the square: the person plus 8 px when that fits in 118 px, else a 118 px square around the lit muscles (a standing person whole would be a 12 px wide line in a 44 px thumbnail). An exercise with neither photo nor figure keeps the small muscle body, then the letter.

## A weight in each hand

In a side view the far arm used to sit right behind the near one, so two arms with two dumbbells read as one. Draw the far hand about 14 px behind the near one at the start and let the far arm lag by about 25° (or stop lower) at the end, and move its dumbbell with it. For arms that hang at the sides (lunges, step-ups, carries) turn the far arm about 10° back from the shoulder. The build warns ("hidden far weights") when the middles of the near and the far dumbbell are closer than 7 px in a pose (`weightPairGap` in `visibility.ts`).

## Checklist for each figure

1. The pose is anatomically possible: joints bend the right way, knees never bend backwards, elbows point back or out.
2. Bone lengths match the table in both poses.
3. Hands are on the equipment (within about 8 px, or the hand stays open); feet are on the floor, a pad or a bench. No bar through the chest or the head.
4. The start and end really differ in the way the exercise moves.
5. Nothing is cut off at the frame edge; the floor line is visible when there is a floor.
6. The worked muscles show where you expect them: on the right side of the limb, and a primary muscle in plain view in **both** poses (the build lists the poses where it is not).
7. No arm runs through the middle of the head, and no far hand is half hidden behind it (the build lists both).
8. Nothing of the person is closer than 12 px to the left, top or right of the pose box, and no weight, bar or arrow closer than 7 px to any side (the build lists the poses where it is). The figure is not smaller than that needs.
9. The arrow sits in open space beside the limb that moves, clear of the person and the equipment (the build lists the ones that are not).
10. The parts with the stronger outline are the ones that move in this exercise. If not, fix the pose first, and use `"moving"` only when the pose is right. A hold has no stronger outline and no arrow.
11. The PNG has been opened and looked at.

## Reviewing

Build a sheet with `--sheet`, open it, and for each figure ask: would someone who has never done this exercise understand the movement from these two poses? Mark each as **good**, **fix** (say what) or **skip** (cannot be shown well). Fix, rebuild, and look again.

After a change to the look, old figures are replaced on installed apps without any work. The address of a figure ends in `?v=` and the first eight digits of a hash of its two files (`figureUrl`, from `exercise-figures-data.json`), so a figure that was redrawn has a new address and one that was not keeps its old one. `src/pwa/warm-figures.ts` fetches, in the background, only the addresses of the current set that the cache does not hold yet, and then drops the cached drawings no set shows any more. Dark themes share the dark set and light themes the light one, whatever the accent, so a change between two dark themes downloads nothing. The version in the heading "The look (v13)" is only a name for people.
