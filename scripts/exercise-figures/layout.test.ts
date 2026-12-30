import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import seed from '../../src/exercises/exercise-seed.json'
import figureData from '../../src/exercises/exercise-figures-data.json'
import { BUILT_ACCENT, FIGURE_GREYS, muscleColors } from '../../src/exercises/figure-colors'
import { MUSCLE_IDS, PALETTES, WIDE_TILE, drawFigure, type Figure, type MuscleId, type MuscleLevels, type Variant } from './figure'
import { MAX_WIDE_SCALE, MIN_ASKED_WIDE_SCALE, MIN_WIDE_SCALE, drawnPersonBox, thumbOf, wideFitOf } from './layout'
import { MIN_TILE_MARGIN, MIN_WEIGHT_PAIR_GAP, weightPairGap } from './visibility'

const POSES_DIR = join(import.meta.dirname, 'poses')
const figures = readdirSync(POSES_DIR)
  .filter((file) => file.endsWith('.json'))
  .map((file) => JSON.parse(readFileSync(join(POSES_DIR, file), 'utf8')) as Figure)
const figureOf = (id: string) => figures.find((figure) => figure.id === id)!
const wideIds = figures.filter((figure) => wideFitOf(figure)).map((figure) => figure.id)

function workedMuscles(id: string): MuscleLevels {
  const exercise = seed.find((entry) => entry.id === id)
  const isMuscle = (value: string): value is MuscleId => (MUSCLE_IDS as readonly string[]).includes(value)
  const levels: MuscleLevels = {}
  for (const muscle of exercise?.secondaryMuscles ?? []) if (isMuscle(muscle)) levels[muscle] = 'secondary'
  for (const muscle of exercise?.primaryMuscles ?? []) if (isMuscle(muscle)) levels[muscle] = 'primary'
  return levels
}

/** Every figure is drawn onto a grid to find its lit muscles: once for all tests, and with room on a busy machine. */
const SLOW_TEST_MS = 30_000
const thumbs = new Map<string, [number, number, number]>()
const thumbFor = (figure: Figure) => thumbs.get(figure.id) ?? thumbs.set(figure.id, thumbOf(figure, wideFitOf(figure), workedMuscles(figure.id))).get(figure.id)!

describe('wide figures', () => {
  test('should lay a person out wide who lies or is stretched out on the floor', () => {
    for (const id of ['Superman', 'Pushups', 'Plank', 'Crunches', 'gs_Hollow_Hold', 'gs_Glute_Bridge', 'Mountain_Climbers', 'Side_Bridge']) expect(wideIds, id).toContain(id)
  })

  test('should keep a standing, a seated and a hanging person in a pair of square tiles', () => {
    for (const id of ['Barbell_Squat', 'Dumbbell_Bicep_Curl', 'gs_Band_Row', 'Seated_Cable_Rows', 'Pullups', 'Reverse_Crunch', 'Barbell_Bench_Press_-_Medium_Grip']) expect(wideIds, id).not.toContain(id)
  })

  test('should take the layout a pose file asks for over the rule', () => {
    expect(wideFitOf({ ...figureOf('Superman'), layout: 'pair' })).toBeUndefined()
    expect(wideFitOf({ ...figureOf('Reverse_Crunch'), layout: 'wide' })).toBeDefined()
  })

  test('should draw the person at four fifths of full size or more (over half when the pose file asks for wide), and never as a close-up', () => {
    for (const id of wideIds) {
      const fit = wideFitOf(figureOf(id))!
      expect(fit.scale, id).toBeGreaterThanOrEqual(figureOf(id).layout === 'wide' ? MIN_ASKED_WIDE_SCALE : MIN_WIDE_SCALE)
      expect(fit.scale, id).toBeLessThanOrEqual(MAX_WIDE_SCALE)
    }
  })

  test('should keep the person inside the wide tile in both poses', () => {
    for (const id of wideIds) {
      const figure = figureOf(id)
      const fit = wideFitOf(figure)!
      const margin = MIN_TILE_MARGIN * fit.scale - 0.5
      figure.poses.forEach((pose, index) => {
        const [left, top, right, bottom] = drawnPersonBox(pose, figure.poses[1 - index], fit)
        expect(left, `${id} left`).toBeGreaterThanOrEqual(margin)
        expect(top, `${id} top`).toBeGreaterThanOrEqual(margin)
        expect(right, `${id} right`).toBeLessThanOrEqual(WIDE_TILE.width - margin)
        expect(bottom, `${id} bottom`).toBeLessThanOrEqual(WIDE_TILE.height - 3)
      })
    }
  })

  test('should write a wide figure as two 2:1 tiles, the start above the end, and a pair as two squares side by side', () => {
    const wide = drawFigure(figureOf('Superman'), 'dark', {}, wideFitOf(figureOf('Superman')))
    const pair = drawFigure(figureOf('Barbell_Squat'), 'dark')

    expect(wide).toContain('viewBox="0 0 200 200"')
    expect(wide).toContain(`<g transform="translate(0 ${WIDE_TILE.height})">`)
    expect(pair).toContain('viewBox="0 0 400 200"')
    expect(pair).toContain('<g transform="translate(200 0)">')
  })

  test('should tell the app which figures are wide, the same as the files are drawn', () => {
    const marked = Object.entries(figureData).filter(([, entry]) => 'wide' in entry && entry.wide).map(([id]) => id)

    expect(marked.sort()).toEqual([...wideIds].sort())
  })
})

describe('the thumbnail of a figure', () => {
  test('should be a square inside the end tile for every figure', () => {
    for (const figure of figures) {
      const fit = wideFitOf(figure)
      const [x, y, size] = thumbFor(figure)
      const [left, top, right, bottom] = fit ? [0, WIDE_TILE.height, WIDE_TILE.width, 2 * WIDE_TILE.height] : [200, 0, 400, 200]
      expect(x, figure.id).toBeGreaterThan(left)
      expect(y, figure.id).toBeGreaterThan(top)
      expect(x + size, figure.id).toBeLessThan(right)
      expect(y + size, figure.id).toBeLessThan(bottom)
    }
  }, SLOW_TEST_MS)

  test('should show a small person whole and crop a tall one around the worked muscles', () => {
    const squat = figureOf('Barbell_Squat')
    const calf = figureOf('gs_Bodyweight_Calf_Raise')
    const [, quadsTop, quadsSize] = thumbOf(squat, undefined, { quadriceps: 'primary' })
    const [, calvesTop, calvesSize] = thumbOf(calf, undefined, { calves: 'primary' })
    const [, shouldersTop] = thumbOf(calf, undefined, { shoulders: 'primary' })

    expect(quadsSize).toBeLessThan(200)
    expect(calvesTop + calvesSize).toBeGreaterThan(180)
    expect(shouldersTop).toBeLessThan(calvesTop)
    expect(quadsTop).toBeGreaterThan(0)
  })

  test('should match what the build wrote for the app', () => {
    for (const figure of figures) {
      const written = figureData[figure.id as keyof typeof figureData].thumb
      thumbFor(figure).forEach((value, index) => expect(written[index], figure.id).toBeCloseTo(value, 0))
    }
  }, SLOW_TEST_MS)
})

describe('the colours the app repaints', () => {
  test('should build each set in the muscle colours the app works out for its default accent', () => {
    for (const variant of ['dark', 'light'] as Variant[]) {
      const { primary, secondary } = muscleColors(BUILT_ACCENT[variant], variant)
      expect(PALETTES[variant].primary).toBe(primary)
      expect(PALETTES[variant].secondary).toBe(secondary)
      expect(PALETTES[variant].accent).toBe(primary)
    }
  })

  test('should measure those colours against the greys the files are drawn in', () => {
    for (const variant of ['dark', 'light'] as Variant[]) {
      expect(FIGURE_GREYS[variant].tile).toBe(PALETTES[variant].card)
      expect(FIGURE_GREYS[variant].move).toBe(PALETTES[variant].move)
    }
  })

  test('should colour muscles and arrows through the class names the app overrules, never with a colour written on a shape', () => {
    for (const id of ['Dumbbell_Bicep_Curl', 'Barbell_Squat', 'Superman']) {
      const svg = drawFigure(figureOf(id), 'dark', workedMuscles(id), wideFitOf(figureOf(id)))
      const [style, body] = [svg.slice(0, svg.indexOf('</style>')), svg.slice(svg.indexOf('</style>'))]
      expect(style, id).toContain(`.p{fill:${PALETTES.dark.primary}}`)
      if (body.includes('class="s-x"')) expect(style, id).toContain(`.s-x{stroke:${PALETTES.dark.primary}}`)
      expect(body, id).not.toContain(PALETTES.dark.primary)
      expect(body, id).not.toContain(PALETTES.dark.secondary)
      expect(body, id).not.toMatch(/(fill|stroke)="#/)
    }
  })
})

describe('a weight in each hand, seen from the side', () => {
  test('should show both weights in both poses of every figure', () => {
    for (const figure of figures) {
      for (const pose of figure.poses) {
        const gap = weightPairGap(pose)
        if (gap !== undefined) expect(gap, `${figure.id}: ${pose.label}`).toBeGreaterThanOrEqual(MIN_WEIGHT_PAIR_GAP)
      }
    }
  }, SLOW_TEST_MS)

  test('should measure nothing for a front view or a single weight', () => {
    expect(weightPairGap(figureOf('Side_Lateral_Raise').poses[0])).toBeUndefined()
    expect(weightPairGap(figureOf('One-Arm_Dumbbell_Row').poses[0])).toBeUndefined()
    expect(weightPairGap(figureOf('Dumbbell_Bicep_Curl').poses[0])).toBeGreaterThan(MIN_WEIGHT_PAIR_GAP)
  })
})
