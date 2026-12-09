import type { Exercise, SetEntry } from '@/db/types'
import { computeXpProfile, type WorkoutInput, type XpInput } from './xp-engine'
import { levelCost, levelProgress } from './levels'

function exercise(id: string, overrides: Partial<Exercise> = {}): Exercise {
  return {
    id, name: id, group: 'chest', equipment: 'barbell', primaryMuscles: ['chest'], secondaryMuscles: [], instructions: [],
    setType: 'weight_reps', isCustom: false, archived: false, ...overrides,
  }
}

let setCounter = 0
function sets(count: number, weightKg: number, reps = 5, overrides: Partial<SetEntry> = {}): SetEntry[] {
  return Array.from({ length: count }, (_, order) => {
    setCounter += 1
    return { id: `set-${setCounter}`, sessionId: '', sessionExerciseId: '', exerciseId: '', order, done: true, weightKg, reps, ...overrides }
  })
}

function workout(id: string, day: Date, entries: WorkoutInput['entries'], name = 'Push Day'): WorkoutInput {
  return { session: { id, name, startedAt: day.getTime(), endedAt: day.getTime() + 45 * 60_000, comment: '' }, entries }
}

function input(workouts: WorkoutInput[], weeklyGoal = 3, now = new Date(2026, 11, 20, 12)): XpInput {
  return { workouts, sources: { templates: [], exercises: [], journal: [] }, weeklyGoal, now: now.getTime() }
}

const bench = exercise('bench')
const fly = exercise('fly')

describe('levels', () => {
  it('should cost a little more each level and follow round10(150 + 40L + L²)', () => {
    expect(levelCost(1)).toBe(190)
    expect(levelCost(10)).toBe(650)
    expect(levelCost(99)).toBe(13910)
  })

  it('should place XP inside the right level', () => {
    expect(levelProgress(0)).toMatchObject({ level: 1, xpIntoLevel: 0, xpToNext: 190 })
    expect(levelProgress(200)).toMatchObject({ level: 2, xpIntoLevel: 10 })
    expect(levelProgress(10_000_000)).toMatchObject({ level: 100, xpToNext: 0, fraction: 1 })
  })

  it('should need about 541,250 XP for level 100', () => {
    const total = Array.from({ length: 99 }, (_, index) => levelCost(index + 1)).reduce((sum, cost) => sum + cost, 0)
    expect(total).toBe(541250)
  })
})

describe('computeXpProfile', () => {
  it('should give finish, set and new-exercise XP for a first workout', () => {
    const profile = computeXpProfile(input([workout('w1', new Date(2026, 11, 1, 18), [{ exercise: bench, sets: sets(3, 60) }])]))
    const lines = profile.workouts[0].lines
    expect(lines.find((line) => line.kind === 'finish')?.xp).toBe(50)
    expect(lines.find((line) => line.kind === 'sets')?.xp).toBe(15)
    expect(lines.find((line) => line.kind === 'exercises')).toMatchObject({ xp: 25, label: '1 exercise · 1 new' })
    expect(profile.workouts[0].achievementIds).toContain('workouts-1')
  })

  it('should not count a workout with fewer than 3 completed sets', () => {
    const profile = computeXpProfile(input([workout('w1', new Date(2026, 11, 1), [{ exercise: bench, sets: sets(2, 60) }])]))
    expect(profile.workouts[0]).toMatchObject({ isCounted: false, xp: 0 })
    expect(profile.totalXp).toBe(0)
  })

  it('should give warm-ups 2 XP and cap sets at 40', () => {
    const many = [...sets(2, 40, 10, { kind: 'warmup' }), ...sets(45, 60)]
    const profile = computeXpProfile(input([workout('w1', new Date(2026, 11, 1), [{ exercise: bench, sets: many }])]))
    const setLines = profile.workouts[0].lines.filter((line) => line.kind === 'sets')
    expect(setLines.reduce((sum, line) => sum + line.xp, 0)).toBe(38 * 5 + 2 * 2)
  })

  it('should count a record and beating the last time, but not on the first ever session', () => {
    const profile = computeXpProfile(input([
      workout('w1', new Date(2026, 11, 1), [{ exercise: bench, sets: sets(3, 60) }]),
      workout('w2', new Date(2026, 11, 3), [{ exercise: bench, sets: sets(3, 65) }]),
    ]))
    expect(profile.workouts[0].records).toEqual([])
    expect(profile.workouts[1].records.map((record) => record.exercise.id)).toEqual(['bench'])
    expect(profile.workouts[1].lines.map((line) => line.kind)).toEqual(expect.arrayContaining(['records', 'beatLast']))
    expect(profile.workouts[1].lines.find((line) => line.kind === 'exercises')?.xp).toBe(10)
  })

  it('should pay at most 4 records per workout', () => {
    const lifts = ['a', 'b', 'c', 'd', 'e', 'f'].map((id) => exercise(id))
    const profile = computeXpProfile(input([
      workout('w1', new Date(2026, 11, 1), lifts.map((lift) => ({ exercise: lift, sets: sets(1, 50) }))),
      workout('w2', new Date(2026, 11, 2), lifts.map((lift) => ({ exercise: lift, sets: sets(1, 55) }))),
    ]))
    expect(profile.workouts[1].lines.find((line) => line.kind === 'records')).toMatchObject({ xp: 100, label: '6 new records' })
  })

  it('should keep a day streak through 2 rest days and pay 10 per streak day', () => {
    const days = [1, 2, 5, 9].map((day) => new Date(2026, 11, day, 18))
    const profile = computeXpProfile(input(days.map((day, index) => workout(`w${index}`, day, [{ exercise: bench, sets: sets(3, 60) }]))))
    expect(profile.workouts.map((entry) => entry.dayStreak)).toEqual([1, 2, 3, 1])
    expect(profile.workouts[2].lines.find((line) => line.kind === 'dayStreak')?.xp).toBe(30)
  })

  it('should pay the weekly goal once, growing with the week streak', () => {
    const goalWeek = (firstDay: number) => [0, 2].map((offset) => new Date(2026, 10, firstDay + offset, 18))
    const days = [...goalWeek(2), ...goalWeek(9)]
    const profile = computeXpProfile(input(days.map((day, index) => workout(`w${index}`, day, [{ exercise: fly, sets: sets(3, 20) }])), 2, new Date(2026, 10, 12)))
    const weekly = profile.workouts.map((entry) => entry.lines.find((line) => line.kind === 'weeklyGoal')?.xp)
    expect(weekly).toEqual([undefined, 75, undefined, 100])
    expect(profile.currentWeekStreak).toBe(2)
  })

  it('should give the finish bonus to at most 2 workouts a day', () => {
    const day = (hour: number) => new Date(2026, 11, 1, hour)
    const profile = computeXpProfile(input([7, 12, 19].map((hour, index) => workout(`w${index}`, day(hour), [{ exercise: bench, sets: sets(3, 60) }]))))
    expect(profile.workouts.map((entry) => entry.lines.some((line) => line.kind === 'finish'))).toEqual([true, true, false])
  })

  it('should add achievement XP to the workout that earned it and to the total', () => {
    const profile = computeXpProfile(input([workout('w1', new Date(2026, 11, 1), [{ exercise: bench, sets: sets(3, 60) }])]))
    const achievementLine = profile.workouts[0].lines.find((line) => line.kind === 'achievement')
    expect(achievementLine).toMatchObject({ label: 'First workout · Common', xp: 50 })
    expect(profile.totalXp).toBe(profile.workouts[0].xp)
    expect(profile.achievements.find((state) => state.achievement.id === 'workouts-5')?.fraction).toBeCloseTo(0.2)
  })

  it('should earn bodyweight achievements from journal entries with the right date', () => {
    const journal = ['2026-12-01', '2026-12-02'].map((date) => ({ date, bodyweightKg: 80, notes: '', updatedAt: 0 }))
    const profile = computeXpProfile({ ...input([]), sources: { templates: [], exercises: [], journal } })
    const onTheScale = profile.achievements.find((state) => state.achievement.id === 'bodyweight-1')
    expect(onTheScale?.isEarned).toBe(true)
    expect(new Date(onTheScale?.earnedAt ?? 0).getDate()).toBe(1)
    expect(profile.totalXp).toBe(50)
  })

  it('should measure a bench against the bodyweight logged before it', () => {
    const benchPress = exercise('Barbell_Bench_Press_-_Medium_Grip')
    const journal = [{ date: '2026-11-30', bodyweightKg: 80, notes: '', updatedAt: 0 }]
    const profile = computeXpProfile({
      ...input([workout('w1', new Date(2026, 11, 1), [{ exercise: benchPress, sets: sets(3, 82.5, 1) }])]),
      sources: { templates: [], exercises: [], journal },
    })
    expect(profile.stats.bestLiftRatio.bench).toBeCloseTo(1.03, 2)
    expect(profile.workouts[0].achievementIds).toContain('bw-bench-1')
  })

  it('should report xpBefore so the finish screen can animate from the old level', () => {
    const profile = computeXpProfile(input([
      workout('w1', new Date(2026, 11, 1), [{ exercise: bench, sets: sets(3, 60) }]),
      workout('w2', new Date(2026, 11, 2), [{ exercise: bench, sets: sets(3, 60) }]),
    ]))
    expect(profile.workouts[1].xpBefore).toBe(profile.workouts[0].xp)
    expect(profile.totalXp).toBe(profile.workouts[0].xp + profile.workouts[1].xp)
  })
})
