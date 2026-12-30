import { createDb, newId } from '@/db/db'
import type { Exercise } from '@/db/types'
import { arrangeExercises, RECENT_LIMIT, type ExerciseUsage } from './exercise-ordering'
import { getExerciseSort, getFavoriteIds, setExerciseSort, toggleFavorite } from './favorites-repo'

function makeExercise(name: string): Exercise {
  return {
    id: name.toLowerCase(),
    name,
    group: 'chest',
    equipment: 'barbell',
    primaryMuscles: [],
    secondaryMuscles: [],
    instructions: [],
    setType: 'weight_reps',
    isCustom: false,
    archived: false,
  }
}

const exercises = ['Bench', 'Curl', 'Deadlift', 'Squat'].map(makeExercise)
const usage = new Map<string, ExerciseUsage>([
  ['squat', { sessionCount: 2, lastDate: 300 }],
  ['curl', { sessionCount: 5, lastDate: 100 }],
])

function sectionNames(sections: ReturnType<typeof arrangeExercises>) {
  return sections.map((section) => [section.key, section.exercises.map((exercise) => exercise.name)])
}

describe('arrangeExercises', () => {
  it('should keep search results found only by their English name after the others', () => {
    const sections = arrangeExercises(exercises, {
      favoriteIds: new Set(),
      usage,
      sort: 'name',
      isSearching: true,
      englishMatchIds: new Set(['curl', 'bench']),
    })
    expect(sectionNames(sections)).toEqual([['all', ['Squat', 'Deadlift', 'Curl', 'Bench']]])
  })

  it('should order the rest by community rank when sorting by popular', () => {
    const sections = arrangeExercises(exercises, {
      favoriteIds: new Set(),
      usage: new Map(),
      sort: 'popular',
      isSearching: false,
      popularRanks: new Map([['squat', 1], ['curl', 2]]),
    })
    expect(sectionNames(sections)).toEqual([['all', ['Squat', 'Curl', 'Bench', 'Deadlift']]])
  })

  it('should list favourites, then recent by last use, then the rest A–Z', () => {
    const sections = arrangeExercises(exercises, {
      favoriteIds: new Set(['deadlift']),
      usage,
      sort: 'name',
      isSearching: false,
    })
    expect(sectionNames(sections)).toEqual([
      ['favorites', ['Deadlift']],
      ['recent', ['Squat', 'Curl']],
      ['all', ['Bench']],
    ])
  })

  it('should skip the recent section and float used matches when searching', () => {
    const sections = arrangeExercises(exercises, { favoriteIds: new Set(), usage, sort: 'name', isSearching: true })
    expect(sectionNames(sections)).toEqual([['all', ['Curl', 'Squat', 'Bench', 'Deadlift']]])
  })

  it('should sort the rest by last use when asked', () => {
    const sections = arrangeExercises(exercises, {
      favoriteIds: new Set(),
      usage,
      sort: 'lastUsed',
      isSearching: true,
    })
    expect(sectionNames(sections)).toEqual([['all', ['Squat', 'Curl', 'Bench', 'Deadlift']]])
  })

  it('should cap the recent section', () => {
    const many = Array.from({ length: RECENT_LIMIT + 2 }, (_, index) => makeExercise(`E${index}`))
    const manyUsage = new Map(many.map((exercise, index) => [exercise.id, { sessionCount: 1, lastDate: index }]))
    const sections = arrangeExercises(many, {
      favoriteIds: new Set(),
      usage: manyUsage,
      sort: 'name',
      isSearching: false,
    })
    expect(sections[0].exercises).toHaveLength(RECENT_LIMIT)
  })

  it('should leave the list untitled when there are no favourites or recent', () => {
    const sections = arrangeExercises(exercises, { favoriteIds: new Set(), usage: new Map(), sort: 'name', isSearching: false })
    expect(sections.map((section) => section.title)).toEqual([''])
  })
})

describe('favorites-repo', () => {
  it('should add and remove a favourite', async () => {
    const db = createDb(`favorites-${newId()}`)
    await toggleFavorite(db, 'bench')
    await toggleFavorite(db, 'squat')
    await toggleFavorite(db, 'bench')
    expect([...(await getFavoriteIds(db))]).toEqual(['squat'])
    await db.delete()
  })

  it('should fall back to A–Z for an unknown stored sort', async () => {
    const db = createDb(`sort-${newId()}`)
    await setExerciseSort(db, 'mostUsed')
    expect(await getExerciseSort(db)).toBe('mostUsed')
    await db.settings.put({ key: 'exerciseSort', value: 'bogus' })
    expect(await getExerciseSort(db)).toBe('name')
    await db.delete()
  })
})
