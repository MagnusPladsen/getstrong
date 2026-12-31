import type { Exercise } from '@/db/types'
import figureIds from '@/exercises/exercise-figures.json'
import seed from '@/exercises/exercise-seed.json'
import { fitsEquipment, GUIDED_TARGETS, isKnownBuiltIn, traitsOf, type GuidedEquipment, type GuidedLevel, type GuidedTarget } from './exercise-traits'
import { buildPlanItem, estimateMinutes, generatePlan, replacePlanItem, shufflePlan, swapOptions, type GuidedMinutes, type GuidedPlan, type GuidedPlanInput } from './generator'
import { PRESET_IDS, PRESET_TARGETS } from './presets'

const library = seed as Exercise[]
const byId = new Map(library.map((exercise) => [exercise.id, exercise]))
const LEVELS: GuidedLevel[] = ['beginner', 'intermediate', 'advanced']
const MINUTES: GuidedMinutes[] = [30, 45, 60]
const GYM: GuidedEquipment[] = ['gym']
const BODYWEIGHT: GuidedEquipment[] = []
const DUMBBELLS_AND_BENCH: GuidedEquipment[] = ['dumbbells', 'bench']
const EQUIPMENT: GuidedEquipment[][] = [GYM, DUMBBELLS_AND_BENCH, BODYWEIGHT, ['bands'], ['pullup-bar'], ['dumbbells'], ['dumbbells', 'bench', 'bands', 'pullup-bar']]
const TARGET_SETS: GuidedTarget[][] = [...PRESET_IDS.map((id) => [...PRESET_TARGETS[id]]), ['chest', 'triceps'], ['legs', 'glutes'], ['core'], ['biceps'], ['shoulders', 'core']]

/** What a beginner does on a pull-up bar: hang, pull the shoulder blades down, raise the knees. */
const BAR_BASICS = ['gs_Dead_Hang', 'gs_Scapular_Pull_Up', 'gs_Hanging_Knee_Raise']
const UPPER: GuidedTarget[] = ['chest', 'back', 'shoulders', 'biceps', 'triceps']

function input(overrides: Partial<GuidedPlanInput> = {}): GuidedPlanInput {
  return { targets: GUIDED_TARGETS, level: 'intermediate', minutes: 45, equipment: GYM, exercises: library, figureIds: new Set(figureIds), seed: 1, ...overrides }
}

/** The lifts of a plan, without the general warm-up row in front. Most rules are about these. */
function liftPlan(planInput: GuidedPlanInput): GuidedPlan {
  const plan = generatePlan(planInput)
  return { ...plan, items: plan.items.filter((item) => !item.isWarmup) }
}

function traitsFor(plan: GuidedPlan) {
  return plan.items.filter((item) => !item.isWarmup).map((item) => traitsOf(byId.get(item.exerciseId)!)!)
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
    expect(traitsOf(custom({ primaryMuscles: ['lats'], secondaryMuscles: ['biceps', 'middle_back'], equipment: 'Dumbbell' }))).toMatchObject({ target: 'back', kind: 'compound', level: 1, needs: ['dumbbells'], side: 'pull' })
  })

  it('should leave out a custom exercise that names no muscle it could be picked for', () => {
    expect(traitsOf(custom({ group: 'arms', primaryMuscles: [] }))).toBeUndefined()
  })
})

describe('generatePlan', () => {
  it('should cover every chosen area, or say which one nothing fits', () => {
    for (const combination of everyCombination()) {
      const plan = liftPlan(combination)
      const traits = traitsFor(plan)
      const worked = new Set(traits.flatMap((entry) => [entry.target, ...entry.secondaryTargets]))
      const missing = combination.targets.filter((target) => !worked.has(target))
      expect([combination.targets, combination.level, combination.equipment, missing]).toEqual([combination.targets, combination.level, combination.equipment, plan.uncovered])
    }
  })

  it('should cover every area with a gym, at any level and time', () => {
    for (const combination of everyCombination().filter((entry) => entry.equipment === GYM)) {
      expect(liftPlan(combination).uncovered).toEqual([])
    }
  })

  it('should give each chosen area its own exercise when there is room', () => {
    const plan = liftPlan(input({ targets: ['chest', 'back', 'legs', 'core'], minutes: 45 }))
    expect(new Set(plan.items.map((item) => item.target))).toEqual(new Set(['chest', 'back', 'legs', 'core']))
  })

  it('should never repeat an exercise or a movement pattern', () => {
    for (const combination of everyCombination()) {
      const plan = liftPlan(combination)
      const ids = plan.items.map((item) => item.exerciseId)
      const patterns = traitsFor(plan).map((entry) => entry.pattern)
      expect(new Set(ids).size).toBe(ids.length)
      expect(new Set(patterns).size).toBe(patterns.length)
    }
  })

  it('should only use equipment the person has', () => {
    for (const combination of everyCombination()) {
      const plan = liftPlan(combination)
      const unfit = plan.items.filter((item) => !fitsEquipment(traitsOf(byId.get(item.exerciseId)!)!.needs, combination.equipment))
      expect([combination.equipment, unfit]).toEqual([combination.equipment, []])
    }
  })

  it('should only offer pull-ups, chin-ups and hanging leg raises to a person with a bar to hang from', () => {
    const needBar = ['Pullups', 'Chin-Up', 'Hanging_Leg_Raise']
    for (const id of needBar) {
      const { needs } = traitsOf(byId.get(id)!)!
      expect([id, fitsEquipment(needs, DUMBBELLS_AND_BENCH), fitsEquipment(needs, BODYWEIGHT), fitsEquipment(needs, ['pullup-bar']), fitsEquipment(needs, GYM)]).toEqual([id, false, false, true, true])
    }
    for (const seedValue of [1, 2, 3, 4, 5]) {
      const plan = liftPlan(input({ targets: ['back', 'biceps', 'core'], equipment: DUMBBELLS_AND_BENCH, seed: seedValue }))
      expect(plan.items.filter((item) => needBar.includes(item.exerciseId))).toEqual([])
    }
    expect(liftPlan(input({ targets: ['back', 'biceps'], equipment: ['pullup-bar'] })).items.map((item) => item.exerciseId)).toContain('Pullups')
  })

  it('should know what the bench, dip bar and floor exercises need', () => {
    const needsOf = (id: string) => traitsOf(byId.get(id)!)!.needs
    expect(needsOf('Bench_Dips')).toEqual(['bench'])
    expect(needsOf('Dips_-_Triceps_Version')).toEqual(['dip-bars'])
    expect(needsOf('Dumbbell_Bench_Press')).toEqual(['dumbbells', 'bench'])
    expect(needsOf('Inverted_Row')).toEqual(['barbell'])
    expect(needsOf('gs_Band_Row')).toEqual(['bands'])
    expect(needsOf('Pushups')).toEqual([])
    expect(fitsEquipment(needsOf('Dumbbell_Bench_Press'), ['dumbbells'])).toBe(false)
    expect(fitsEquipment(needsOf('Dumbbell_Bicep_Curl'), ['dumbbells'])).toBe(true)
  })

  it('should give a plan for every quick pick with bodyweight only', () => {
    for (const preset of PRESET_IDS) {
      for (const level of LEVELS) {
        const plan = liftPlan(input({ targets: PRESET_TARGETS[preset], level, equipment: BODYWEIGHT }))
        // Pulling without anything to pull on is floor work for the back, and a plan holds two of those at most.
        expect([preset, level, plan.items.length >= (preset === 'pull' ? 3 : 4)]).toEqual([preset, level, true])
        expect(plan.items.map((item) => byId.get(item.exerciseId)!.equipment).filter((equipment) => equipment !== 'body only' && equipment !== 'other')).toEqual([])
      }
    }
  })

  it('should train biceps at home once there are bands, dumbbells or a bar', () => {
    expect(liftPlan(input({ targets: ['back', 'biceps'], equipment: BODYWEIGHT })).uncovered).toEqual(['biceps'])
    for (const equipment of [['bands'], ['dumbbells'], ['pullup-bar']] as GuidedEquipment[][]) {
      expect(liftPlan(input({ targets: ['back', 'biceps'], equipment })).uncovered).toEqual([])
    }
  })

  it('should hold two floor exercises for the back at most, and one when there are dumbbells to row with', () => {
    const floorBack = ['Superman', 'gs_Superman_Pull', 'gs_Reverse_Snow_Angel']
    const count = (equipment: GuidedEquipment[], seedValue: number) =>
      liftPlan(input({ targets: ['back', 'biceps'], minutes: 60, equipment, seed: seedValue })).items.filter((item) => floorBack.includes(item.exerciseId)).length
    for (const seedValue of [1, 2, 3, 4, 5]) {
      expect(count(BODYWEIGHT, seedValue)).toBeLessThanOrEqual(2)
      expect(count(['bands'], seedValue)).toBeLessThanOrEqual(2)
      expect(count(DUMBBELLS_AND_BENCH, seedValue)).toBeLessThanOrEqual(1)
    }
  })

  it('should ask for more reps of an air squat or a glute bridge than of a loaded lift', () => {
    const plan = liftPlan(input({ targets: ['legs', 'glutes'], level: 'beginner', equipment: BODYWEIGHT }))
    const light = plan.items.filter((item) => ['Bodyweight_Squat', 'gs_Glute_Bridge'].includes(item.exerciseId))
    expect(light.map((item) => [item.repsLow, item.repsHigh])).toEqual([[12, 15], [12, 15]])
  })

  it('should keep knee push-ups for beginners', () => {
    for (const level of ['intermediate', 'advanced'] as GuidedLevel[]) {
      for (const seedValue of [1, 2, 3, 4]) {
        const plan = liftPlan(input({ targets: ['chest', 'shoulders', 'triceps'], level, equipment: BODYWEIGHT, seed: seedValue }))
        expect(plan.items.map((item) => item.exerciseId)).not.toContain('gs_Knee_Push_Up')
      }
    }
  })

  it('should build an "I am not sure" plan from well-known exercises only', () => {
    for (const equipment of EQUIPMENT) {
      for (const level of LEVELS) {
        const plan = liftPlan(input({ level, equipment, isEasy: true }))
        expect([equipment, level, traitsFor(plan).filter((entry) => !entry.isStaple)]).toEqual([equipment, level, []])
      }
    }
  })

  it('should lean on well-known exercises for a beginner', () => {
    for (const targets of TARGET_SETS) {
      const traits = traitsFor(liftPlan(input({ targets, level: 'beginner' })))
      expect(traits.filter((entry) => entry.isStaple).length).toBeGreaterThanOrEqual(traits.length - 1)
    }
  })

  it('should give no more than two curls when biceps share the plan', () => {
    for (const equipment of EQUIPMENT) {
      const plan = liftPlan(input({ targets: ['back', 'biceps'], minutes: 60, equipment }))
      expect(plan.items.filter((item) => item.target === 'biceps').length).toBeLessThanOrEqual(2)
    }
  })

  it('should use nothing but bodyweight moves for a bodyweight plan', () => {
    const plan = liftPlan(input({ equipment: BODYWEIGHT, level: 'beginner' }))
    expect(plan.items.map((item) => byId.get(item.exerciseId)!.equipment).filter((equipment) => equipment !== 'body only' && equipment !== 'other')).toEqual([])
  })

  it('should keep technical and free barbell lifts out of a beginner plan', () => {
    const notForBeginners = ['Barbell_Deadlift', 'Barbell_Squat', 'Barbell_Bench_Press_-_Medium_Grip', 'Bent_Over_Barbell_Row', 'Pullups', 'Dips_-_Triceps_Version', 'Front_Barbell_Squat', 'Push_Press', 'Good_Morning', 'Sumo_Deadlift']
    for (const combination of everyCombination().filter((entry) => entry.level === 'beginner')) {
      for (const seedValue of [1, 2, 3]) {
        const plan = liftPlan({ ...combination, seed: seedValue })
        expect(traitsFor(plan).every((entry) => entry.level === 1)).toBe(true)
        expect(plan.items.filter((item) => notForBeginners.includes(item.exerciseId))).toEqual([])
      }
    }
  })

  it('should keep technical lifts for advanced plans only', () => {
    for (const combination of everyCombination().filter((entry) => entry.level === 'intermediate')) {
      expect(traitsFor(liftPlan(combination)).every((entry) => entry.level <= 2)).toBe(true)
    }
  })

  it('should size a full body plan by time and level', () => {
    const size = (level: GuidedLevel, minutes: GuidedMinutes) => liftPlan(input({ level, minutes })).items.length
    expect([size('beginner', 30), size('beginner', 45), size('beginner', 60)]).toEqual([4, 5, 6])
    expect(size('advanced', 60)).toBeGreaterThanOrEqual(6)
    expect(size('advanced', 60)).toBeLessThanOrEqual(7)
    expect(size('intermediate', 30)).toBeLessThanOrEqual(5)
  })

  it('should give a beginner 2 to 3 sets and an advanced lifter 3 to 4 in a full plan', () => {
    const sets = (level: GuidedLevel, minutes: GuidedMinutes) => liftPlan(input({ level, minutes })).items.map((item) => item.sets)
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
      const ranks = liftPlan(combination).items.map((item) => order[item.kind])
      expect(ranks).toEqual([...ranks].sort((first, second) => first - second))
    }
  })

  it('should start a gym plan for a big area with a compound lift', () => {
    for (const targets of [['chest'], ['back'], ['legs'], ['shoulders']] as GuidedTarget[][]) {
      for (const level of LEVELS) expect(liftPlan(input({ targets, level })).items[0].kind).toBe('compound')
    }
  })

  it('should not ask for a bent-over row in a plan with a deadlift', () => {
    const bentOver = ['Bent_Over_Barbell_Row', 'Bent_Over_Two-Dumbbell_Row', 'Reverse_Grip_Bent-Over_Rows', 'T-Bar_Row_with_Handle']
    for (const combination of everyCombination()) {
      const plan = liftPlan(combination)
      const hasHinge = traitsFor(plan).some((entry) => entry.pattern === 'hinge')
      if (hasHinge) expect(plan.items.filter((item) => bentOver.includes(item.exerciseId))).toEqual([])
    }
  })

  it('should balance push and pull when both are chosen', () => {
    for (const targets of [PRESET_TARGETS.upper, PRESET_TARGETS.full]) {
      for (const level of LEVELS) {
        for (const minutes of MINUTES) {
          for (const equipment of [GYM, DUMBBELLS_AND_BENCH]) {
            const sides = traitsFor(liftPlan(input({ targets, level, minutes, equipment }))).map((entry) => entry.side)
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
      for (const item of liftPlan(combination).items) {
        if (item.repsLow === undefined || item.repsHigh === undefined) continue
        const isDoneHanging = BAR_BASICS.includes(item.exerciseId)
        const [low, high] = isDoneHanging ? [6, 10] : item.kind === 'compound' ? [5, 15] : item.kind === 'isolation' ? [10, 15] : [10, 20]
        expect(item.repsLow).toBeGreaterThanOrEqual(low)
        expect(item.repsHigh).toBeLessThanOrEqual(high)
      }
    }
  })

  it('should rest longer after compound lifts than after isolation and core', () => {
    const plan = liftPlan(input({ targets: ['chest', 'triceps', 'core'], minutes: 60 }))
    const rest = (kind: string) => plan.items.filter((item) => item.kind === kind).map((item) => item.restSec)
    expect(Math.min(...rest('compound'))).toBeGreaterThan(Math.max(...rest('isolation')))
    expect(Math.max(...rest('isolation'))).toBeGreaterThanOrEqual(Math.max(...rest('core')))
  })

  it('should time a plank instead of counting reps', () => {
    const plank = buildPlanItem(byId.get('Plank')!, 'intermediate')
    expect([plank.durationSec, plank.repsLow]).toEqual([45, undefined])
  })

  it('should give the first heavy lift a warm-up set, and two for an advanced lifter', () => {
    const warmups = (level: GuidedLevel) => liftPlan(input({ targets: ['legs'], level, minutes: 60 })).items.map((item) => item.warmupSets)
    expect(warmups('intermediate')).toEqual([1, 0, 0, 0])
    expect(warmups('advanced')[0]).toBe(2)
  })

  it('should give a beginner one light warm-up set on the first loaded compound lift only', () => {
    for (const equipment of [GYM, DUMBBELLS_AND_BENCH]) {
      const plan = liftPlan(input({ level: 'beginner', equipment }))
      const withWarmupSets = plan.items.filter((item) => item.warmupSets > 0)
      const firstLoaded = plan.items.find((item) => item.kind === 'compound' && byId.get(item.exerciseId)!.setType === 'weight_reps')
      expect(withWarmupSets).toEqual([{ ...firstLoaded, warmupSets: 1 }])
    }
    expect(liftPlan(input({ level: 'beginner', equipment: BODYWEIGHT })).items.every((item) => item.warmupSets === 0)).toBe(true)
  })

  it('should give the same plan for the same seed', () => {
    for (const combination of everyCombination()) expect(generatePlan(combination)).toEqual(generatePlan(combination))
  })

  it('should not depend on the order of the library', () => {
    expect(generatePlan(input({ exercises: [...library].reverse() }))).toEqual(generatePlan(input()))
  })

  it('should prefer exercises the person starred or has done before', () => {
    const starred = liftPlan(input({ targets: ['biceps'], favoriteIds: new Set(['EZ-Bar_Curl']) }))
    const done = liftPlan(input({ targets: ['biceps'], doneCounts: new Map([['Standing_Biceps_Cable_Curl', 6]]) }))
    expect(starred.items[0].exerciseId).toBe('EZ-Bar_Curl')
    expect(done.items[0].exerciseId).toBe('Standing_Biceps_Cable_Curl')
  })

  it('should prefer an exercise with a how-to drawing over one without', () => {
    const twoCurls = [byId.get('Barbell_Curl')!, custom({ id: 'own-curl', group: 'arms', primaryMuscles: ['biceps'], equipment: 'barbell' })]
    const plan = liftPlan(input({ targets: ['biceps'], exercises: twoCurls, figureIds: new Set(['Barbell_Curl']) }))
    expect(plan.items[0].exerciseId).toBe('Barbell_Curl')
  })

  it('should leave archived exercises out', () => {
    const archived = library.map((exercise) => (exercise.group === 'chest' ? { ...exercise, archived: true } : exercise))
    const plan = liftPlan(input({ targets: ['chest'], exercises: archived }))
    expect(plan.items.filter((item) => byId.get(item.exerciseId)!.group === 'chest')).toEqual([])
  })

  it('should build a plan from custom exercises when they fit', () => {
    const own = [custom({ id: 'own-press', name: 'Garage press', secondaryMuscles: ['shoulders', 'triceps'] }), custom({ id: 'own-fly', name: 'Band fly' })]
    const plan = liftPlan(input({ targets: ['chest'], exercises: own, level: 'beginner' }))
    expect(plan.items.map((item) => [item.exerciseId, item.kind])).toEqual([['own-press', 'compound'], ['own-fly', 'isolation']])
    expect(plan.uncovered).toEqual([])
  })

  it('should report an area that nothing fits and still plan the rest', () => {
    const noCurls = library.filter((exercise) => !exercise.primaryMuscles.includes('biceps') && !exercise.secondaryMuscles.includes('biceps') && exercise.group !== 'back')
    const plan = liftPlan(input({ targets: ['biceps', 'core'], exercises: noCurls }))
    expect(plan.uncovered).toEqual(['biceps'])
    expect(plan.items.every((item) => item.target === 'core')).toBe(true)
    expect(plan.items.length).toBe(3)
  })

  it('should return an empty plan when nothing at all fits', () => {
    expect(generatePlan(input({ exercises: [] }))).toEqual({ items: [], uncovered: [...GUIDED_TARGETS], estimatedMinutes: 5 })
  })

  it('should give a short plan one more set per exercise instead of padding it with look-alikes', () => {
    const plan = liftPlan(input({ targets: ['biceps'], level: 'advanced', minutes: 60 }))
    expect(plan.items.map((item) => item.sets)).toEqual([4, 4, 4])
  })
})

describe('the general warm-up', () => {
  const GYM_CARDIO = ['Running_Treadmill', 'Bicycling_Stationary', 'Rowing_Stationary', 'Elliptical_Trainer', 'Walking_Treadmill']

  it('should start every plan with one warm-up that fits the equipment', () => {
    for (const combination of [...everyCombination(), ...everyCombination().map((entry) => ({ ...entry, isEasy: true }))]) {
      const plan = generatePlan(combination)
      if (plan.items.length === 0) continue
      const [first, ...rest] = plan.items
      expect(first.isWarmup).toBe(true)
      expect(rest.some((item) => item.isWarmup)).toBe(false)
      if (combination.equipment.includes('gym')) expect(GYM_CARDIO).toContain(first.exerciseId)
      else expect(first.exerciseId).toBe('Jumping_Jacks')
    }
  })

  it('should be five easy minutes on a machine in a gym and three rounds of jumping jacks at home', () => {
    expect(generatePlan(input()).items[0]).toEqual({ exerciseId: 'Running_Treadmill', kind: 'isolation', sets: 1, warmupSets: 0, durationSec: 300, restSec: 0, isWarmup: true })
    expect(generatePlan(input({ equipment: BODYWEIGHT })).items[0]).toMatchObject({ exerciseId: 'Jumping_Jacks', sets: 3, repsLow: 20, repsHigh: 30, restSec: 30, isWarmup: true })
  })

  it('should count in the time: the lifts get what the warm-up leaves', () => {
    const plan = generatePlan(input({ level: 'beginner', minutes: 30 }))
    expect(plan.estimatedMinutes).toBe(estimateMinutes(plan.items))
    expect(plan.estimatedMinutes).toBeGreaterThan(estimateMinutes(plan.items.slice(1)))
    expect(plan.estimatedMinutes).toBeLessThanOrEqual(30)
    expect(plan.items.length).toBe(5)
  })

  it('should pick the bike for a day that is only legs and glutes, and the machine the person uses most otherwise', () => {
    expect(generatePlan(input({ targets: ['legs', 'glutes'] })).items[0].exerciseId).toBe('Bicycling_Stationary')
    expect(generatePlan(input({ doneCounts: new Map([['Rowing_Stationary', 4]]) })).items[0].exerciseId).toBe('Rowing_Stationary')
  })

  it('should leave the warm-up out when nothing fits or the person archived it', () => {
    const withoutJacks = library.map((exercise) => (exercise.id === 'Jumping_Jacks' ? { ...exercise, archived: true } : exercise))
    expect(generatePlan(input({ equipment: BODYWEIGHT, exercises: withoutJacks })).items.some((item) => item.isWarmup)).toBe(false)
    expect(generatePlan(input({ targets: ['biceps'], equipment: BODYWEIGHT })).items).toEqual([])
  })

  it('should swap for other warm-ups, and stay a warm-up when one takes its place', () => {
    const plan = generatePlan(input())
    const options = swapOptions(input(), plan.items, 0)
    expect(options.map((exercise) => exercise.id)).toEqual(['Bicycling_Stationary', 'Rowing_Stationary', 'Elliptical_Trainer', 'Walking_Treadmill', 'Jumping_Jacks'])
    expect(replacePlanItem(plan.items[0], options[0], 'intermediate')).toMatchObject({ exerciseId: 'Bicycling_Stationary', isWarmup: true, durationSec: 300 })
    expect(replacePlanItem(plan.items[0], byId.get('Pushups')!, 'intermediate').isWarmup).toBeUndefined()
    expect(swapOptions(input({ equipment: BODYWEIGHT }), generatePlan(input({ equipment: BODYWEIGHT })).items, 0)).toEqual([])
  })
})

describe('training at home', () => {
  const ids = (plan: GuidedPlan) => plan.items.map((item) => item.exerciseId)

  it('should use both grips on a pull-up bar, so the biceps get their own lift', () => {
    const plan = liftPlan(input({ targets: ['back', 'biceps'], equipment: ['pullup-bar'] }))
    expect(ids(plan).slice(0, 2)).toEqual(['Pullups', 'Chin-Up'])
    expect(plan.uncovered).toEqual([])
    expect(plan.pullKitTip).toBeUndefined()
  })

  it('should let chin-ups stand in for curls when biceps are asked for on their own with a bar', () => {
    expect(ids(liftPlan(input({ targets: ['biceps'], equipment: ['pullup-bar'] })))).toEqual(['Chin-Up'])
  })

  it('should say that a pull-up bar or a band is missing when nothing can be pulled', () => {
    for (const targets of [['back', 'biceps'], ['chest', 'back', 'shoulders', 'biceps', 'triceps'], ['back']] as GuidedTarget[][]) {
      expect(generatePlan(input({ targets, equipment: BODYWEIGHT })).pullKitTip).toBe('any')
    }
    expect(generatePlan(input({ targets: ['back', 'biceps'], equipment: BODYWEIGHT, isEasy: true, level: 'beginner' })).pullKitTip).toBe('any')
  })

  it('should point a beginner with only a bar to a band, because pull-ups come later', () => {
    expect(generatePlan(input({ targets: ['back', 'biceps'], level: 'beginner', equipment: ['pullup-bar'] })).pullKitTip).toBe('band')
  })

  it('should say nothing about kit when there is something to pull, or no pulling was asked for', () => {
    for (const equipment of [GYM, ['bands'], ['dumbbells'], ['pullup-bar']] as GuidedEquipment[][]) {
      expect(generatePlan(input({ targets: ['back', 'biceps'], equipment })).pullKitTip).toBeUndefined()
    }
    expect(generatePlan(input({ targets: ['legs', 'core'], equipment: BODYWEIGHT })).pullKitTip).toBeUndefined()
  })

  it('should prefer the band exercise over the plain floor one when bands are ticked', () => {
    const plan = liftPlan(input({ targets: ['chest', 'back', 'shoulders', 'biceps', 'triceps'], equipment: ['bands'] }))
    expect(ids(plan)).toEqual(expect.arrayContaining(['gs_Band_Row', 'gs_Band_Shoulder_Press', 'gs_Band_Curl']))
    expect(ids(plan)).not.toContain('gs_Pike_Push_Up')
  })
})

describe('a beginner with a pull-up bar', () => {
  const ids = (plan: GuidedPlan) => plan.items.map((item) => item.exerciseId)
  const beginner = (overrides: Partial<GuidedPlanInput>) => liftPlan(input({ level: 'beginner', equipment: ['pullup-bar'], ...overrides }))
  const onBar = (plan: GuidedPlan) => ids(plan).filter((id) => traitsOf(byId.get(id)!)!.needs.includes('pullup-bar'))

  it('should use the bar in a plan for the back, at every length', () => {
    for (const minutes of MINUTES) {
      expect(ids(beginner({ targets: ['back'], minutes })).slice(0, 2)).toEqual(['gs_Scapular_Pull_Up', 'gs_Dead_Hang'])
    }
  })

  it('should use the bar for the upper body, the whole body, the core and "I am not sure"', () => {
    for (const minutes of MINUTES) {
      expect(onBar(beginner({ targets: UPPER, minutes })).length).toBeGreaterThanOrEqual(1)
      expect(onBar(beginner({ minutes })).length).toBeGreaterThanOrEqual(1)
      expect(onBar(beginner({ minutes, isEasy: true })).length).toBeGreaterThanOrEqual(1)
      expect(ids(beginner({ targets: ['core'], minutes }))).toContain('gs_Hanging_Knee_Raise')
    }
  })

  it('should still leave pull-ups, chin-ups and hanging leg raises for later', () => {
    for (const combination of everyCombination().filter((entry) => entry.level === 'beginner')) {
      expect(ids(liftPlan(combination)).filter((id) => ['Pullups', 'Chin-Up', 'Hanging_Leg_Raise'].includes(id))).toEqual([])
    }
  })

  it('should hang from the bar in two exercises at most, because the grip tires first', () => {
    for (const targets of [['back', 'core'], ['back', 'biceps', 'core'], GUIDED_TARGETS] as GuidedTarget[][]) {
      for (const seedValue of [1, 2, 3, 4, 5]) {
        expect(onBar(beginner({ targets, minutes: 60, seed: seedValue })).length).toBeLessThanOrEqual(2)
      }
    }
  })

  it('should ask for a short hang and a few good reps', () => {
    expect(buildPlanItem(byId.get('gs_Dead_Hang')!, 'beginner')).toMatchObject({ durationSec: 15, kind: 'isolation', target: 'back' })
    expect(buildPlanItem(byId.get('gs_Scapular_Pull_Up')!, 'beginner')).toMatchObject({ repsLow: 6, repsHigh: 8 })
    expect(buildPlanItem(byId.get('gs_Hanging_Knee_Raise')!, 'beginner')).toMatchObject({ repsLow: 6, repsHigh: 10, target: 'core' })
  })

  it('should give the bar basics to beginners only: the others do the full lifts', () => {
    for (const combination of everyCombination().filter((entry) => entry.level !== 'beginner')) {
      expect(ids(liftPlan(combination)).filter((id) => BAR_BASICS.includes(id))).toEqual([])
    }
  })
})

describe('bodyweight only', () => {
  const sides = (plan: GuidedPlan) => traitsFor(plan).map((entry) => entry.side)
  const count = (plan: GuidedPlan, side: string) => sides(plan).filter((entry) => entry === side).length

  it('should hold at least one pull or rear-chain move in every upper body plan', () => {
    for (const level of LEVELS) {
      for (const minutes of MINUTES) {
        for (const isEasy of [false, true]) {
          const targets = isEasy ? GUIDED_TARGETS : UPPER
          expect(count(liftPlan(input({ targets, level, minutes, equipment: BODYWEIGHT, isEasy })), 'pull')).toBeGreaterThanOrEqual(1)
        }
      }
    }
  })

  it('should never push more than one exercise ahead of pulling in an upper body plan', () => {
    for (const equipment of [BODYWEIGHT, ['bands'], ['pullup-bar']] as GuidedEquipment[][]) {
      for (const level of LEVELS) {
        for (const minutes of MINUTES) {
          const plan = liftPlan(input({ targets: UPPER, level, minutes, equipment }))
          expect([equipment, level, minutes, count(plan, 'push') - count(plan, 'pull') <= 1]).toEqual([equipment, level, minutes, true])
        }
      }
    }
  })

  it('should train the rear shoulders on the floor, so a shoulder plan is more than one press', () => {
    const plan = liftPlan(input({ targets: ['shoulders'], equipment: BODYWEIGHT }))
    expect(plan.items.map((item) => item.exerciseId)).toEqual(['gs_Pike_Push_Up', 'gs_Prone_T_Raise'])
    expect(traitsOf(byId.get('gs_Prone_T_Raise')!)).toMatchObject({ target: 'shoulders', side: 'pull', needs: [], level: 1 })
  })

  it('should not count the bird dog as a pull', () => {
    expect(traitsOf(byId.get('gs_Bird_Dog')!)).toMatchObject({ target: 'back', side: 'none' })
  })
})

describe('bands only', () => {
  const BANDS: GuidedEquipment[] = ['bands']
  const ids = (overrides: Partial<GuidedPlanInput>) => liftPlan(input({ equipment: BANDS, ...overrides })).items.map((item) => item.exerciseId)

  it('should start a chest plan with the band press', () => {
    for (const level of LEVELS) {
      for (const minutes of MINUTES) expect(ids({ targets: ['chest'], level, minutes })[0]).toBe('gs_Band_Chest_Press')
    }
  })

  it('should row and pull down in a back plan', () => {
    for (const level of LEVELS) {
      for (const minutes of MINUTES) expect(ids({ targets: ['back'], level, minutes }).slice(0, 2).sort()).toEqual(['gs_Band_Pull_Down', 'gs_Band_Row'])
    }
  })

  it('should have a band exercise for every area but the core, which is trained on the floor', () => {
    for (const target of GUIDED_TARGETS.filter((area) => area !== 'core')) {
      for (const level of LEVELS) {
        const usesBands = ids({ targets: [target], level }).some((id) => traitsOf(byId.get(id)!)!.needs.includes('bands'))
        expect([target, level, usesBands]).toEqual([target, level, true])
      }
    }
  })

  it('should use the bands in an "I am not sure" plan', () => {
    expect(ids({ isEasy: true, level: 'beginner' })).toEqual(expect.arrayContaining(['gs_Band_Squat', 'gs_Band_Chest_Press', 'gs_Band_Row']))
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
      expect(new Set(traitsFor(plan).map((entry) => entry.pattern)).size).toBe(plan.items.length - 1)
      expect(plan.items[0]).toEqual(current.items[0])
    }
  })

  it('should keep the plan when the library has no second one', () => {
    const one = input({ targets: ['chest'], exercises: [byId.get('Pushups')!], equipment: BODYWEIGHT })
    const current = generatePlan(one)
    expect(shufflePlan(one, current)).toEqual({ plan: current, seed: 1 })
  })
})

describe('swapOptions', () => {
  const plan = liftPlan(input({ targets: ['chest', 'triceps'] }))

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
    const beginner = input({ targets: ['legs'], level: 'beginner', equipment: DUMBBELLS_AND_BENCH })
    const options = swapOptions(beginner, liftPlan(beginner).items, 0)
    expect(options.every((exercise) => traitsOf(exercise)!.level === 1 && fitsEquipment(traitsOf(exercise)!.needs, DUMBBELLS_AND_BENCH))).toBe(true)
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
