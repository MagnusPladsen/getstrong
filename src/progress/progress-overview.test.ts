import type { Exercise, Session, SetEntry } from '@/db/types'
import { computeXpProfile } from '@/xp/xp-engine'
import { buildLiftSeries, buildOverview, listTrained, trendOver, type ProgressHistory } from './progress-overview'

const DAY = 86_400_000
/** Wednesday 9 December 2026, noon. */
const now = new Date(2026, 11, 9, 12).getTime()

const bench = { id: 'bench', name: 'Bench Press', setType: 'weight_reps', primaryMuscles: ['chest'], secondaryMuscles: [] } as unknown as Exercise
const squat = { id: 'squat', name: 'Squat', setType: 'weight_reps', primaryMuscles: ['quadriceps'], secondaryMuscles: [] } as unknown as Exercise
const plank = { id: 'plank', name: 'Plank', setType: 'time', primaryMuscles: ['abdominals'], secondaryMuscles: [] } as unknown as Exercise

/** One workout per entry: days ago, and the bench weight lifted for 5 reps (plus a squat set at the same weight). */
function historyOf(workouts: { daysAgo: number; kg: number }[], overrides: Partial<ProgressHistory> = {}): ProgressHistory {
  const sessions = workouts.map(({ daysAgo, kg }, index) => ({ id: `s${index}`, startedAt: now - daysAgo * DAY, volumeKg: kg * 10, minutes: 60 }))
  const sets = workouts.flatMap(({ kg }, index) =>
    [bench, squat].map((exercise): SetEntry => ({ id: `${exercise.id}-${index}`, sessionId: `s${index}`, sessionExerciseId: '', exerciseId: exercise.id, order: 0, weightKg: kg, reps: 5, done: true })),
  )
  return {
    sessions: sessions.sort((first, second) => first.startedAt - second.startedAt),
    sets,
    exerciseById: new Map([bench, squat, plank].map((exercise) => [exercise.id, exercise])),
    loadedAt: now,
    pinnedIds: [],
    weeklyGoal: 3,
    unit: 'kg',
    ...overrides,
  }
}

describe('trendOver', () => {
  const series = [
    { date: 10, value: 100 },
    { date: 20, value: 105 },
    { date: 30, value: 110 },
  ]

  it('should measure the change from the last value before the period', () => {
    expect(trendOver(series, 25)).toEqual({ points: [series[1], series[2]], latest: 110, change: 5 })
  })

  it('should measure from the first value in the period when nothing came before', () => {
    expect(trendOver(series, 0).change).toBe(10)
  })

  it('should give no change when the period has no value or only the very first one', () => {
    expect(trendOver(series, 40)).toMatchObject({ latest: 110, change: undefined })
    expect(trendOver([series[0]], 0).change).toBeUndefined()
  })
})

describe('buildOverview', () => {
  const history = historyOf([
    { daysAgo: 60, kg: 75 },
    { daysAgo: 40, kg: 80 },
    { daysAgo: 33, kg: 80 },
    { daysAgo: 12, kg: 85 },
    { daysAgo: 8, kg: 85 },
    { daysAgo: 1, kg: 90 },
  ])

  it('should compare the period with the same stretch before it', () => {
    const overview = buildOverview(history, '4w', now)
    expect(overview.summary).toMatchObject({ workouts: 3, volumeKg: 2600 })
    expect(overview.changes.workouts).toEqual({ difference: 1, ratio: 0.5 })
    expect(overview.changes.volumeKg?.ratio).toBeCloseTo(0.625)
  })

  it('should give no change when the period before is empty', () => {
    const overview = buildOverview(historyOf([{ daysAgo: 8, kg: 85 }, { daysAgo: 1, kg: 90 }]), '4w', now)
    expect(overview.changes).toEqual({ workouts: undefined, volumeKg: undefined, minutes: undefined })
    expect(buildOverview(history, 'all', now).changes).toEqual({})
  })

  it('should chart the period before in grey bars, then the period, ending on this week', () => {
    const { buckets } = buildOverview(history, '4w', now)
    expect(buckets.map((bucket) => bucket.isInPeriod)).toEqual([false, false, false, false, true, true, true, true])
    expect(buckets.at(-1)).toMatchObject({ start: new Date(2026, 11, 7).getTime(), workouts: 1 })
  })

  it('should not chart weeks from before the first workout', () => {
    const { buckets } = buildOverview(historyOf([{ daysAgo: 8, kg: 85 }, { daysAgo: 1, kg: 90 }]), '3m', now)
    expect(buckets).toHaveLength(2)
    expect(buildOverview(historyOf([{ daysAgo: 30, kg: 85 }, { daysAgo: 1, kg: 90 }]), '4w', now).buckets).toHaveLength(5)
  })

  it('should count every workout in the total', () => {
    expect(buildOverview(history, '3m', now).totalWorkouts).toBe(6)
  })

  describe('this week against the goal', () => {
    /** A finished workout started `daysAgo` days back with this many completed bench sets. */
    function workout(id: string, daysAgo: number, setCount: number) {
      const startedAt = now - daysAgo * DAY
      const sets = Array.from({ length: setCount }, (_, order): SetEntry => ({ id: `${id}-${order}`, sessionId: id, sessionExerciseId: `${id}-bench`, exerciseId: bench.id, order, weightKg: 60, reps: 5, done: true }))
      return { session: { id, startedAt, endedAt: startedAt + 3_600_000 }, sets }
    }
    const workouts = [workout('full', 1, 3), workout('short', 0.5, 2), workout('last-week', 6, 4)]
    const week: ProgressHistory = {
      ...history,
      sessions: workouts.map(({ session }) => ({ id: session.id, startedAt: session.startedAt, volumeKg: 0, minutes: 60 })).sort((first, second) => first.startedAt - second.startedAt),
      sets: workouts.flatMap(({ sets }) => sets),
    }

    it('should leave out a workout with fewer than three completed sets, and last week', () => {
      expect(buildOverview(week, '4w', now).thisWeekWorkouts).toBe(1)
    })

    it('should say how many of this week\'s workouts were too short to count', () => {
      expect(buildOverview(week, '4w', now).thisWeekShortWorkouts).toBe(1)
      const withoutShort = { ...week, sessions: week.sessions.filter((session) => session.id !== 'short') }
      expect(buildOverview(withoutShort, '4w', now).thisWeekShortWorkouts).toBe(0)
    })

    it('should still chart every finished workout of the week', () => {
      expect(buildOverview(week, '4w', now).buckets.at(-1)?.workouts).toBe(2)
    })

    it('should agree with the XP profile that Home and Profile show', () => {
      const profile = computeXpProfile({
        workouts: workouts.map(({ session, sets }) => ({ session: { ...session, name: '', comment: '' } as unknown as Session, entries: [{ exercise: bench, sets }] })),
        sources: { templates: [], exercises: [bench], journal: [] },
        weeklyGoal: 3,
        now,
      })
      expect(buildOverview(week, '4w', now).thisWeekWorkouts).toBe(profile.thisWeekWorkouts)
      expect(profile.thisWeekWorkouts).toBe(1)
    })
  })

  it('should show the most trained lifts with their change, or the pinned ones in pin order', () => {
    const unpinned = buildOverview(history, '4w', now).lifts
    expect(unpinned.isPinned).toBe(false)
    expect(unpinned.trends.map((trend) => trend.exercise.id).sort()).toEqual(['bench', 'squat'])
    const pinned = buildOverview({ ...history, pinnedIds: ['squat'] }, '4w', now).lifts
    expect(pinned).toMatchObject({ isPinned: true, trends: [{ exercise: squat }] })
    // 80 kg x 5 going in, 90 kg x 5 now: estimated one rep max moves from 93.3 to 105.
    expect(pinned.trends[0].changeKg).toBeCloseTo(11.67, 1)
  })

  it('should average muscle sets per week over the period', () => {
    const { muscles } = buildOverview(history, '4w', now)
    const weeks = (now - new Date(2026, 10, 16).getTime()) / (7 * DAY)
    expect(muscles.find((count) => count.muscle === 'chest')?.sets).toBeCloseTo(3 / weeks)
  })
})

describe('listTrained and buildLiftSeries', () => {
  const history = historyOf([{ daysAgo: 9, kg: 80 }, { daysAgo: 2, kg: 90 }])

  it('should list each exercise with its workouts and the last time it was trained', () => {
    expect(listTrained(history)).toContainEqual({ exerciseId: 'bench', sessionCount: 2, lastDate: now - 2 * DAY })
  })

  it('should build one estimated 1RM point per workout, oldest first, skipping warm-ups and lifts without weight', () => {
    const warmup: SetEntry = { id: 'w', sessionId: 's1', sessionExerciseId: '', exerciseId: 'bench', order: 0, weightKg: 200, reps: 1, done: true, kind: 'warmup' }
    const timed: SetEntry = { id: 't', sessionId: 's1', sessionExerciseId: '', exerciseId: 'plank', order: 0, durationSec: 60, done: true }
    const series = buildLiftSeries({ ...history, sets: [...history.sets, warmup, timed] })
    expect(series.has('plank')).toBe(false)
    expect(series.get('bench')?.map((point) => Math.round(point.value))).toEqual([93, 105])
  })
})
