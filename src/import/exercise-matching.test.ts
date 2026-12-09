import seed from '@/exercises/exercise-seed.json'
import type { Exercise } from '@/db/types'
import { matchExercise } from './exercise-matching'

const builtIns = seed as Exercise[]

function custom(name: string): Exercise {
  return { ...builtIns[0], id: `custom-${name}`, name, isCustom: true }
}

function matchedName(importedName: string, exercises: Exercise[] = builtIns): string | undefined {
  const match = matchExercise(importedName, exercises)
  return match.exerciseId ? exercises.find((exercise) => exercise.id === match.exerciseId)?.name : undefined
}

describe('matchExercise', () => {
  it.each([
    ['Bench Press (Barbell)', 'Barbell Bench Press'],
    ['Squat (Barbell)', 'Barbell Squat'],
    ['Deadlift (Barbell)', 'Barbell Deadlift'],
    ['Overhead Press (Barbell)', 'Standing Military Press'],
    ['Lat Pulldown (Cable)', 'Lat Pulldown'],
    ['Bicep Curl (Dumbbell)', 'Dumbbell Bicep Curl'],
    ['Triceps Pushdown (Cable - Straight Bar)', 'Triceps Pushdown'],
    ['Pull Up', 'Pullups'],
    ['Lateral Raise (Dumbbell)', 'Side Lateral Raise'],
    ['Seated Row (Cable)', 'Seated Cable Rows'],
    ['Leg Extension (Machine)', 'Leg Extensions'],
    ['Running (Treadmill)', 'Treadmill Jog / Run'],
  ])('should match the Strong name %s to %s', (importedName, expected) => {
    expect(matchedName(importedName)).toBe(expected)
  })

  it('should mark known names as a sure match', () => {
    expect(matchExercise('Bench Press (Barbell)', builtIns).confidence).toBe('sure')
  })

  it('should prefer the app exercise over a custom one an earlier import created with the same name', () => {
    expect(matchedName('Bench Press (Barbell)', [...builtIns, custom('Bench Press (Barbell)')])).toBe('Barbell Bench Press')
  })

  it('should fall back to an existing custom exercise with the same name', () => {
    expect(matchedName('Zercher Carry', [...builtIns, custom('Zercher Carry')])).toBe('Zercher Carry')
  })

  it('should suggest new for a name nothing resembles', () => {
    const match = matchExercise('Zercher Carry', builtIns)
    expect([match.exerciseId, match.confidence]).toEqual([undefined, 'none'])
  })

  it('should offer close candidates first when unsure', () => {
    const match = matchExercise('Incline Press (Smith Machine)', builtIns)
    expect(match.candidateIds.slice(0, 5).map((id: string) => builtIns.find((exercise) => exercise.id === id)?.name)).toContain(
      'Smith Machine Bench Press',
    )
  })
})
