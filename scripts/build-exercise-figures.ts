import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import seed from '../src/exercises/exercise-seed.json'
import { MIN_ARROW_HEAD_GAP, MIN_ARROW_LINE_GAP, MIN_TILE_MARGIN, MAX_LIT_CONTACT, MIN_MOVING_AREA, MIN_MOVING_OUTLINE, MIN_PRIMARY_AREA, arrowGaps, headArmReport, litAreas, movingAreas, movingOutline, tightGear, tightSides, weightPairGap, MIN_WEIGHT_PAIR_GAP } from './exercise-figures/visibility'
import { contrastProblems } from './exercise-figures/contrast'
import { cueOf } from './exercise-figures/cue'
import { drawnPersonBox, thumbOf, wideFitOf, type WideFit } from './exercise-figures/layout'
import { isMovingName, movingSegments } from './exercise-figures/moving'
import { MUSCLE_IDS, WIDE_TILE, drawFigure, isForeshortened, type Figure, type Limbs, type MuscleId, type MuscleLevels, type Point, type Pose } from './exercise-figures/figure'

const POSES_DIR = new URL('./exercise-figures/poses/', import.meta.url).pathname
const PUBLIC_DIR = new URL('../public/exercise-figures/', import.meta.url).pathname
const INDEX_PATH = new URL('../src/exercises/exercise-figures.json', import.meta.url).pathname
/** The figures on which no part is picked out as moving (holds, whole-body moves): the app leaves the line about the bold outline out for them. */
const PLAIN_INDEX_PATH = new URL('../src/exercises/exercise-figures-plain.json', import.meta.url).pathname
/**
 * What the app has to know about each figure before it loads: `v` names the drawing (it changes when the
 * file does, so a new drawing is fetched again and an old one is never shown in a new layout), `wide`
 * marks a figure of two wide tiles, one above the other, and `thumb` is the square of the file, [x, y, size],
 * that a thumbnail shows.
 */
const DATA_PATH = new URL('../src/exercises/exercise-figures-data.json', import.meta.url).pathname
interface FigureData {
  v: string
  wide?: true
  thumb: [number, number, number]
}
/** Each set of figures is fetched by the app after launch: keep it under this many bytes. */
const MAX_SET_BYTES = 1_500_000
/** Bone lengths may change this much between the two poses (foreshortening) before the check warns. */
const MAX_LENGTH_CHANGE = 0.35

const names = new Map(seed.map((exercise) => [exercise.id, exercise.name]))
const exercises = new Map(seed.map((exercise) => [exercise.id, exercise]))
const isMuscle = (value: string): value is MuscleId => (MUSCLE_IDS as readonly string[]).includes(value)

/** The muscles the exercise works, from the seed: these are filled in on its figure. A primary muscle stays primary when it is listed as both. */
function workedMuscles(id: string): MuscleLevels {
  const exercise = exercises.get(id)
  const levels: MuscleLevels = {}
  for (const muscle of exercise?.secondaryMuscles ?? []) if (isMuscle(muscle)) levels[muscle] = 'secondary'
  for (const muscle of exercise?.primaryMuscles ?? []) if (isMuscle(muscle)) levels[muscle] = 'primary'
  return levels
}
const args = process.argv.slice(2)
const pngDir = args.includes('--png') ? args[args.indexOf('--png') + 1] : undefined
const sheetPath = args.includes('--sheet') ? args[args.indexOf('--sheet') + 1] : undefined
/** `--out <dir>` writes the figures somewhere else and leaves the app's own files alone: for trying a look. */
const outDir = args.includes('--out') ? args[args.indexOf('--out') + 1] : undefined
const OUTPUT_DIR = outDir ? `${outDir.replace(/\/$/, '')}/` : PUBLIC_DIR
/** The same figures in light colours, for the light themes. */
const LIGHT_DIR = join(OUTPUT_DIR, 'light')
const only = args.filter((arg, index) => !arg.startsWith('--') && !['--png', '--sheet', '--out'].includes(args[index - 1] ?? ''))

const distance = (a?: Point, b?: Point) => (a && b ? Math.hypot(a[0] - b[0], a[1] - b[1]) : undefined)

function bones(pose: Pose, side: 'near' | 'far'): Record<string, number | undefined> {
  const limbs: Limbs | undefined = pose.body[side]
  if (!limbs) return {}
  return {
    [`${side} upper arm`]: distance(limbs.shoulder, limbs.elbow),
    [`${side} forearm`]: distance(limbs.elbow, limbs.hand),
    [`${side} thigh`]: distance(limbs.hip ?? pose.body.hip, limbs.knee),
    [`${side} shin`]: distance(limbs.knee, limbs.ankle),
  }
}

/** Problems that make a figure look wrong: points off the canvas, limbs that change length. */
function checkFigure(figure: Figure): string[] {
  const problems: string[] = []
  if (!names.has(figure.id)) problems.push('id is not in the exercise seed')
  const exercise = exercises.get(figure.id)
  for (const muscle of [...(exercise?.primaryMuscles ?? []), ...(exercise?.secondaryMuscles ?? [])]) if (!isMuscle(muscle)) problems.push(`muscle "${muscle}" has no shape on the figure`)
  for (const name of figure.moving ?? []) if (!isMovingName(name)) problems.push(`"${String(name)}" under moving is not a part of the body`)
  for (const pose of figure.poses) {
    const { head, neck, hip, near, far } = pose.body
    const points = [head, neck, hip, ...[near, far].flatMap((limbs) => (limbs ? [limbs.shoulder, limbs.elbow, limbs.hand, limbs.fist, limbs.hip, limbs.knee, limbs.ankle] : []))]
    if (points.some((point) => point?.some((value) => value < -60 || value > 200))) problems.push(`${pose.label}: a body point is outside -60–200`)
  }
  for (const side of ['near', 'far'] as const) {
    const [first, second] = figure.poses.map((pose) => bones(pose, side))
    for (const [bone, length] of Object.entries(first)) {
      const other = second[bone]
      if (!length || !other) continue
      if (isForeshortened(figure.poses, bone, length, other)) continue
      if (Math.abs(length - other) / Math.max(length, other) > MAX_LENGTH_CHANGE) problems.push(`${bone} changes from ${Math.round(length)} to ${Math.round(other)}`)
    }
  }
  return problems
}

/** Poses in which the primary muscles are hidden or too small to see, as "label: N px²" notes. */
function hiddenPrimaries(figure: Figure, muscles: MuscleLevels): string[] {
  if (!Object.values(muscles).includes('primary')) return []
  return figure.poses.flatMap((pose, index) => {
    const area = litAreas(pose, figure.poses[1 - index], muscles).primary
    return area < MIN_PRIMARY_AREA ? [`primary muscle hard to see (${Math.round(area)} px² lit) in "${pose.label}"`] : []
  })
}

/** Arms that are drawn wrongly against the head (errors) or that make the head hard to read (warnings). */
function headArmNotes(figure: Figure, muscles: MuscleLevels): { errors: string[]; warnings: string[] } {
  const notes = { errors: [] as string[], warnings: [] as string[] }
  figure.poses.forEach((pose, index) => {
    const report = headArmReport(pose, figure.poses[1 - index], muscles)
    for (const error of report.errors) notes.errors.push(`${figure.id}: ${error} in "${pose.label}"`)
    for (const warning of report.warnings) notes.warnings.push(`${figure.id}: ${warning} in "${pose.label}"`)
  })
  return notes
}

/** Motion arrows that touch or crowd the person, the equipment or the floor line, as "label: gap" notes. */
function crowdedArrows(figure: Figure, muscles: MuscleLevels): string[] {
  return figure.poses.flatMap((pose, index) => {
    const gaps = arrowGaps(pose, figure.poses[1 - index], muscles)
    if (!gaps) return []
    const notes: string[] = []
    if (gaps.head < MIN_ARROW_HEAD_GAP) notes.push(`arrow head is ${gaps.head.toFixed(1)} px from the person or the equipment in "${pose.label}"`)
    if (gaps.line < MIN_ARROW_LINE_GAP) notes.push(`arrow line is ${gaps.line.toFixed(1)} px from the person or the equipment in "${pose.label}"`)
    return notes
  })
}

/**
 * A weak cue: a limb that is too faint against the tile or a moving part that is too close to a still
 * one, in either set, and a pose in which the parts that move are hidden behind something, or in which
 * their bold outline is hidden or runs against a lit muscle.
 */
function weakCues(figure: Figure, muscles: MuscleLevels): string[] {
  const cue = cueOf(figure)
  const hasCue = cue.segments.size > 0
  const notes = (['dark', 'light'] as const).flatMap((variant) => contrastProblems(variant, hasCue, cue.level))
  if (!hasCue) return notes
  figure.poses.forEach((pose, index) => {
    const area = movingAreas(pose, figure.poses[1 - index], muscles, cue.poses[index]).parts
    if (area < MIN_MOVING_AREA) notes.push(`the parts that move are hard to see (${Math.round(area)} px² in view) in "${pose.label}"`)
    const outline = movingOutline(pose, figure.poses[1 - index], muscles, cue.poses[index])
    if (outline.area < MIN_MOVING_OUTLINE) notes.push(`the bold outline of the parts that move is hard to see (${Math.round(outline.area)} px² in view) in "${pose.label}"`)
    if (outline.litContact > MAX_LIT_CONTACT) notes.push(`${Math.round(outline.litContact * 100)} % of the bold outline lies against a lit muscle in "${pose.label}"`)
  })
  return notes
}

/** Poses of a wide figure in which the fitted person comes too close to a side of its wide tile. */
function clippedWidePoses(figure: Figure, fit: WideFit): string[] {
  return figure.poses.flatMap((pose, index) => {
    const [left, top, right, bottom] = drawnPersonBox(pose, figure.poses[1 - index], fit)
    const margin = MIN_TILE_MARGIN * fit.scale - 0.5
    const isInside = left >= margin && top >= margin && right <= WIDE_TILE.width - margin && bottom <= WIDE_TILE.height - 3
    return isInside ? [] : [`the person does not fit the wide tile in "${pose.label}"`]
  })
}

/** Side-view poses in which the far hand's weight hides behind the near one. */
function hiddenWeights(figure: Figure): string[] {
  return figure.poses.flatMap((pose) => {
    const gap = weightPairGap(pose)
    return gap === undefined || gap >= MIN_WEIGHT_PAIR_GAP ? [] : [`the far weight is ${gap.toFixed(1)} px from the near one in "${pose.label}": move the far arm so both show`]
  })
}

/** Poses in which the person, or something loose such as a plate or an arrow, touches or nearly touches the edge of the tile. */
function clippedPoses(figure: Figure): string[] {
  return figure.poses.flatMap((pose, index) => [
    ...tightSides(pose, figure.poses[1 - index]).map((side) => `the person is ${side} in "${pose.label}"`),
    ...tightGear(pose, figure.poses[1 - index]).map((side) => `a weight, a bar or an arrow is ${side} in "${pose.label}"`),
  ])
}

let hasWarnedNoConverter = false

function renderPng(svgPath: string, id: string): void {
  if (!pngDir) return
  mkdirSync(pngDir, { recursive: true })
  if (!Bun.which('rsvg-convert')) {
    if (!hasWarnedNoConverter) console.error('rsvg-convert is not installed: no PNGs written. Open the --sheet page in a browser instead.')
    hasWarnedNoConverter = true
    return
  }
  const result = Bun.spawnSync(['rsvg-convert', '-w', '800', '-o', join(pngDir, `${id}.png`), svgPath], { stderr: 'pipe' })
  if (result.exitCode !== 0) console.error(`${id}: png failed ${result.stderr.toString()}`)
}

function writeSheet(ids: string[]): void {
  if (!sheetPath) return
  const cards = ids.map((id) => `<figure><img src="file://${OUTPUT_DIR}${id}.svg" alt=""><figcaption>${names.get(id) ?? id}<br><small>${id}</small></figcaption></figure>`).join('\n')
  writeFileSync(sheetPath, `<!doctype html><meta charset="utf-8"><style>body{margin:0;padding:16px;background:#0b0b0c;color:#d4d4d8;font:13px system-ui;display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:16px}figure{margin:0}img{width:100%}small{color:#71717a}</style>${cards}`)
}

mkdirSync(LIGHT_DIR, { recursive: true })
const files = readdirSync(POSES_DIR).filter((file) => file.endsWith('.json'))
const built: string[] = []
let problemCount = 0
const hidden: string[] = []
const headErrors: string[] = []
const headWarnings: string[] = []
const arrowWarnings: string[] = []
const cueWarnings: string[] = []
const edgeWarnings: string[] = []
const pairWarnings: string[] = []
const data: Record<string, FigureData> = {}
const shortHash = (text: string) => createHash('sha256').update(text).digest('hex').slice(0, 8)
for (const file of files) {
  const figure = JSON.parse(readFileSync(join(POSES_DIR, file), 'utf8')) as Figure
  if (only.length > 0 && !only.includes(figure.id)) continue
  for (const problem of checkFigure(figure)) {
    problemCount += 1
    console.warn(`${figure.id}: ${problem}`)
  }
  const svgPath = join(OUTPUT_DIR, `${figure.id}.svg`)
  const muscles = workedMuscles(figure.id)
  for (const note of hiddenPrimaries(figure, muscles)) hidden.push(`${figure.id}: ${note}`)
  const headNotes = headArmNotes(figure, muscles)
  headErrors.push(...headNotes.errors)
  headWarnings.push(...headNotes.warnings)
  for (const note of crowdedArrows(figure, muscles)) arrowWarnings.push(`${figure.id}: ${note}`)
  const fit = wideFitOf(figure)
  for (const note of [...clippedPoses(figure), ...(fit ? clippedWidePoses(figure, fit) : [])]) edgeWarnings.push(`${figure.id}: ${note}`)
  for (const note of hiddenWeights(figure)) pairWarnings.push(`${figure.id}: ${note}`)
  for (const note of weakCues(figure, muscles)) cueWarnings.push(`${figure.id}: ${note}`)
  const [dark, light] = [drawFigure(figure, 'dark', muscles, fit), drawFigure(figure, 'light', muscles, fit)]
  writeFileSync(svgPath, dark)
  writeFileSync(join(LIGHT_DIR, `${figure.id}.svg`), light)
  data[figure.id] = { v: shortHash(dark + light), ...(fit ? { wide: true as const } : {}), thumb: thumbOf(figure, fit, muscles) }
  renderPng(svgPath, figure.id)
  built.push(figure.id)
}
const allIds = readdirSync(OUTPUT_DIR).filter((file) => file.endsWith('.svg')).map((file) => file.replace(/\.svg$/, '')).filter((id) => existsSync(join(POSES_DIR, `${id}.json`))).sort()
if (!outDir) {
  writeFileSync(INDEX_PATH, `${JSON.stringify(allIds, null, 2)}\n`)
  const isPlain = (id: string) => movingSegments(JSON.parse(readFileSync(join(POSES_DIR, `${id}.json`), 'utf8')) as Figure).size === 0
  writeFileSync(PLAIN_INDEX_PATH, `${JSON.stringify(allIds.filter(isPlain), null, 2)}\n`)
  // A build of a few figures keeps what is known about the others.
  const known = existsSync(DATA_PATH) ? (JSON.parse(readFileSync(DATA_PATH, 'utf8')) as Record<string, FigureData>) : {}
  const lines = allIds.map((id) => `  ${JSON.stringify(id)}: ${JSON.stringify(data[id] ?? known[id])}`)
  writeFileSync(DATA_PATH, `{\n${lines.join(',\n')}\n}\n`)
}
const setBytes = (dir: string) => allIds.reduce((total, id) => total + (existsSync(join(dir, `${id}.svg`)) ? statSync(join(dir, `${id}.svg`)).size : 0), 0)
const sizes = { dark: setBytes(OUTPUT_DIR), light: setBytes(LIGHT_DIR) }
for (const [set, bytes] of Object.entries(sizes)) {
  if (bytes <= MAX_SET_BYTES) continue
  problemCount += 1
  console.warn(`the ${set} set is ${(bytes / 1e6).toFixed(2)} MB, over the ${MAX_SET_BYTES / 1e6} MB a set may weigh`)
}
writeSheet(only.length > 0 ? built : allIds)
for (const note of [...hidden, ...headWarnings, ...arrowWarnings, ...cueWarnings, ...edgeWarnings, ...pairWarnings]) console.warn(note)
for (const note of headErrors) console.error(note)
const wideCount = Object.values(data).filter((entry) => entry.wide).length
console.log(`Built ${built.length} figures (${wideCount} wide), ${problemCount} warnings, ${hidden.length} poses with a primary muscle that is hard to see, ${headErrors.length} poses with the head over the near arm, ${headWarnings.length} arm-and-head warnings, ${arrowWarnings.length} crowded arrows, ${cueWarnings.length} weak cues, ${edgeWarnings.length} poses too close to the tile edge, ${pairWarnings.length} hidden far weights. ${allIds.length} of ${seed.length} exercises have a figure. Dark set ${(sizes.dark / 1e6).toFixed(2)} MB, light set ${(sizes.light / 1e6).toFixed(2)} MB.`)
if (headErrors.length > 0) process.exitCode = 1
