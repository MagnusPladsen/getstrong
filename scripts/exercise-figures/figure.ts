/**
 * Draws GetStrong's exercise figures: a side-view pictogram per pose, start and end side by side.
 * Poses live in scripts/exercise-figures/poses/<exerciseId>.json; see docs/exercise-figures.md.
 */

export type Point = [number, number]
export type Toes = 'right' | 'left' | 'up' | 'front' | 'none'

export interface Limbs {
  shoulder?: Point
  elbow?: Point
  hand?: Point
  /** Optional knuckles, about 10 px past `hand`: bends the wrist. Only for exercises where the wrist moves. */
  fist?: Point
  hip?: Point
  knee?: Point
  ankle?: Point
  toes?: Toes
}

export interface Body {
  head: Point
  neck: Point
  hip: Point
  near: Limbs
  far?: Limbs
}

export type Layer = 'back' | 'middle' | 'front'

export type Equipment =
  | { type: 'plate'; at: Point; layer?: Layer; ghost?: boolean }
  | { type: 'dumbbell'; at: Point; angle?: number; layer?: Layer; far?: boolean }
  | { type: 'kettlebell'; at: Point; layer?: Layer }
  | { type: 'bar'; from: Point; to: Point; layer?: Layer }
  | { type: 'cable'; from: Point; to: Point; layer?: Layer }
  | { type: 'pulley'; at: Point; layer?: Layer }
  | { type: 'bench'; at: Point; width: number; angle?: number; height?: number; layer?: Layer }
  | { type: 'pad'; at: Point; width: number; height: number; angle?: number; layer?: Layer }
  | { type: 'frame'; points: Point[]; layer?: Layer }
  | { type: 'mat'; at: Point; width: number; layer?: Layer }
  | { type: 'box'; at: Point; width: number; height: number; layer?: Layer }
  | { type: 'ball'; at: Point; radius?: number; layer?: Layer }
  | { type: 'motion'; d: string }
  | { type: 'path'; from: Point; to: Point }

export interface Pose {
  label: string
  /** Floor height; omit for no floor (hanging). */
  ground?: number
  /** `front`: the person faces the viewer; `near` is their left side (viewer's right), `far` their right. Default `side`. */
  view?: 'side' | 'front'
  /** Shrinks the whole pose toward the floor centre, for poses too tall for the box (overhead lockouts). Use the same value on both poses. */
  scale?: number
  body: Body
  equipment?: Equipment[]
}

export interface Figure {
  id: string
  poses: [Pose, Pose]
}

/** Plain colours: the figure brings its own dark card, so it reads the same in light and dark mode. */
const COLORS = {
  card: '#161618',
  floor: '#2a2a2e',
  shadow: '#0b0b0c',
  body: '#d4d4d8',
  arm: '#b4b4bb',
  farLeg: '#71717a',
  farArm: '#5f5f67',
  metal: '#a1a1aa',
  iron: '#71717a',
  ironDark: '#27272a',
  equipment: '#3f3f46',
  equipmentEdge: '#52525b',
  accent: '#b6f23f',
}

const EDGE = 3.5
const round = (value: number) => Math.round(value * 10) / 10

function taper(from: Point, to: Point, startWidth: number, endWidth: number, color: string): string {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]]
  const length = Math.hypot(dx, dy) || 1
  const [nx, ny] = [-dy / length, dx / length]
  const [r1, r2] = [startWidth / 2, endWidth / 2]
  const corners: Point[] = [
    [from[0] + nx * r1, from[1] + ny * r1],
    [to[0] + nx * r2, to[1] + ny * r2],
    [to[0] - nx * r2, to[1] - ny * r2],
    [from[0] - nx * r1, from[1] - ny * r1],
  ]
  const points = corners.map(([x, y]) => `${round(x)},${round(y)}`).join(' ')
  return `<polygon points="${points}" fill="${color}"/><circle cx="${from[0]}" cy="${from[1]}" r="${round(r1)}" fill="${color}"/><circle cx="${to[0]}" cy="${to[1]}" r="${round(r2)}" fill="${color}"/>`
}

/** A limb segment with a dark edge so overlapping parts stay readable. */
function segment(from: Point, to: Point, startWidth: number, endWidth: number, color: string, hasEdge = true): string {
  const edge = hasEdge ? taper(from, to, startWidth + EDGE, endWidth + EDGE, COLORS.card) : ''
  return edge + taper(from, to, startWidth, endWidth, color)
}

function shoe(ankle: Point, toes: Toes, color: string): string {
  if (toes === 'none') return ''
  const [x, y] = ankle
  if (toes === 'front') return `<rect x="${x - 7}" y="${y - 3}" width="14" height="10" rx="4.5" fill="${color}" stroke="${COLORS.card}" stroke-width="2"/>`
  if (toes === 'up') return `<rect x="${x - 4}" y="${y - 22}" width="9" height="22" rx="4" fill="${color}" stroke="${COLORS.card}" stroke-width="2"/>`
  const direction = toes === 'right' ? 1 : -1
  const d = `M${x - 6 * direction} ${y + 1} q0 -5 ${6 * direction} -5 l${4 * direction} 0 q${4 * direction} 0 ${8 * direction} 4 l${6 * direction} 3 q${3 * direction} 1 ${3 * direction} 4 l0 1 l${-27 * direction} 0 z`
  return `<path d="${d}" fill="${color}" stroke="${COLORS.card}" stroke-width="2"/>`
}

function leg(hip: Point, limbs: Limbs, color: string): string {
  if (!limbs.knee || !limbs.ankle) return ''
  return segment(limbs.hip ?? hip, limbs.knee, 18, 13, color) + segment(limbs.knee, limbs.ankle, 12.5, 8.5, color) + shoe(limbs.ankle, limbs.toes ?? 'right', color)
}

function arm(limbs: Limbs, color: string): string {
  if (!limbs.shoulder || !limbs.elbow || !limbs.hand) return ''
  const wrist = limbs.fist ? segment(limbs.hand, limbs.fist, 7, 8, color) : ''
  const [x, y] = limbs.fist ?? limbs.hand
  return (
    segment(limbs.shoulder, limbs.elbow, 11, 8.5, color) +
    segment(limbs.elbow, limbs.hand, 8.5, 6.5, color) +
    wrist +
    `<circle cx="${x}" cy="${y}" r="5.5" fill="${color}" stroke="${COLORS.card}" stroke-width="2"/>`
  )
}

function torso(neck: Point, hip: Point): string {
  const chest: Point = [round(neck[0] * 0.55 + hip[0] * 0.45), round(neck[1] * 0.55 + hip[1] * 0.45)]
  return segment(neck, chest, 23, 19, COLORS.body) + segment(chest, hip, 19, 18, COLORS.body, false)
}

function head(center: Point, neck: Point): string {
  return (
    segment(neck, center, 9, 8, COLORS.body) +
    `<circle cx="${center[0]}" cy="${center[1]}" r="13" fill="${COLORS.card}"/><circle cx="${center[0]}" cy="${center[1]}" r="11.5" fill="${COLORS.body}"/>`
  )
}

function rotated(at: Point, angle: number | undefined, inner: string): string {
  return angle ? `<g transform="rotate(${angle} ${at[0]} ${at[1]})">${inner}</g>` : inner
}

function drawEquipment(item: Equipment): string {
  switch (item.type) {
    case 'plate': {
      const [x, y] = item.at
      if (item.ghost) return `<circle cx="${x}" cy="${y}" r="22" fill="none" stroke="${COLORS.iron}" stroke-width="2" stroke-dasharray="4 5" opacity="0.6"/>`
      return `<circle cx="${x}" cy="${y}" r="23" fill="${COLORS.ironDark}" stroke="${COLORS.iron}" stroke-width="3"/><circle cx="${x}" cy="${y}" r="14" fill="none" stroke="${COLORS.equipment}" stroke-width="3"/><circle cx="${x}" cy="${y}" r="5" fill="${COLORS.metal}"/>`
    }
    case 'dumbbell': {
      const [x, y] = item.at
      const tone = item.far ? COLORS.equipmentEdge : COLORS.metal
      return rotated(
        item.at,
        item.angle,
        `<rect x="${x - 11}" y="${y - 2.5}" width="22" height="5" rx="2" fill="${tone}"/><rect x="${x - 17}" y="${y - 9}" width="8" height="18" rx="2.5" fill="${COLORS.ironDark}" stroke="${tone}" stroke-width="2"/><rect x="${x + 9}" y="${y - 9}" width="8" height="18" rx="2.5" fill="${COLORS.ironDark}" stroke="${tone}" stroke-width="2"/>`,
      )
    }
    case 'kettlebell': {
      const [x, y] = item.at
      return `<path d="M${x - 7} ${y - 4} q0 -12 7 -12 q7 0 7 12" fill="none" stroke="${COLORS.metal}" stroke-width="4" stroke-linecap="round"/><circle cx="${x}" cy="${y + 8}" r="12" fill="${COLORS.ironDark}" stroke="${COLORS.iron}" stroke-width="2.5"/>`
    }
    case 'bar':
      return `<line x1="${item.from[0]}" y1="${item.from[1]}" x2="${item.to[0]}" y2="${item.to[1]}" stroke="${COLORS.metal}" stroke-width="5" stroke-linecap="round"/>`
    case 'cable':
      return `<line x1="${item.from[0]}" y1="${item.from[1]}" x2="${item.to[0]}" y2="${item.to[1]}" stroke="${COLORS.iron}" stroke-width="2"/>`
    case 'pulley': {
      const [x, y] = item.at
      return `<circle cx="${x}" cy="${y}" r="7" fill="${COLORS.ironDark}" stroke="${COLORS.iron}" stroke-width="2.5"/><circle cx="${x}" cy="${y}" r="2" fill="${COLORS.metal}"/>`
    }
    case 'bench': {
      const [x, y] = item.at
      const height = item.height ?? 26
      const top = rotated(item.at, item.angle, `<rect x="${x}" y="${y - 11}" width="${item.width}" height="11" rx="5" fill="${COLORS.equipment}" stroke="${COLORS.equipmentEdge}" stroke-width="2"/>`)
      const legs = [x + 10, x + item.width - 18]
        .map((legX) => `<rect x="${legX}" y="${y}" width="8" height="${height}" rx="2" fill="${COLORS.equipment}"/><rect x="${legX - 8}" y="${y + height - 4}" width="24" height="5" rx="2" fill="${COLORS.equipment}"/>`)
        .join('')
      return legs + top
    }
    case 'pad': {
      const [x, y] = item.at
      return rotated(item.at, item.angle, `<rect x="${x}" y="${y}" width="${item.width}" height="${item.height}" rx="5" fill="${COLORS.equipment}" stroke="${COLORS.equipmentEdge}" stroke-width="2"/>`)
    }
    case 'frame': {
      const points = item.points.map(([x, y]) => `${x},${y}`).join(' ')
      return `<polyline points="${points}" fill="none" stroke="${COLORS.equipment}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`
    }
    case 'mat': {
      const [x, y] = item.at
      return `<rect x="${x}" y="${y - 4}" width="${item.width}" height="4" rx="2" fill="${COLORS.equipment}"/>`
    }
    case 'box': {
      const [x, y] = item.at
      return `<rect x="${x}" y="${y}" width="${item.width}" height="${item.height}" rx="4" fill="${COLORS.equipment}" stroke="${COLORS.equipmentEdge}" stroke-width="2"/>`
    }
    case 'ball': {
      const [x, y] = item.at
      return `<circle cx="${x}" cy="${y}" r="${item.radius ?? 12}" fill="${COLORS.ironDark}" stroke="${COLORS.iron}" stroke-width="2.5"/>`
    }
    case 'motion':
      return `<path d="${item.d}" fill="none" stroke="${COLORS.accent}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="3 5" opacity="0.85"/>`
    case 'path':
      return `<line x1="${item.from[0]}" y1="${item.from[1]}" x2="${item.to[0]}" y2="${item.to[1]}" stroke="${COLORS.accent}" stroke-width="2" stroke-dasharray="3 5" opacity="0.7"/>`
  }
}

function layerOf(item: Equipment): Layer {
  if (item.type === 'motion' || item.type === 'path') return 'front'
  return item.layer ?? (item.type === 'plate' || item.type === 'bench' || item.type === 'pad' || item.type === 'frame' || item.type === 'mat' || item.type === 'box' ? 'back' : 'front')
}

function ground(y: number): string {
  return `<ellipse cx="100" cy="${y + 3}" rx="46" ry="5" fill="${COLORS.shadow}" opacity="0.9"/><line x1="24" y1="${y}" x2="176" y2="${y}" stroke="${COLORS.floor}" stroke-width="2"/>`
}

/** Front-view torso: a rounded shape from the two shoulders down to the two hips. */
function frontTorso(neck: Point, body: Body): string {
  const near = body.near.shoulder ?? [neck[0] + 15, neck[1] + 8]
  const far = body.far?.shoulder ?? [neck[0] - 15, neck[1] + 8]
  const nearHip = body.near.hip ?? [body.hip[0] + 9, body.hip[1]]
  const farHip = body.far?.hip ?? [body.hip[0] - 9, body.hip[1]]
  const points = [far, near, nearHip, farHip].map(([x, y]) => `${x},${y}`).join(' ')
  const outline = (width: number, color: string) => `<polygon points="${points}" fill="${color}" stroke="${color}" stroke-width="${width}" stroke-linejoin="round"/>`
  return outline(14 + EDGE, COLORS.card) + outline(14, COLORS.body)
}

function drawFrontBody(body: Body): string {
  const legs = [body.far, body.near].map((limbs) => (limbs ? leg(body.hip, { toes: 'front', ...limbs }, COLORS.body) : '')).join('')
  const arms = [body.far, body.near].map((limbs) => (limbs ? arm(limbs, COLORS.arm) : '')).join('')
  return legs + frontTorso(body.neck, body) + head(body.head, body.neck) + arms
}

/** One pose drawn in a 200×200 box, back to front. */
export function drawPose(pose: Pose): string {
  const { body } = pose
  const equipment = pose.equipment ?? []
  const inLayer = (layer: Layer) => equipment.filter((item) => layerOf(item) === layer).map(drawEquipment).join('')
  const parts = pose.view === 'front'
    ? [pose.ground === undefined ? '' : ground(pose.ground), inLayer('back'), inLayer('middle'), drawFrontBody(body), inLayer('front')].join('')
    : [
    pose.ground === undefined ? '' : ground(pose.ground),
    inLayer('back'),
    body.far ? arm(body.far, COLORS.farArm) : '',
    body.far ? leg(body.hip, body.far, COLORS.farLeg) : '',
    torso(body.neck, body.hip),
    inLayer('middle'),
    leg(body.hip, body.near, COLORS.body),
    head(body.head, body.neck),
    arm(body.near, COLORS.arm),
    inLayer('front'),
  ].join('')
  if (!pose.scale || pose.scale === 1) return parts
  const [cx, cy] = [100, pose.ground ?? 100]
  return `<g transform="translate(${cx} ${cy}) scale(${pose.scale}) translate(${-cx} ${-cy})">${parts}</g>`
}

const frame = () => `<rect x="4" y="4" width="192" height="192" rx="16" fill="${COLORS.card}"/>`

/** Start and end side by side, 400×200, as a standalone SVG file. */
export function drawFigure(figure: Figure, name: string): string {
  const [start, end] = figure.poses
  const label = `${name}: ${start.label}, then ${end.label}`.replace(/[<>&"]/g, '')
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 200" role="img" aria-label="${label}">` +
    `<g>${frame()}${drawPose(start)}</g><g transform="translate(200 0)">${frame()}${drawPose(end)}</g></svg>\n`
  )
}
