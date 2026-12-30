import { MUSCLES } from '../../src/db/types'
import { MUSCLE_IDS, PALETTES, drawFigure, drawPose, isForeshortened, type Figure, type Pose, type MuscleId, type Variant } from './figure'
import squat from './poses/Barbell_Squat.json'
import curlPoses from './poses/Dumbbell_Bicep_Curl.json'
import lateralRaise from './poses/Side_Lateral_Raise.json'

const sideFigure = squat as unknown as Figure
const frontFigure = lateralRaise as unknown as Figure
const curl = curlPoses as unknown as Figure

/** Muscles that are hidden from one side of the body and are left out there. */
const HIDDEN_FROM_THE_SIDE: MuscleId[] = ['adductors']
const HIDDEN_FROM_THE_FRONT: MuscleId[] = ['glutes', 'hamstrings', 'lower_back', 'middle_back', 'triceps']

/** How many elements of a drawing are filled with the given muscle level. */
function countFilled(svg: string, level: 'primary' | 'secondary'): number {
  const className = level === 'primary' ? 'p' : 's'
  return [...svg.matchAll(/class="([^"]+)"/g)].filter((match) => match[1].split(' ').includes(className)).length
}

function relativeLuminance(hex: string): number {
  const [red, green, blue] = [1, 3, 5].map((start) => {
    const share = Number.parseInt(hex.slice(start, start + 2), 16) / 255
    return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue
}

function contrastRatio(first: string, second: string): number {
  const [lighter, darker] = [relativeLuminance(first), relativeLuminance(second)].sort((a, b) => b - a)
  return (lighter + 0.05) / (darker + 0.05)
}

describe('exercise figure muscles', () => {
  test('should know every muscle id of the exercise seed', () => {
    expect([...MUSCLE_IDS].sort()).toEqual([...MUSCLES].sort())
  })

  test('should draw no muscle when the exercise lists none', () => {
    const svg = drawFigure(sideFigure, 'dark')

    expect(countFilled(svg, 'primary') + countFilled(svg, 'secondary')).toBe(0)
  })

  test.each(MUSCLE_IDS.filter((muscle) => !HIDDEN_FROM_THE_SIDE.includes(muscle)))('should fill in %s on a side view', (muscle) => {
    expect(countFilled(drawFigure(sideFigure, 'dark', { [muscle]: 'primary' }), 'primary')).toBeGreaterThan(0)
  })

  test.each(MUSCLE_IDS.filter((muscle) => !HIDDEN_FROM_THE_FRONT.includes(muscle)))('should fill in %s on a front view', (muscle) => {
    expect(countFilled(drawFigure(frontFigure, 'dark', { [muscle]: 'secondary' }), 'secondary')).toBeGreaterThan(0)
  })

  test.each([
    ['side', sideFigure, HIDDEN_FROM_THE_SIDE],
    ['front', frontFigure, HIDDEN_FROM_THE_FRONT],
  ] as const)('should skip a muscle that cannot be seen in a %s view', (_view, figure, hidden) => {
    const levels = Object.fromEntries(hidden.map((muscle) => [muscle, 'primary']))

    expect(drawFigure(figure, 'dark', levels)).toBe(drawFigure(figure, 'dark'))
  })

  test('should fill in only the near-side limb on a side view', () => {
    const [start, end] = curl.poses

    const drawing = drawPose(start, end, { biceps: 'primary', quadriceps: 'secondary' })

    // One shape each, although both arms and both legs are drawn.
    expect(drawing.match(/class="primary"/g)).toHaveLength(1)
    expect(drawing.match(/class="secondary"/g)).toHaveLength(1)
  })

  test('should keep primary and secondary muscles in separate fills', () => {
    const svg = drawFigure(sideFigure, 'dark', { quadriceps: 'primary', hamstrings: 'secondary' })

    expect(countFilled(svg, 'primary')).toBeGreaterThan(0)
    expect(countFilled(svg, 'secondary')).toBeGreaterThan(0)
    expect(svg).toContain(`.p{fill:${PALETTES.dark.primary}}`)
    expect(svg).toContain(`.s{fill:${PALETTES.dark.secondary}}`)
  })
})

describe('foreshortened bones', () => {
  const pose = (foreshortened?: Pose['foreshortened']): Pose => ({ label: 'pose', foreshortened, body: { head: [0, 0], neck: [0, 0], hip: [0, 0], near: {} } })

  it('accepts a bone that is shorter in the pose that marks it', () => {
    expect(isForeshortened([pose(), pose(['upper arm'])], 'near upper arm', 30, 14)).toBe(true)
    expect(isForeshortened([pose(['forearm']), pose()], 'far forearm', 20, 29)).toBe(true)
  })

  it('does not accept a bone that is longer in the pose that marks it, or another bone', () => {
    expect(isForeshortened([pose(), pose(['upper arm'])], 'near upper arm', 14, 30)).toBe(false)
    expect(isForeshortened([pose(), pose(['upper arm'])], 'near forearm', 29, 14)).toBe(false)
    expect(isForeshortened([pose(), pose()], 'near thigh', 41, 20)).toBe(false)
  })
})

describe('exercise figure file', () => {
  const everyMuscle = Object.fromEntries(MUSCLE_IDS.map((muscle, index) => [muscle, index % 2 === 0 ? 'primary' : 'secondary']))

  test.each([
    ['side', sideFigure],
    ['front', frontFigure],
  ] as const)('should give every shared shape of a %s view its own id', (_view, figure) => {
    const svg = drawFigure(figure, 'dark', everyMuscle)

    const ids = [...svg.matchAll(/ id="([^"]+)"/g)].map((match) => match[1])
    const references = [...svg.matchAll(/href="#([^"]+)"/g)].map((match) => match[1])

    expect(new Set(ids).size).toBe(ids.length)
    expect(references.every((reference) => ids.includes(reference))).toBe(true)
  })

  test('should need nothing an image file cannot have', () => {
    const svg = drawFigure(sideFigure, 'light', everyMuscle)

    // Shown with <img>: no scripts, no outside files, and no clip paths that could lose their target.
    expect(svg).not.toMatch(/<script|clip-path|url\(|var\(|xlink/)
  })

  test('should write coordinates with at most one decimal', () => {
    expect(drawFigure(sideFigure, 'dark', everyMuscle)).not.toMatch(/\d\.\d{2,}/)
  })
})

describe.each(['dark', 'light'] as Variant[])('%s exercise figure colours', (variant) => {
  const { card, body, edge, far, farEdge, still, stillEdge, farStill, farStillEdge, move, moveEdge, farMove, farMoveEdge, primary, secondary } = PALETTES[variant]

  test('should make a primary muscle stand out from the plain body', () => {
    expect(contrastRatio(primary, body)).toBeGreaterThanOrEqual(3)
  })

  test('should keep primary and secondary muscles apart by lightness, not only by hue', () => {
    expect(contrastRatio(primary, secondary)).toBeGreaterThanOrEqual(2.5)
    expect(contrastRatio(secondary, body)).toBeGreaterThanOrEqual(1.3)
  })

  test('should draw a silhouette that reads: the outline clear of the tile and of the body it surrounds', () => {
    expect(contrastRatio(edge, card)).toBeGreaterThanOrEqual(3)
    expect(contrastRatio(edge, body)).toBeGreaterThanOrEqual(2)
  })

  test('should lift the body and both muscle levels off the tile', () => {
    expect(contrastRatio(body, card)).toBeGreaterThanOrEqual(1.25)
    for (const color of [primary, secondary]) expect(contrastRatio(color, card)).toBeGreaterThanOrEqual(1.5)
  })

  test('should keep both muscle levels as clear on a part that stays put as on the plain body', () => {
    expect(contrastRatio(primary, still)).toBeGreaterThanOrEqual(3)
    expect(contrastRatio(secondary, still)).toBeGreaterThanOrEqual(1.3)
  })

  test('should draw the parts that stay put weaker than the plain body, but still clear of the tile', () => {
    expect(contrastRatio(still, card)).toBeLessThan(contrastRatio(body, card))
    expect(contrastRatio(still, card)).toBeGreaterThanOrEqual(1.15)
    expect(contrastRatio(stillEdge, card)).toBeLessThan(contrastRatio(edge, card))
    expect(contrastRatio(stillEdge, card)).toBeGreaterThanOrEqual(2.2)
    expect(contrastRatio(farStillEdge, card)).toBeLessThanOrEqual(contrastRatio(farEdge, card))
    expect(contrastRatio(farStillEdge, card)).toBeGreaterThanOrEqual(2.2)
    expect(contrastRatio(farStill, card)).toBeLessThanOrEqual(contrastRatio(far, card))
  })

  test('should give the parts that move the strongest outline, apart from the parts that stay put but in the same family', () => {
    expect(contrastRatio(moveEdge, stillEdge)).toBeGreaterThanOrEqual(2)
    expect(contrastRatio(moveEdge, stillEdge)).toBeLessThanOrEqual(2.8)
    expect(contrastRatio(moveEdge, card)).toBeGreaterThan(contrastRatio(edge, card))
    expect(contrastRatio(farMoveEdge, farStillEdge)).toBeGreaterThanOrEqual(1.3)
    expect(contrastRatio(farMoveEdge, card)).toBeGreaterThan(contrastRatio(farEdge, card))
    // The near side stays in front: a far limb that moves is never outlined as strongly as a near one.
    expect(contrastRatio(moveEdge, card)).toBeGreaterThan(contrastRatio(farMoveEdge, card))
  })

  test('should keep a worked muscle clear on a part that moves, and stronger than the outline around it', () => {
    expect(contrastRatio(primary, move)).toBeGreaterThanOrEqual(3)
    expect(contrastRatio(secondary, move)).toBeGreaterThanOrEqual(1.3)
    // On the dark tile the primary green stays the brightest thing in a figure where a large part of the person moves.
    if (variant === 'dark') expect(relativeLuminance(primary)).toBeGreaterThan(relativeLuminance(moveEdge))
  })

  test('should fill a part that moves a little stronger than the plain body, and a far one never as strong as a near one', () => {
    expect(contrastRatio(move, card)).toBeGreaterThan(contrastRatio(body, card))
    expect(contrastRatio(farMove, card)).toBeGreaterThanOrEqual(contrastRatio(far, card))
    expect(contrastRatio(farMove, card)).toBeLessThan(contrastRatio(still, card))
  })

  test('should keep the far limbs between the body and the tile, with an outline that is dimmer but still visible', () => {
    const [low, high] = [relativeLuminance(card), relativeLuminance(body)].sort((a, b) => a - b)

    expect(relativeLuminance(far)).toBeGreaterThan(low)
    expect(relativeLuminance(far)).toBeLessThan(high)
    expect(contrastRatio(farEdge, card)).toBeGreaterThanOrEqual(1.5)
    expect(contrastRatio(edge, card)).toBeGreaterThan(contrastRatio(farEdge, card))
  })
})
