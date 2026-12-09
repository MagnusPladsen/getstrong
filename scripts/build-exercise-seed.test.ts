import { describe, expect, test } from 'vitest'
import { applyInstructionFixes, findMissingNames, mapExercise, type FreeExerciseDbEntry } from './build-exercise-seed'

function buildRaw(overrides: Partial<FreeExerciseDbEntry>): FreeExerciseDbEntry {
  return {
    id: 'Sample',
    name: 'Sample',
    force: null,
    level: 'beginner',
    mechanic: null,
    equipment: 'barbell',
    primaryMuscles: ['chest'],
    secondaryMuscles: [],
    instructions: ['one'],
    category: 'strength',
    images: [],
    ...overrides,
  }
}

describe('mapExercise', () => {
  test('maps a cardio entry to distance_time in the cardio group', () => {
    const exercise = mapExercise(
      buildRaw({
        id: 'Running_Treadmill',
        name: 'Running, Treadmill',
        category: 'cardio',
        equipment: 'machine',
        primaryMuscles: ['quadriceps'],
      }),
    )
    expect(exercise.setType).toBe('distance_time')
    expect(exercise.group).toBe('cardio')
    expect(exercise.id).toBe('Running_Treadmill')
    expect(exercise.isCustom).toBe(false)
    expect(exercise.archived).toBe(false)
  })

  test('maps body-only to bodyweight_reps and planks to time', () => {
    const pullups = mapExercise(
      buildRaw({ name: 'Pullups', equipment: 'body only', primaryMuscles: ['lats'] }),
    )
    const plank = mapExercise(
      buildRaw({ name: 'Plank', equipment: 'body only', primaryMuscles: ['abdominals'] }),
    )
    expect(pullups.setType).toBe('bodyweight_reps')
    expect(pullups.group).toBe('back')
    expect(plank.setType).toBe('time')
    expect(plank.group).toBe('core')
  })

  test('maps everything else to weight_reps and null equipment to other', () => {
    expect(mapExercise(buildRaw({ equipment: 'barbell' })).setType).toBe('weight_reps')
    expect(mapExercise(buildRaw({ equipment: null })).equipment).toBe('other')
  })

  test('converts spaced muscle names and caps instructions at 5', () => {
    const exercise = mapExercise(
      buildRaw({
        primaryMuscles: ['middle back'],
        secondaryMuscles: ['lower back', 'biceps'],
        instructions: ['1', '2', '3', '4', '5', '6', '7'],
      }),
    )
    expect(exercise.primaryMuscles).toEqual(['middle_back'])
    expect(exercise.secondaryMuscles).toEqual(['lower_back', 'biceps'])
    expect(exercise.group).toBe('back')
    expect(exercise.instructions).toEqual(['1', '2', '3', '4', '5'])
  })

  test('throws on a muscle outside the supported list', () => {
    expect(() => mapExercise(buildRaw({ primaryMuscles: ['pinky'] }))).toThrow(/pinky/)
  })
})

describe('findMissingNames', () => {
  test('lists wanted names absent from the dataset', () => {
    const entries = [buildRaw({ name: 'Barbell Squat' })]
    expect(findMissingNames(entries, ['Barbell Squat', 'Nope'])).toEqual(['Nope'])
  })
})

describe('applyInstructionFixes', () => {
  const exercise = mapExercise(buildRaw({ id: 'Squat', instructions: ['one', 'two', 'three'] }))

  test('should replace only the numbered steps when given step text', () => {
    expect(applyInstructionFixes([exercise], { Squat: { '2': 'fixed' } })[0].instructions).toEqual(['one', 'fixed', 'three'])
  })

  test('should replace all steps when given a list', () => {
    expect(applyInstructionFixes([exercise], { Squat: ['new'] })[0].instructions).toEqual(['new'])
  })
})
