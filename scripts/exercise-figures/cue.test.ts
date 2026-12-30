import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import seed from '../../src/exercises/exercise-seed.json'
import { MAX_CUE_CONTRAST, MIN_CUE_CONTRAST, MIN_LIMB_CONTRAST, contrast, contrastProblems, paletteProblems, tonesIn } from './contrast'
import { CUE_LEVELS, SMALL_SHARE, SPOT_SHARE, cueOf, gearToneOf, levelOf, movingEquipment, movingShare } from './cue'
import { MUSCLE_IDS, PALETTES, colorOf, drawFigure, type Figure, type MuscleId, type MuscleLevels, type Variant } from './figure'
import { CUE_EDGE_WIDTH, HALO, LIT_EDGE_WIDTH, TONE_EDGE } from './tones'
import { LIT_GAP } from './body'
import { MAX_LIT_CONTACT, MIN_GEAR_MARGIN, MIN_MOVING_AREA, MIN_MOVING_OUTLINE, MIN_TILE_MARGIN, gearBox, movingAreas, movingOutline, personBox, tightGear, tightSides } from './visibility'

const POSES_DIR = join(__dirname, 'poses')
const figures = new Map(
  readdirSync(POSES_DIR)
    .filter((file) => file.endsWith('.json'))
    .map((file) => JSON.parse(readFileSync(join(POSES_DIR, file), 'utf8')) as Figure)
    .map((figure) => [figure.id, figure]),
)

function figureOf(id: string): Figure {
  const figure = figures.get(id)
  if (!figure) throw new Error(`no pose file for ${id}`)
  return figure
}

/** The muscles the seed lists for an exercise, as the build passes them to the figure. */
function workedMuscles(id: string): MuscleLevels {
  const exercise = seed.find((entry) => entry.id === id)
  const isMuscle = (value: string): value is MuscleId => (MUSCLE_IDS as readonly string[]).includes(value)
  const levels: MuscleLevels = {}
  for (const muscle of exercise?.secondaryMuscles ?? []) if (isMuscle(muscle)) levels[muscle] = 'secondary'
  for (const muscle of exercise?.primaryMuscles ?? []) if (isMuscle(muscle)) levels[muscle] = 'primary'
  return levels
}

/** Drawing every figure onto a grid takes seconds, more when the machine is busy with other test files. */
const SLOW_TEST_MS = 30_000

/** No figure is drawn smaller than this: a body stretched out on the floor is the longest thing a tile has to hold. */
const MIN_SCALE = 0.85

const relativeLuminance = (hex: string) => contrast(hex, '#000000') * 0.05 - 0.05

describe('how strong the cue is', () => {
  test('should grow as less of the person moves', () => {
    expect(levelOf(SPOT_SHARE - 0.01)).toBe('spot')
    expect(levelOf(SPOT_SHARE)).toBe('small')
    expect(levelOf(SMALL_SHARE)).toBe('broad')
  })

  test('should give a forearm, a foot and a wrist the strongest cue', () => {
    for (const id of ['Dumbbell_Bicep_Curl', 'Standing_Calf_Raises', 'gs_Bodyweight_Calf_Raise', 'Palms-Up_Barbell_Wrist_Curl_Over_A_Bench', 'Triceps_Pushdown']) expect(cueOf(figureOf(id)).level, id).toBe('spot')
  })

  test('should give the arms of a press, a pulldown and a raise the middle cue', () => {
    for (const id of ['Barbell_Bench_Press_-_Medium_Grip', 'Wide-Grip_Lat_Pulldown', 'Side_Lateral_Raise']) expect(cueOf(figureOf(id)).level, id).toBe('small')
  })

  test('should take the level a pose asks for: a shrug keeps the quiet cue, so its small trapezius is found first', () => {
    for (const id of ['Barbell_Shrug', 'Dumbbell_Shrug']) expect(cueOf(figureOf(id)).level, id).toBe('broad')
    expect(cueOf({ ...figureOf('Barbell_Squat'), cue: 'spot' }).level).toBe('spot')
  })

  test('should give a squat and a deadlift the plain cue', () => {
    for (const id of ['Barbell_Squat', 'Barbell_Deadlift', 'Sit-Up']) expect(cueOf(figureOf(id)).level, id).toBe('broad')
  })

  test('should count a far-side limb for less than a near one, and both sides alike from the front', () => {
    const [side] = figureOf('Barbell_Curl').poses
    const [front] = figureOf('Side_Lateral_Raise').poses

    expect(movingShare(new Set(['far forearm']), side)).toBeLessThan(movingShare(new Set(['near forearm']), side))
    expect(movingShare(new Set(['far forearm']), front)).toBeCloseTo(movingShare(new Set(['near forearm']), front))
  })

  test('should draw a thicker and stronger outline at each step, and a halo only for the smallest parts', () => {
    expect(CUE_EDGE_WIDTH.broad).toBeLessThan(CUE_EDGE_WIDTH.small)
    expect(CUE_EDGE_WIDTH.small).toBeLessThan(CUE_EDGE_WIDTH.spot)
    expect(HALO.broad).toBeUndefined()
    expect(HALO.small).toBeUndefined()
    expect(HALO.spot).toBeDefined()
    for (const variant of ['dark', 'light'] as Variant[]) {
      const strength = CUE_LEVELS.map((level) => contrast(colorOf(variant, 'moveEdge', level), colorOf(variant, 'stillEdge', level)))
      expect(strength[0]).toBeLessThan(strength[1])
      expect(strength[1]).toBeLessThan(strength[2])
    }
  })

  test('should put a halo behind the forearm of a curl and none behind the legs of a squat', () => {
    const curl = drawFigure(figureOf('Dumbbell_Bicep_Curl'), 'dark', { biceps: 'primary' })

    expect(curl).toMatch(/class="hl"\/><path d="[^"]+" class="v ov"/)
    expect(curl).toMatch(/\.hl\{fill:none;stroke:#ffffff/)
    expect(curl).toContain(`.ov{stroke:${colorOf('dark', 'moveEdge', 'spot')};stroke-width:${CUE_EDGE_WIDTH.spot}`)
    expect(drawFigure(figureOf('Barbell_Squat'), 'dark')).not.toContain('class="hl"')
  })

  test('should stop short of pure white and black, so a lit muscle is still what the eye finds first', () => {
    for (const level of CUE_LEVELS) {
      expect(contrast(colorOf('dark', 'moveEdge', level), '#ffffff'), level).toBeGreaterThan(1.2)
      expect(contrast(colorOf('light', 'moveEdge', level), '#000000'), level).toBeGreaterThan(1.1)
    }
  })

  test('should draw the outline of a moving part that carries a lit muscle thicker where much of the person moves, and nowhere else', () => {
    const lunge = drawFigure(figureOf('Dumbbell_Lunges'), 'dark', { quadriceps: 'primary' })
    const curl = drawFigure(figureOf('Dumbbell_Bicep_Curl'), 'dark', { forearms: 'primary' })

    expect(cueOf(figureOf('Dumbbell_Lunges')).level).toBe('broad')
    expect(lunge).toContain(`.k{stroke-width:${LIT_EDGE_WIDTH}}`)
    expect(lunge).toMatch(/class="v ov k"/)
    expect(drawFigure(figureOf('Dumbbell_Lunges'), 'dark')).not.toContain('.k{')
    expect(curl).not.toContain('.k{')
    expect(LIT_EDGE_WIDTH).toBeGreaterThan(CUE_EDGE_WIDTH.broad)
  })

  test('should keep the primary green brighter than the outline wherever a large part of the person moves', () => {
    expect(relativeLuminance(PALETTES.dark.primary)).toBeGreaterThan(relativeLuminance(colorOf('dark', 'moveEdge', 'broad')))
  })

  test('should keep both greens clear on a part that moves at every cue level', () => {
    for (const variant of ['dark', 'light'] as Variant[]) {
      for (const level of CUE_LEVELS) {
        expect(contrast(PALETTES[variant].primary, colorOf(variant, 'move', level))).toBeGreaterThanOrEqual(3)
        expect(contrast(PALETTES[variant].secondary, colorOf(variant, 'move', level))).toBeGreaterThanOrEqual(1.3)
      }
    }
  })
})

describe('equipment that moves', () => {
  test('should pick out the dumbbell that is curled and leave the bench where it is', () => {
    const [start, end] = figureOf('Concentration_Curls').poses
    const types = (pose: typeof start, other: typeof start) => [...movingEquipment(pose, other)].map((index) => pose.equipment?.[index].type)

    expect(types(start, end)).toEqual(['dumbbell'])
    expect(types(end, start)).toEqual(['dumbbell'])
  })

  test('should leave a pull-up bar, a rack and the dashed start plate alone', () => {
    const [start, end] = figureOf('Pullups').poses
    const [down, up] = figureOf('Barbell_Bench_Press_-_Medium_Grip').poses

    expect(movingEquipment(start, end).size).toBe(0)
    expect([...movingEquipment(up, down)].map((index) => up.equipment?.[index]).every((item) => item?.type === 'plate' && !item.ghost)).toBe(true)
  })

  test('should not count a piece that only changes layer', () => {
    const [start] = figureOf('Dumbbell_Bicep_Curl').poses
    const relayered = { ...start, equipment: start.equipment?.map((item) => ({ ...item, layer: 'middle' as const })) }

    expect(movingEquipment(start, relayered).size).toBe(0)
  })

  test('should draw the equipment plain when nothing on the person is picked out', () => {
    const cue = cueOf(figureOf('Plank'))

    expect(gearToneOf(cue.poses[0], 0)).toBe('plain')
    expect(gearToneOf(undefined, 0)).toBe('plain')
  })

  test('should draw a moving barbell brighter and a bench dimmer than the plain equipment', () => {
    const press = drawFigure(figureOf('Barbell_Bench_Press_-_Medium_Grip'), 'dark')

    expect(press).toContain(`.s-iv{stroke:${PALETTES.dark.ironMove}}`)
    expect(press).toContain(`.et{fill:${PALETTES.dark.equipmentStill}}`)
    expect(press).not.toMatch(/\.e\{fill/)
    for (const variant of ['dark', 'light'] as Variant[]) {
      const { card, metal, metalMove, metalStill, iron, ironMove, ironStill, equipmentEdge, equipmentEdgeMove, equipmentEdgeStill } = PALETTES[variant]
      for (const [plain, move, still] of [[metal, metalMove, metalStill], [iron, ironMove, ironStill], [equipmentEdge, equipmentEdgeMove, equipmentEdgeStill]]) {
        expect(contrast(move, card)).toBeGreaterThan(contrast(plain, card))
        expect(contrast(still, card)).toBeLessThan(contrast(plain, card))
        // Still equipment is quiet, not gone.
        expect(contrast(still, card)).toBeGreaterThanOrEqual(1.6)
      }
    }
  })
})

describe('contrast of the limbs and of the cue', () => {
  test('should hold every rule in both sets at every cue level', () => {
    expect(paletteProblems()).toEqual([])
  })

  test('should keep the outline of every limb, far and still ones included, clear of the tile', () => {
    for (const variant of ['dark', 'light'] as Variant[]) {
      for (const level of CUE_LEVELS) {
        for (const tone of [...tonesIn(true), ...tonesIn(false)]) expect(contrast(colorOf(variant, TONE_EDGE[tone], level), PALETTES[variant].card), `${variant} ${tone}`).toBeGreaterThanOrEqual(MIN_LIMB_CONTRAST)
      }
    }
  })

  test('should ask for more contrast the less of the person moves', () => {
    expect(MIN_CUE_CONTRAST.broad).toBeLessThan(MIN_CUE_CONTRAST.small)
    expect(MIN_CUE_CONTRAST.small).toBeLessThan(MIN_CUE_CONTRAST.spot)
  })

  test('should hold the cue to one colour family: never a bright limb on a dark body', () => {
    for (const variant of ['dark', 'light'] as Variant[]) {
      for (const level of CUE_LEVELS) expect(contrast(colorOf(variant, 'moveEdge', level), colorOf(variant, 'stillEdge', level)), `${variant} ${level}`).toBeLessThanOrEqual(MAX_CUE_CONTRAST)
    }
    const { moveEdge } = PALETTES.dark
    try {
      PALETTES.dark.moveEdge = '#d0d0d6'

      expect(contrastProblems('dark', true, 'broad').some((problem) => problem.includes(`over ${MAX_CUE_CONTRAST}:1`))).toBe(true)
    } finally {
      PALETTES.dark.moveEdge = moveEdge
    }
  })

  test('should report a limb that is too faint and a cue that is too weak', () => {
    const { farStillEdge, moveEdge } = PALETTES.light
    try {
      PALETTES.light.farStillEdge = '#e0e0e4'
      PALETTES.light.moveEdge = '#9d9da7'

      const problems = contrastProblems('light', true, 'broad')

      expect(problems.some((problem) => problem.includes('"farStill" part against the tile'))).toBe(true)
      expect(problems.some((problem) => problem.includes('moving part against a still one'))).toBe(true)
    } finally {
      Object.assign(PALETTES.light, { farStillEdge, moveEdge })
    }
  })
})

describe('every figure', () => {
  test('should show enough of the parts that move in both poses', () => {
    const weak: string[] = []
    for (const figure of figures.values()) {
      const cue = cueOf(figure)
      if (cue.segments.size === 0) continue
      figure.poses.forEach((pose, index) => {
        const area = movingAreas(pose, figure.poses[1 - index], workedMuscles(figure.id), cue.poses[index]).parts
        if (area < MIN_MOVING_AREA) weak.push(`${figure.id}: ${Math.round(area)} px² in "${pose.label}"`)
      })
    }

    expect(weak).toEqual([])
  }, SLOW_TEST_MS)

  test('should show the bold outline of the parts that move in both poses, clear of the lit muscles', () => {
    const weak: string[] = []
    for (const figure of figures.values()) {
      const cue = cueOf(figure)
      if (cue.segments.size === 0) continue
      figure.poses.forEach((pose, index) => {
        const outline = movingOutline(pose, figure.poses[1 - index], workedMuscles(figure.id), cue.poses[index])
        if (outline.area < MIN_MOVING_OUTLINE) weak.push(`${figure.id}: ${Math.round(outline.area)} px² of outline in "${pose.label}"`)
        if (outline.litContact > MAX_LIT_CONTACT) weak.push(`${figure.id}: ${Math.round(outline.litContact * 100)} % of the outline against a lit muscle in "${pose.label}"`)
      })
    }

    expect(weak).toEqual([])
  }, SLOW_TEST_MS)

  test('should keep a lit muscle off the bold outline of the limb it sits on', () => {
    expect(LIT_GAP).toBeGreaterThanOrEqual(1)
    // Thighs that move with a primary muscle on them: lunges, split squats, step-ups, the thigh machines, squats and the leg press.
    for (const id of ['Dumbbell_Lunges', 'gs_Bulgarian_Split_Squat', 'Dumbbell_Step_Ups', 'Thigh_Adductor', 'Thigh_Abductor', 'Barbell_Squat', 'Leg_Press']) {
      const figure = figureOf(id)
      const cue = cueOf(figure)
      figure.poses.forEach((pose, index) => {
        const outline = movingOutline(pose, figure.poses[1 - index], workedMuscles(id), cue.poses[index])
        expect(outline.litContact, `${id}, "${pose.label}"`).toBeLessThan(0.1)
        expect(outline.area, `${id}, "${pose.label}"`).toBeGreaterThan(2 * MIN_MOVING_OUTLINE)
      })
    }
  })

  test('should draw a lit muscle to the very edge of a limb that stays put', () => {
    // In a curl the upper arm stays put: its biceps reuses the arm's own edge, as on the muscle map.
    const figure = figureOf('Barbell_Curl')
    const cue = cueOf(figure)
    const plain = movingOutline(figure.poses[0], figure.poses[1], workedMuscles(figure.id), { ...cue.poses[0], segments: new Set(['near upper arm']) })

    expect(plain.litContact).toBeGreaterThan(MAX_LIT_CONTACT / 2 - 0.15)
    expect(drawFigure(figure, 'dark', workedMuscles(figure.id))).toContain('class="p"')
  })

  test('should keep weights, bars and arrows clear of the edge of the tile', () => {
    const tight: string[] = []
    for (const figure of figures.values()) figure.poses.forEach((pose, index) => tight.push(...tightGear(pose, figure.poses[1 - index]).map((side) => `${figure.id}: ${side}`)))

    expect(tight).toEqual([])
  }, SLOW_TEST_MS)

  test('should measure a plate with its rim, and a smaller plate as smaller', () => {
    const [start, end] = figureOf('Barbell_Squat').poses
    const plate = { type: 'plate' as const, at: [100, 100] as [number, number] }
    const full = gearBox({ ...start, equipment: [plate] }, end)
    const small = gearBox({ ...start, equipment: [{ ...plate, radius: 15 }] }, end)

    expect(full?.[0]).toBeCloseTo(100 - 23 - 1.5, 0)
    expect(small?.[0]).toBeCloseTo(100 - 15 - 1.5, 0)
    expect(tightGear({ ...start, equipment: [{ ...plate, at: [20, 100] }] }, end)).toHaveLength(1)
    expect(MIN_GEAR_MARGIN).toBeGreaterThan(4.5)
  })

  test('should draw no figure smaller than it has to be', () => {
    const small: string[] = []
    for (const figure of figures.values()) {
      const [start, end] = figure.poses
      if ((start.scale ?? 1) !== (end.scale ?? 1)) small.push(`${figure.id}: the two poses differ in scale`)
      if ((start.scale ?? 1) < MIN_SCALE) small.push(`${figure.id}: scale ${start.scale}`)
    }

    expect(small).toEqual([])
  }, SLOW_TEST_MS)

  test('should put no arrow on a hold', () => {
    for (const id of ['Plank', 'Side_Bridge', 'gs_Wall_Sit', 'gs_Hollow_Hold']) {
      const figure = figureOf(id)
      expect(cueOf(figure).segments.size, id).toBe(0)
      expect(figure.poses.flatMap((pose) => pose.equipment ?? []).filter((item) => item.type === 'motion'), id).toEqual([])
    }
  })

  test('should keep the person clear of the edge of the tile', () => {
    const tight: string[] = []
    for (const figure of figures.values()) figure.poses.forEach((pose, index) => tight.push(...tightSides(pose, figure.poses[1 - index]).map((side) => `${figure.id}: ${side}`)))

    expect(tight).toEqual([])
  }, SLOW_TEST_MS)

  test('should measure the person as drawn, scale applied', () => {
    const [start, end] = figureOf('Barbell_Squat').poses
    const [left, top, right, bottom] = personBox(start, end)
    const [smallLeft, smallTop] = personBox({ ...start, scale: 0.5 }, end)

    expect(left).toBeGreaterThanOrEqual(MIN_TILE_MARGIN)
    expect(right).toBeLessThanOrEqual(200 - MIN_TILE_MARGIN)
    expect(bottom).toBeGreaterThan(top)
    expect(smallLeft).toBeGreaterThan(left)
    expect(smallTop).toBeGreaterThan(top)
  })
})
