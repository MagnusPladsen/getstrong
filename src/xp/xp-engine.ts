import type { Exercise, MuscleGroup, Session, SetEntry } from '@/db/types'
import { t } from '@/i18n/translate'
import { LOWER_IS_BETTER, metricsForExercise, metricValue } from '@/progress/progress-data'
import { startOfWeek } from '@/progress/weekly-muscle-sets'
import {
  ACHIEVEMENTS,
  BIG_LIFT_EXERCISE_IDS,
  BIG_LIFTS,
  dateKeyToTime,
  TIER_INFO,
  type Achievement,
  type EventSources,
  type TrainingStats,
} from './achievements'
import { workoutDisplayName } from '@/templates/template-display-name'
import { levelProgress, type LevelProgress } from './levels'

export const XP = {
  finish: 50,
  workingSet: 5,
  warmupSet: 2,
  exercise: 10,
  newExercise: 25,
  record: 25,
  beatLast: 20,
  dayStreakPerDay: 10,
  dayStreakMax: 50,
  weeklyGoalBase: 75,
  weeklyGoalPerWeek: 25,
  weeklyGoalMax: 275,
} as const

export const CAPS = { setsPerWorkout: 40, recordsPerWorkout: 4, finishBonusesPerDay: 2, minSetsToCount: 3 } as const

const DAY_MS = 86_400_000
const STREAK_MAX_GAP_DAYS = 3
const COMEBACK_GAP_DAYS = 14
const MAJOR_GROUPS: MuscleGroup[] = ['chest', 'back', 'shoulders', 'arms', 'legs', 'core']

export interface WorkoutInput {
  session: Session
  entries: { exercise: Exercise; sets: SetEntry[] }[]
}

export interface XpInput {
  workouts: WorkoutInput[]
  sources: EventSources
  weeklyGoal: number
  now: number
}

export type XpLineKind = 'finish' | 'sets' | 'exercises' | 'records' | 'beatLast' | 'dayStreak' | 'weeklyGoal' | 'achievement'

export interface XpLine {
  kind: XpLineKind
  label: string
  xp: number
}

export interface WorkoutXp {
  sessionId: string
  sessionName: string
  startedAt: number
  isCounted: boolean
  lines: XpLine[]
  xp: number
  /** Total XP from everything earned before this workout. */
  xpBefore: number
  records: RecordHit[]
  achievementIds: string[]
  dayStreak: number
  weekStreak: number
  isWeeklyGoalHit: boolean
}

export interface RecordHit {
  exercise: Exercise
  /** The heaviest or longest set of the workout, to show what beat the old best. */
  bestSet: SetEntry
}

export interface AchievementState {
  achievement: Achievement
  isEarned: boolean
  earnedAt?: number
  sessionId?: string
  value: number
  fraction: number
}

export interface XpProfile {
  totalXp: number
  level: LevelProgress
  workouts: WorkoutXp[]
  achievements: AchievementState[]
  stats: TrainingStats
  currentDayStreak: number
  currentWeekStreak: number
  thisWeekWorkouts: number
  weeklyGoal: number
  /** Start times of every workout that counted, oldest first. */
  countedStarts: number[]
}

export function isCompletedSet(set: SetEntry): boolean {
  return set.done && ((set.reps ?? 0) > 0 || (set.durationSec ?? 0) > 0 || (set.distanceM ?? 0) > 0)
}

export function dayNumber(timestamp: number): number {
  const date = new Date(timestamp)
  return Math.round(new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime() / DAY_MS)
}

function emptyStats(): TrainingStats {
  return {
    workouts: 0, sets: 0, volumeKg: 0, records: 0, bestWeekStreak: 0, bestDayStreak: 0, distinctExercises: 0, minutes: 0,
    timedSets: 0, earlyBirds: 0, nightOwls: 0, doubleDays: 0, comebacks: 0, fullWeeks: 0,
    bestLiftKg: { bench: 0, squat: 0, deadlift: 0 },
    bestLiftRatio: { bench: 0, squat: 0, deadlift: 0 },
  }
}

interface CompletedEntry {
  exercise: Exercise
  sets: SetEntry[]
}

function completedEntries(workout: WorkoutInput): CompletedEntry[] {
  const byExercise = new Map<string, CompletedEntry>()
  for (const { exercise, sets } of workout.entries) {
    const done = sets.filter(isCompletedSet).sort((first, second) => first.order - second.order)
    if (done.length === 0) continue
    const existing = byExercise.get(exercise.id)
    if (existing) existing.sets.push(...done)
    else byExercise.set(exercise.id, { exercise, sets: done })
  }
  return [...byExercise.values()]
}

function workingSets(entry: CompletedEntry): SetEntry[] {
  return entry.sets.filter((set) => set.kind !== 'warmup')
}

function setScore(set: SetEntry): number {
  return (set.weightKg ?? 0) * 1000 + (set.reps ?? 0) + (set.durationSec ?? 0) + (set.distanceM ?? 0)
}

function bestSetOf(entry: CompletedEntry): SetEntry {
  const sets = workingSets(entry)
  const pool = sets.length > 0 ? sets : entry.sets
  return pool.reduce((best, set) => (setScore(set) > setScore(best) ? set : best))
}

function volumeOf(entries: CompletedEntry[]): number {
  return entries
    .filter((entry) => entry.exercise.setType === 'weight_reps')
    .flatMap(workingSets)
    .reduce((total, set) => total + (set.weightKg ?? 0) * (set.reps ?? 0), 0)
}

/** Mutable state carried from one workout to the next, in date order. */
class Tracker {
  stats = emptyStats()
  seenExercises = new Set<string>()
  bestMetrics = new Map<string, Map<string, number>>()
  lastVolumeByKey = new Map<string, number>()
  finishesByDay = new Map<number, number>()
  workoutsByDay = new Map<number, number>()
  workoutsByWeek = new Map<number, number>()
  goalWeekStreaks = new Map<number, number>()
  groupsByWeek = new Map<number, Set<MuscleGroup>>()
  fullWeeks = new Set<number>()
  lastDay?: number
  dayStreak = 0
  lastStartedAt?: number
  earned = new Map<string, { earnedAt?: number; sessionId?: string }>()
  bodyweights: { time: number; kg: number }[]

  private readonly weeklyGoal: number

  constructor(weeklyGoal: number, sources: EventSources) {
    this.weeklyGoal = weeklyGoal
    this.bodyweights = sources.journal
      .filter((entry) => entry.bodyweightKg !== undefined)
      .map((entry) => ({ time: dateKeyToTime(entry.date), kg: entry.bodyweightKg ?? 0 }))
      .sort((first, second) => first.time - second.time)
  }

  bodyweightAt(time: number): number | undefined {
    return this.bodyweights.filter((entry) => entry.time <= time + DAY_MS / 2).at(-1)?.kg
  }

  countRecords(entries: CompletedEntry[]): RecordHit[] {
    const records: RecordHit[] = []
    for (const entry of entries) {
      const sets = workingSets(entry)
      const best = this.bestMetrics.get(entry.exercise.id) ?? new Map<string, number>()
      let isRecord = false
      for (const metric of metricsForExercise(entry.exercise)) {
        const value = metricValue(sets, metric)
        if (value <= 0) continue
        const previous = best.get(metric)
        const isBetter = previous === undefined || (LOWER_IS_BETTER.has(metric) ? value < previous : value > previous)
        if (isBetter) {
          if (previous !== undefined) isRecord = true
          best.set(metric, value)
        }
      }
      this.bestMetrics.set(entry.exercise.id, best)
      if (isRecord) records.push({ exercise: entry.exercise, bestSet: bestSetOf(entry) })
    }
    return records
  }

  advanceDayStreak(day: number): { isNewDay: boolean; streak: number } {
    if (this.lastDay === day) return { isNewDay: false, streak: this.dayStreak }
    this.dayStreak = this.lastDay !== undefined && day - this.lastDay <= STREAK_MAX_GAP_DAYS ? this.dayStreak + 1 : 1
    this.lastDay = day
    this.stats.bestDayStreak = Math.max(this.stats.bestDayStreak, this.dayStreak)
    return { isNewDay: true, streak: this.dayStreak }
  }

  advanceWeek(week: number): { isGoalHit: boolean; streak: number } {
    const count = (this.workoutsByWeek.get(week) ?? 0) + 1
    this.workoutsByWeek.set(week, count)
    const previousWeek = startOfWeek(week - DAY_MS)
    if (count !== this.weeklyGoal) {
      return { isGoalHit: false, streak: this.goalWeekStreaks.get(week) ?? this.goalWeekStreaks.get(previousWeek) ?? 0 }
    }
    const streak = (this.goalWeekStreaks.get(previousWeek) ?? 0) + 1
    this.goalWeekStreaks.set(week, streak)
    this.stats.bestWeekStreak = Math.max(this.stats.bestWeekStreak, streak)
    return { isGoalHit: true, streak }
  }

  trackGroups(week: number, entries: CompletedEntry[]): void {
    const groups = this.groupsByWeek.get(week) ?? new Set<MuscleGroup>()
    for (const entry of entries) if (workingSets(entry).length > 0) groups.add(entry.exercise.group)
    this.groupsByWeek.set(week, groups)
    if (!this.fullWeeks.has(week) && MAJOR_GROUPS.every((group) => groups.has(group))) {
      this.fullWeeks.add(week)
      this.stats.fullWeeks += 1
    }
  }

  trackBigLifts(entries: CompletedEntry[], startedAt: number): void {
    const bodyweight = this.bodyweightAt(startedAt)
    for (const lift of BIG_LIFTS) {
      const entry = entries.find((candidate) => candidate.exercise.id === BIG_LIFT_EXERCISE_IDS[lift])
      if (!entry) continue
      const top = Math.max(0, ...workingSets(entry).map((set) => set.weightKg ?? 0))
      this.stats.bestLiftKg[lift] = Math.max(this.stats.bestLiftKg[lift], top)
      if (bodyweight) this.stats.bestLiftRatio[lift] = Math.max(this.stats.bestLiftRatio[lift], top / bodyweight)
    }
  }
}

function setLines(entries: CompletedEntry[]): XpLine[] {
  const sets = entries.flatMap((entry) => entry.sets).slice(0, CAPS.setsPerWorkout)
  const warmups = sets.filter((set) => set.kind === 'warmup').length
  const working = sets.length - warmups
  const lines: XpLine[] = []
  if (working > 0) lines.push({ kind: 'sets', label: t('xp.reasons.sets', { count: working }), xp: working * XP.workingSet })
  if (warmups > 0) lines.push({ kind: 'sets', label: t('xp.reasons.warmupSets', { count: warmups }), xp: warmups * XP.warmupSet })
  return lines
}

function exerciseLine(entries: CompletedEntry[], seen: Set<string>): XpLine {
  const newCount = entries.filter((entry) => !seen.has(entry.exercise.id)).length
  const xp = (entries.length - newCount) * XP.exercise + newCount * XP.newExercise
  const total = t('xp.reasons.exercises', { count: entries.length })
  const label = newCount > 0 ? `${total} · ${t('xp.reasons.newExercises', { count: newCount })}` : total
  return { kind: 'exercises', label, xp }
}

function updateStats(tracker: Tracker, workout: WorkoutInput, entries: CompletedEntry[], recordCount: number): void {
  const { stats } = tracker
  const { session } = workout
  const hour = new Date(session.startedAt).getHours()
  stats.workouts += 1
  stats.sets += entries.reduce((sum, entry) => sum + workingSets(entry).length, 0)
  stats.volumeKg += volumeOf(entries)
  stats.records += recordCount
  stats.minutes += Math.max(0, ((session.endedAt ?? session.startedAt) - session.startedAt) / 60_000)
  stats.timedSets += entries
    .filter((entry) => entry.exercise.setType === 'time' || entry.exercise.setType === 'distance_time')
    .reduce((sum, entry) => sum + workingSets(entry).length, 0)
  for (const entry of entries) tracker.seenExercises.add(entry.exercise.id)
  stats.distinctExercises = tracker.seenExercises.size
  if (hour < 7) stats.earlyBirds += 1
  if (hour >= 21) stats.nightOwls += 1
}

function scoreStreaks(tracker: Tracker, workout: WorkoutInput, lines: XpLine[]): { dayStreak: number; weekStreak: number; isGoalHit: boolean } {
  const { session } = workout
  const day = dayNumber(session.startedAt)
  const workoutsToday = (tracker.workoutsByDay.get(day) ?? 0) + 1
  tracker.workoutsByDay.set(day, workoutsToday)
  if (workoutsToday === 2) tracker.stats.doubleDays += 1
  if (tracker.lastStartedAt !== undefined && session.startedAt - tracker.lastStartedAt >= COMEBACK_GAP_DAYS * DAY_MS) tracker.stats.comebacks += 1
  tracker.lastStartedAt = session.startedAt
  const { isNewDay, streak } = tracker.advanceDayStreak(day)
  if (isNewDay && streak >= 2) lines.push({ kind: 'dayStreak', label: t('xp.reasons.dayStreak', { count: streak }), xp: Math.min(streak * XP.dayStreakPerDay, XP.dayStreakMax) })
  const week = tracker.advanceWeek(startOfWeek(session.startedAt))
  if (week.isGoalHit) {
    const xp = Math.min(XP.weeklyGoalBase + XP.weeklyGoalPerWeek * (week.streak - 1), XP.weeklyGoalMax)
    lines.push({ kind: 'weeklyGoal', label: week.streak === 1 ? t('xp.reasons.weeklyGoalHit') : t('xp.reasons.weeklyGoalStreak', { count: week.streak }), xp })
  }
  return { dayStreak: streak, weekStreak: week.streak, isGoalHit: week.isGoalHit }
}

function scoreAchievements(tracker: Tracker, session: Session, lines: XpLine[]): string[] {
  const ids: string[] = []
  for (const achievement of ACHIEVEMENTS) {
    if (achievement.kind !== 'stat' || tracker.earned.has(achievement.id)) continue
    if (achievement.valueOf(tracker.stats) < achievement.target) continue
    tracker.earned.set(achievement.id, { earnedAt: session.endedAt ?? session.startedAt, sessionId: session.id })
    const tier = TIER_INFO[achievement.tier]
    lines.push({ kind: 'achievement', label: t('xp.reasons.achievement', { name: achievement.name, tier: tier.label }), xp: tier.xp })
    ids.push(achievement.id)
  }
  return ids
}

function scoreWorkout(tracker: Tracker, workout: WorkoutInput): WorkoutXp {
  const { session } = workout
  const entries = completedEntries(workout)
  const setCount = entries.reduce((sum, entry) => sum + entry.sets.length, 0)
  const base = { sessionId: session.id, sessionName: workoutDisplayName(session), startedAt: session.startedAt, xpBefore: 0, records: [], achievementIds: [], dayStreak: 0, weekStreak: 0, isWeeklyGoalHit: false }
  if (setCount < CAPS.minSetsToCount) return { ...base, isCounted: false, lines: [], xp: 0 }
  const lines: XpLine[] = []
  const day = dayNumber(session.startedAt)
  const finishes = tracker.finishesByDay.get(day) ?? 0
  if (finishes < CAPS.finishBonusesPerDay) lines.push({ kind: 'finish', label: t('xp.reasons.workoutFinished'), xp: XP.finish })
  tracker.finishesByDay.set(day, finishes + 1)
  lines.push(...setLines(entries), exerciseLine(entries, tracker.seenExercises))
  const records = tracker.countRecords(entries)
  const paidRecords = Math.min(records.length, CAPS.recordsPerWorkout)
  if (paidRecords > 0) lines.push({ kind: 'records', label: t('xp.reasons.records', { count: records.length }), xp: paidRecords * XP.record })
  const comparisonKey = session.templateId ?? session.name
  const volume = volumeOf(entries)
  const previousVolume = tracker.lastVolumeByKey.get(comparisonKey)
  if (previousVolume !== undefined && previousVolume > 0 && volume > previousVolume) lines.push({ kind: 'beatLast', label: t('xp.reasons.beatLast', { name: workoutDisplayName(session) }), xp: XP.beatLast })
  if (volume > 0) tracker.lastVolumeByKey.set(comparisonKey, volume)
  updateStats(tracker, workout, entries, records.length)
  tracker.trackGroups(startOfWeek(session.startedAt), entries)
  tracker.trackBigLifts(entries, session.startedAt)
  const streaks = scoreStreaks(tracker, workout, lines)
  const achievementIds = scoreAchievements(tracker, session, lines)
  const xp = lines.reduce((sum, line) => sum + line.xp, 0)
  return { ...base, isCounted: true, lines, xp, records, achievementIds, dayStreak: streaks.dayStreak, weekStreak: streaks.weekStreak, isWeeklyGoalHit: streaks.isGoalHit }
}

function eventStates(sources: EventSources): Map<string, { earnedAt?: number; value: number }> {
  const states = new Map<string, { earnedAt?: number; value: number }>()
  for (const achievement of ACHIEVEMENTS) {
    if (achievement.kind !== 'event') continue
    const dates = achievement.eventDates(sources)
    const known = dates.filter((date): date is number => date !== undefined).sort((first, second) => first - second)
    states.set(achievement.id, { value: dates.length, earnedAt: dates.length >= achievement.target ? known[achievement.target - 1] : undefined })
  }
  return states
}

function buildAchievementStates(tracker: Tracker, events: Map<string, { earnedAt?: number; value: number }>): AchievementState[] {
  return ACHIEVEMENTS.map((achievement) => {
    const value = achievement.kind === 'stat' ? achievement.valueOf(tracker.stats) : (events.get(achievement.id)?.value ?? 0)
    const fraction = Math.min(1, value / achievement.target)
    if (achievement.kind === 'stat') {
      const earned = tracker.earned.get(achievement.id)
      return { achievement, value, fraction, isEarned: earned !== undefined, earnedAt: earned?.earnedAt, sessionId: earned?.sessionId }
    }
    return { achievement, value, fraction, isEarned: fraction >= 1, earnedAt: events.get(achievement.id)?.earnedAt }
  })
}

function currentWeekStreak(tracker: Tracker, now: number): number {
  const thisWeek = startOfWeek(now)
  return tracker.goalWeekStreaks.get(thisWeek) ?? tracker.goalWeekStreaks.get(startOfWeek(thisWeek - DAY_MS)) ?? 0
}

function eventXpBefore(states: AchievementState[], time: number): number {
  return states
    .filter((state) => state.achievement.kind === 'event' && state.isEarned && (state.earnedAt === undefined || state.earnedAt < time))
    .reduce((sum, state) => sum + TIER_INFO[state.achievement.tier].xp, 0)
}

/** Works out all XP, levels, streaks and achievements from the training history. Nothing here is stored. */
export function computeXpProfile(input: XpInput): XpProfile {
  const finished = input.workouts
    .filter((workout) => workout.session.endedAt !== undefined)
    .sort((first, second) => first.session.startedAt - second.session.startedAt)
  const tracker = new Tracker(Math.max(1, input.weeklyGoal), input.sources)
  const workouts = finished.map((workout) => scoreWorkout(tracker, workout))
  const achievements = buildAchievementStates(tracker, eventStates(input.sources))
  let workoutXp = 0
  finished.forEach((workout, index) => {
    workouts[index].xpBefore = workoutXp + eventXpBefore(achievements, workout.session.startedAt)
    workoutXp += workouts[index].xp
  })
  const totalXp = workoutXp + eventXpBefore(achievements, Number.POSITIVE_INFINITY)
  const isDayStreakAlive = tracker.lastDay !== undefined && dayNumber(input.now) - tracker.lastDay <= STREAK_MAX_GAP_DAYS
  return {
    totalXp,
    level: levelProgress(totalXp),
    workouts,
    achievements,
    stats: tracker.stats,
    currentDayStreak: isDayStreakAlive ? tracker.dayStreak : 0,
    currentWeekStreak: currentWeekStreak(tracker, input.now),
    thisWeekWorkouts: tracker.workoutsByWeek.get(startOfWeek(input.now)) ?? 0,
    weeklyGoal: Math.max(1, input.weeklyGoal),
    countedStarts: finished.filter((_, index) => workouts[index].isCounted).map((workout) => workout.session.startedAt),
  }
}
