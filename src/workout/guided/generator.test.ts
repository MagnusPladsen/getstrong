import type { Exercise } from '@/db/types'
import figureIds from '@/exercises/exercise-figures.json'
import seed from '@/exercises/exercise-seed.json'
import { GUIDED_TARGETS, isKnownBuiltIn, traitsOf, type GuidedEquipment, type GuidedLevel, type GuidedTarget } from './exercise-traits'
import { buildPlanItem, estimateMinutes, generatePlan, replacePlanItem, shufflePlan, swapOptions, type GuidedMinutes, type GuidedPlan, type GuidedPlanInput } from './generator'
import { PRESET_IDS, PRESET_TARGETS } from './presets'

const library = seed as Exercise[]
const byId = new Map(library.map((exercise) => [exercise.id, exercise]))
const LEVELS: GuidedLevel[] = ['beginner', 'intermediate', 'advanced']
const MINUTES: GuidedMinutes[] = [30, 45, 60]
const EQUIPMENT: GuidedEquipment[] = ['gym', 'dumbbells', 'bodyweight']
const EQUIPMENT_RANK: Record<GuidedEquipment, number> = { bodyweight: 0, dumbbells: 1, gym: 2 }
const TARGET_SETS: GuidedTarget[][] = [...PRESET_IDS.map((id) => [...PRESET_TARGETS[id]]), ['chest', 'triceps'], ['legs', 'glutes'], ['core'], ['biceps'], ['shoulders', 'core']]

function input(overrides: Partial<GuidedPlanInput> = {}): GuidedPlanInput {
  return { targets: GUIDED_TARGETS, level: 'intermediate', minutes: 45, equipment: 'gym', exercises: library, figureIds: new Set(figureIds), seed: 1, ...overrides }
}

function traitsFor(plan: GuidedPlan) {
  return plan.items.map((item) => traitsOf(byId.get(item.exerciseId)!)!)
}

/** Every combination of area set, level, time and equipment. */
function everyCombination(): GuidedPlanInput[] {
  return TARGET_SETS.flatMap((targets) => LEVELS.flatMap((level) => MINUTES.flatMap((minutes) => EQUIPMENT.map((equipment) => input({ targets, level, minutes, equipment })))))
}

function custom(overrides: Partial<Exercise>): Exercise {
  return { id: 'own-1', name: 'My exercise', group: 'chest', equipment: 'machine', primaryMuscles: ['chest'], secondaryMuscles: [], instructions: [], setType: 'weight_reps', isCustom: true, archived: false, ...overrides }
}

describe('exercise traits', () => {
  it('should know every built-in exercise, or leave it out on purpose', () => {
    expect(library.filter((exercise) => !isKnownBuiltIn(exercise.id)).map((exercise) => exercise.id)).toEqual([])
  })

  it('should never suggest cardio or distance work', () => {
    expect(library.filter((exercise) => exercise.group === 'cardio' && traitsOf(exercise)).map((exercise) => exercise.id)).toEqual([])
  })

  it('should treat a bench press as a heavy push compound that also works shoulders and triceps', () => {
    expect(traitsOf(byId.get('Barbell_Bench_Press_-_Medium_Grip')!)).toMatchObject({ target: 'chest', kind: 'compound', side: 'push', isHeavy: true, secondaryTargets: ['shoulders', 'triceps'] })
  })

  it('should describe a custom exercise from its own muscles and equipment', () => {
    expect(traitsOf(custom({ primaryMuscles: ['lats'], secondaryMuscles: ['biceps', 'middle_back'], equipment: 'Dumbbell' }))).toMatchObject({ target: 'back', kind: 'compound', level: 1, needs: 'dumbbells', side: 'pull' })
  })

  it('should leave out a custom exercise that names no muscle it could be picked for', () => {
    expect(traitsOf(custom({ group: 'arms', primaryMuscles: [] }))).toBeUndefined()
  })
})

describe('generatePlan', () => {
  it('should cover every chosen area, or say which one nothing fits', () => {
    for (const combination of everyCombination()) {
      const plan = generatePlan(combination)
      const traits = traitsFor(plan)
      const worked = new Set(traits.flatMap((entry) => [entry.target, ...entry.secondaryTargets]))
      const missing = combination.targets.filter((target) => !worked.has(target))
      expect([combination.targets, combination.level, combination.equipment, missing]).toEqual([combination.targets, combination.level, combination.equipment, plan.uncovered])
    }
  })

  it('should cover every area with a gym, at any level and time', () => {
    for (const combination of everyCombination().filter((entry) => entry.equipment === 'gym')) {
      expect(generatePlan(combination).uncovered).toEqual([])
    }
  })

  it('should give each chosen area its own exercise when there is room', () => {
    const plan = generatePlan(input({ targets: ['chest', 'back', 'legs', 'core'], minutes: 45 }))
    expect(new Set(plan.items.map((item) => item.target))).toEqual(new Set(['chest', 'back', 'legs', 'core']))
  })

  it('should never repeat an exercise or a movement pattern', () => {
    for (const combination of everyCombination()) {
      const plan = generatePlan(combination)
      const ids = plan.items.map((item) => item.exerciseId)
      const patterns = traitsFor(plan).map((entry) => entry.pattern)
      expect(new Set(ids).size).toBe(ids.length)
      expect(new Set(patterns).size).toBe(patterns.length)
    }
  })

  it('should only use equipment the person has', () => {
    for (const combination of everyCombination()) {
      const needs = traitsFor(generatePlan(combination)).map((entry) => EQUIPMENT_RANK[entry.needs])
      expect(Math.max(0, ...needs)).toBeLessThanOrEqual(EQUIPMENT_RANK[combination.equipment])
    }
  })

  it('should use nothing but bodyweight moves for a bodyweight plan', () => {
    const plan = generatePlan(input({ equipment: 'bodyweight', level: 'beginner' }))
    expect(plan.items.map((item) => byId.get(item.exerciseId)!.equipment).filter((equipment) => equipment !== 'body only' && equipment !== 'other')).toEqual([])
  })

  it('should keep technical and free barbell lifts out of a beginner plan', () => {
    const notForBeginners = ['Barbell_Deadlift', 'Barbell_Squat', 'Barbell_Bench_Press_-_Medium_Grip', 'Bent_Over_Barbell_Row', 'Pullups', 'Dips_-_Triceps_Version', 'Front_Barbell_Squat', 'Push_Press', 'Good_Morning', 'Sumo_Deadlift']
    for (const combination of everyCombination().filter((entry) => entry.level === 'beginner')) {
      for (const seedValue of [1, 2, 3]) {
        const plan = generatePlan({ ...combination, seed: seedValue })
        expect(traitsFor(plan).every((entry) => entry.level === 1)).toBe(true)
        expect(plan.items.filter((item) => notForBeginners.includes(item.exerciseId))).toEqual([])
      }
    }
  })

  it('should keep technical lifts for advanced plans only', () => {
    for (const combination of everyCombination().filter((entry) => entry.level === 'intermediate')) {
      expect(traitsFor(generatePlan(combination)).every((entry) => entry.level <= 2)).toBe(true)
    }
  })

  it('should size a full body plan by time and level', () => {
    const size = (level: GuidedLevel, minutes: GuidedMinutes) => generatePlan(input({ level, minutes })).items.length
    expect([size('beginner', 30), size('beginner', 45), size('beginner', 60)]).toEqual([4, 5, 6])
    expect(size('advanced', 60)).toBeGreaterThanOrEqual(6)
    expect(size('advanced', 60)).toBeLessThanOrEqual(7)
    expect(size('intermediate', 30)).toBeLessThanOrEqual(5)
  })

  it('should give a beginner 2 to 3 sets and an advanced lifter 3 to 4 in a full plan', () => {
    const sets = (level: GuidedLevel, minutes: GuidedMinutes) => generatePlan(input({ level, minutes })).items.map((item) => item.sets)
    expect(sets('beginner', 30).every((count) => count >= 2 && count <= 3)).toBe(true)
    expect(sets('advanced', 60).every((count) => count >= 2 && count <= 4)).toBe(true)
  })

  it('should fit the time that was asked for', () => {
    for (const combination of everyCombination()) {
      expect(generatePlan(combination).estimatedMinutes).toBeLessThanOrEqual(combination.minutes)
    }
  })

  it('should put compound lifts before isolation and core last', () => {
    const order = { compound: 0, isolation: 1, core: 2 }
    for (const combination of everyCombination()) {
      const ranks = generatePlan(combination).items.map((item) => order[item.kind])
      expect(ranks).toEqual([...ranks].sort((first, second) => first - second))
    }
  })

  it('should start a gym plan for a big area with a compound lift', () => {
    for (const targets of [['chest'], ['back'], ['legs'], ['shoulders']] as GuidedTarget[][]) {
      for (const level of LEVELS) expect(generatePlan(input({ targets, level })).items[0].kind).toBe('compound')
    }
  })

  it('should not ask for a bent-over row in a plan with a deadlift', () => {
    const bentOver = ['Bent_Over_Barbell_Row', 'Bent_Over_Two-Dumbbell_Row', 'Reverse_Grip_Bent-Over_Rows', 'T-Bar_Row_with_Handle']
    for (const combination of everyCombination()) {
      const plan = generatePlan(combination)
      const hasHinge = traitsFor(plan).some((entry) => entry.pattern === 'hinge')
      if (hasHinge) expect(plan.items.filter((item) => bentOver.includes(item.exerciseId))).toEqual([])
    }
  })

  it('should balance push and pull when both are chosen', () => {
    for (const targets of [PRESET_TARGETS.upper, PRESET_TARGETS.full]) {
      for (const level of LEVELS) {
        for (const minutes of MINUTES) {
          for (const equipment of ['gym', 'dumbbells'] as GuidedEquipment[]) {
            const sides = traitsFor(generatePlan(input({ targets, level, minutes, equipment }))).map((entry) => entry.side)
            const push = sides.filter((side) => side === 'push').length
            const pull = sides.filter((side) => side === 'pull').length
            expect(Math.abs(push - pull)).toBeLessThanOrEqual(1)
          }
        }
      }
    }
  })

  it('should use the rep ranges of the exercise type', () => {
    for (const combination of everyCombination()) {
      for (const item of generatePlan(combination).items) {
        if (item.repsLow === undefined || item.repsHigh === undefined) continue
        const [low, high] = item.kind === 'compound' ? [5, 15] : item.kind === 'isolation' ? [10, 15] : [10, 20]
        expect(item.repsLow).toBeGreaterThanOrEqual(low)
        expect(item.repsHigh).toBeLessThanOrEqual(high)
      }
    }
  })

  it('should rest longer after compound lifts than after isolation and core', () => {
    const plan = generatePlan(input({ targets: ['chest', 'triceps', 'core'], minutes: 60 }))
    const rest = (kind: string) => plan.items.filter((item) => item.kind === kind).map((item) => item.restSec)
    expect(Math.min(...rest('compound'))).toBeGreaterThan(Math.max(...rest('isolation')))
    expect(Math.max(...rest('isolation'))).toBeGreaterThanOrEqual(Math.max(...rest('core')))
  })

  it('should time a plank instead of counting reps', () => {
    const plank = buildPlanItem(byId.get('Plank')!, 'intermediate')
    expect([plank.durationSec, plank.repsLow]).toEqual([45, undefined])
  })

  it('should warm up before the first heavy lift, but not for a beginner', () => {
    const warmups = (level: GuidedLevel) => generatePlan(input({ targets: ['legs'], level, minutes: 60 })).items.map((item) => item.warmupSets)
    expect(warmups('intermediate')).toEqual([1, 0, 0, 0])
    expect(warmups('beginner').every((count) => count === 0)).toBe(true)
  })

  it('should give the same plan for the same seed', () => {
    for (const combination of everyCombination()) expect(generatePlan(combination)).toEqual(generatePlan(combination))
  })

  it('should not depend on the order of the library', () => {
    expect(generatePlan(input({ exercises: [...library].reverse() }))).toEqual(generatePlan(input()))
  })

  it('should prefer exercises the person starred or has done before', () => {
    const starred = generatePlan(input({ targets: ['biceps'], favoriteIds: new Set(['EZ-Bar_Curl']) }))
    const done = generatePlan(input({ targets: ['biceps'], doneCounts: new Map([['Standing_Biceps_Cable_Curl', 6]]) }))
    expect(starred.items[0].exerciseId).toBe('EZ-Bar_Curl')
    expect(done.items[0].exerciseId).toBe('Standing_Biceps_Cable_Curl')
  })

  it('should prefer an exercise with a how-to drawing over one without', () => {
    const twoCurls = [byId.get('Barbell_Curl')!, custom({ id: 'own-curl', group: 'arms', primaryMuscles: ['biceps'], equipment: 'barbell' })]
    const plan = generatePlan(input({ targets: ['biceps'], exercises: twoCurls, figureIds: new Set(['Barbell_Curl']) }))
    expect(plan.items[0].exerciseId).toBe('Barbell_Curl')
  })

  it('should leave archived exercises out', () => {
    const archived = library.map((exercise) => (exercise.group === 'chest' ? { ...exercise, archived: true } : exercise))
    const plan = generatePlan(input({ targets: ['chest'], exercises: archived }))
    expect(plan.items.filter((item) => byId.get(item.exerciseId)!.group === 'chest')).toEqual([])
  })

  it('should build a plan from custom exercises when they fit', () => {
    const own = [custom({ id: 'own-press', name: 'Garage press', secondaryMuscles: ['shoulders', 'triceps'] }), custom({ id: 'own-fly', name: 'Band fly' })]
    const plan = generatePlan(input({ targets: ['chest'], exercises: own, level: 'beginner' }))
    expect(plan.items.map((item) => [item.exerciseId, item.kind])).toEqual([['own-press', 'compound'], ['own-fly', 'isolation']])
    expect(plan.uncovered).toEqual([])
  })

  it('should report an area that nothing fits and still plan the rest', () => {
    const noCurls = library.filter((exercise) => !exercise.primaryMuscles.includes('biceps') && !exercise.secondaryMuscles.includes('biceps') && exercise.group !== 'back')
    const plan = generatePlan(input({ targets: ['biceps', 'core'], exercises: noCurls }))
    expect(plan.uncovered).toEqual(['biceps'])
    expect(plan.items.every((item) => item.target === 'core')).toBe(true)
    expect(plan.items.length).toBe(3)
  })

  it('should return an empty plan when nothing at all fits', () => {
    expect(generatePlan(input({ exercises: [] }))).toEqual({ items: [], uncovered: [...GUIDED_TARGETS], estimatedMinutes: 5 })
  })

  it('should give a short plan one more set per exercise instead of padding it with look-alikes', () => {
    const plan = generatePlan(input({ targets: ['biceps'], level: 'advanced', minutes: 60 }))
    expect(plan.items.map((item) => item.sets)).toEqual([4, 4, 4])
  })
})

describe('shufflePlan', () => {
  it('should give another valid plan', () => {
    for (const targets of TARGET_SETS) {
      const first = input({ targets })
      const current = generatePlan(first)
      const { plan, seed: nextSeed } = shufflePlan(first, current)
      expect(plan.items.map((item) => item.exerciseId)).not.toEqual(current.items.map((item) => item.exerciseId))
      expect(plan).toEqual(generatePlan({ ...first, seed: nextSeed }))
      expect(plan.uncovered).toEqual([])
      expect(new Set(traitsFor(plan).map((entry) => entry.pattern)).size).toBe(plan.items.length)
    }
  })

  it('should keep the plan when the library has no second one', () => {
    const one = input({ targets: ['chest'], exercises: [byId.get('Pushups')!], equipment: 'bodyweight' })
    const current = generatePlan(one)
    expect(shufflePlan(one, current)).toEqual({ plan: current, seed: 1 })
  })
})

describe('swapOptions', () => {
  const plan = generatePlan(input({ targets: ['chest', 'triceps'] }))

  it('should offer other exercises for the same area that are not in the plan', () => {
    const options = swapOptions(input({ targets: ['chest', 'triceps'] }), plan.items, 0)
    const inPlan = new Set(plan.items.map((item) => item.exerciseId))
    expect(options.length).toBeGreaterThan(3)
    expect(options.every((exercise) => traitsOf(exercise)!.target === 'chest' && !inPlan.has(exercise.id))).toBe(true)
  })

  it('should put the closest movement first', () => {
    const [first] = swapOptions(input({ targets: ['chest', 'triceps'] }), plan.items, 0)
    expect(traitsOf(first)!.pattern).toBe(traitsOf(byId.get(plan.items[0].exerciseId)!)!.pattern)
  })

  it('should never offer a movement another row already does', () => {
    const others = new Set(traitsFor(plan).slice(1).map((entry) => entry.pattern))
    expect(swapOptions(input({ targets: ['chest', 'triceps'] }), plan.items, 0).filter((exercise) => others.has(traitsOf(exercise)!.pattern))).toEqual([])
  })

  it('should respect level and equipment', () => {
    const beginner = input({ targets: ['legs'], level: 'beginner', equipment: 'dumbbells' })
    const options = swapOptions(beginner, generatePlan(beginner).items, 0)
    expect(options.every((exercise) => traitsOf(exercise)!.level === 1 && traitsOf(exercise)!.needs !== 'gym')).toBe(true)
  })
})

describe('replacePlanItem', () => {
  it('should keep the set count and the area when the new exercise is the same kind', () => {
    const current = { ...buildPlanItem(byId.get('Barbell_Bench_Press_-_Medium_Grip')!, 'advanced'), sets: 3, warmupSets: 2 }
    expect(replacePlanItem(current, byId.get('Dumbbell_Bench_Press')!, 'advanced')).toMatchObject({ exerciseId: 'Dumbbell_Bench_Press', target: 'chest', sets: 3, warmupSets: 0, repsLow: 8, repsHigh: 10 })
  })

  it('should keep the warm-up on another heavy lift', () => {
    const current = { ...buildPlanItem(byId.get('Barbell_Squat')!, 'advanced'), warmupSets: 2 }
    expect(replacePlanItem(current, byId.get('Front_Barbell_Squat')!, 'advanced').warmupSets).toBe(2)
  })
})

describe('estimateMinutes', () => {
  it('should round to five minutes and never say zero', () => {
    expect(estimateMinutes([])).toBe(5)
    expect(estimateMinutes(generatePlan(input({ level: 'beginner', minutes: 30 })).items) % 5).toBe(0)
  })
})
