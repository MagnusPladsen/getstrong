import { createDb, newId, type GetStrongDb } from '@/db/db'
import type { Exercise } from '@/db/types'
import { buildProfileSnapshot, parseProfileSnapshot, type ProfileSnapshot } from './profile-snapshot'
import { friendsByLatestActivity, type Friend } from './social-api'

let db: GetStrongDb

beforeEach(() => {
  db = createDb(`snapshot-${newId()}`)
})

afterEach(() => db.delete())

const base = { group: 'legs', equipment: 'barbell', primaryMuscles: [], secondaryMuscles: [], instructions: [], setType: 'weight_reps', archived: false } satisfies Omit<Exercise, 'id' | 'name' | 'isCustom'>

describe('buildProfileSnapshot', () => {
  it('should share built-in exercise names but never custom ones or weights', async () => {
    await db.exercises.bulkAdd([
      { ...base, id: 'squat', name: 'Barbell Squat', isCustom: false },
      { ...base, id: 'mine', name: 'My secret move', isCustom: true },
    ])
    await db.sessions.add({ id: 's1', name: 'Leg Day', startedAt: 1_000, endedAt: 1_000 + 45 * 60_000, comment: 'private note' })
    await db.sessionExercises.bulkAdd([
      { id: 'se1', sessionId: 's1', exerciseId: 'squat', order: 0, note: '' },
      { id: 'se2', sessionId: 's1', exerciseId: 'mine', order: 1, note: '' },
    ])
    const snapshot = await buildProfileSnapshot(db, 2_000_000)
    expect(snapshot.recentWorkouts).toEqual([{ name: 'Leg Day', startedAt: 1_000, minutes: 45, exerciseCount: 2, exercises: ['Barbell Squat'] }])
    const text = JSON.stringify(snapshot)
    expect(text).not.toContain('My secret move')
    expect(text).not.toContain('private note')
  })

  it('should round total minutes the same way as each workout', async () => {
    await db.exercises.add({ ...base, id: 'squat', name: 'Barbell Squat', isCustom: false })
    await db.sessions.add({ id: 's1', name: 'Quick', startedAt: 0, endedAt: 50_000, comment: '' })
    await db.sessionExercises.add({ id: 'se1', sessionId: 's1', exerciseId: 'squat', order: 0, note: '' })
    await db.sets.bulkAdd([0, 1, 2].map((order) => ({ id: `set${order}`, sessionId: 's1', sessionExerciseId: 'se1', exerciseId: 'squat', order, done: true, weightKg: 60, reps: 5 })))
    const snapshot = await buildProfileSnapshot(db, 2_000_000)
    expect(snapshot.minutes).toBe(snapshot.recentWorkouts[0].minutes)
  })
})

describe('parseProfileSnapshot', () => {
  it('should drop malformed fields from someone else’s snapshot', () => {
    const parsed = parseProfileSnapshot({
      level: 4.7, rank: 42, weekStreak: -3, workouts: 'lots', latestAchievementIds: ['a', 5],
      recentWorkouts: [{ name: 'Push', startedAt: 10, minutes: 30, exerciseCount: 3, exercises: ['Bench', { evil: true }] }, { name: 'no date' }],
    })
    expect(parsed).toMatchObject({ level: 4, rank: '', weekStreak: 0, workouts: 0, latestAchievementIds: ['a'] })
    expect(parsed?.recentWorkouts).toEqual([{ name: 'Push', startedAt: 10, minutes: 30, exerciseCount: 3, exercises: ['Bench'] }])
  })

  it('should reject a snapshot without a level', () => {
    expect(parseProfileSnapshot({})).toBeUndefined()
    expect(parseProfileSnapshot(null)).toBeUndefined()
  })
})

describe('friendsByLatestActivity', () => {
  const snapshot = (startedAt?: number): ProfileSnapshot => ({
    level: 1, rank: '', weekStreak: 0, workouts: 0, minutes: 0, records: 0, achievementsEarned: 0, latestAchievementIds: [], milestones: [],
    recentWorkouts: startedAt === undefined ? [] : [{ name: 'W', startedAt, minutes: 1, exerciseCount: 1, exercises: [] }],
  })

  it('should list accepted friends with a public profile, latest workout first', () => {
    const friends: Friend[] = [
      { id: '1', username: 'old', status: 'accepted', isIncoming: false, snapshot: snapshot(1) },
      { id: '2', username: 'new', status: 'accepted', isIncoming: false, snapshot: snapshot(9) },
      { id: '3', username: 'private', status: 'accepted', isIncoming: false },
      { id: '4', username: 'pending', status: 'pending', isIncoming: true, snapshot: snapshot(20) },
    ]
    expect(friendsByLatestActivity(friends).map((friend) => friend.username)).toEqual(['new', 'old'])
  })
})
