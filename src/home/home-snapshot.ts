import { startOfWeek } from '@/progress/weekly-muscle-sets'
import type { XpProfile } from '@/xp/xp-engine'
import { isLastWeekRecapDay, lastWeekMoment } from './last-week'

const WEEK_KEY = 'gs-home-week'
const RECAP_KEY = 'gs-home-recap-week'

/** What the "This week" card shows, kept from the last visit so Home can draw it before the workouts are read. */
export interface WeekSnapshot {
  /** Start of the week the numbers belong to. */
  weekStart: number
  done: number
  goal: number
  streak: number
}

function readJson<Value>(key: string): Value | undefined {
  try {
    const raw = localStorage.getItem(key)
    return raw === null ? undefined : (JSON.parse(raw) as Value)
  } catch {
    return undefined
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Private mode or a full disk: Home then waits for the real numbers, as before.
  }
}

function isWeekSnapshot(value: unknown): value is WeekSnapshot {
  if (typeof value !== 'object' || value === null) return false
  const snapshot = value as Record<string, unknown>
  return ['weekStart', 'done', 'goal', 'streak'].every((key) => typeof snapshot[key] === 'number')
}

function readStoredWeek(): WeekSnapshot | undefined {
  const stored = readJson<unknown>(WEEK_KEY)
  return isWeekSnapshot(stored) ? stored : undefined
}

/** The numbers from the last visit, if they are from this week. An older week would show the wrong count. */
export function readWeekSnapshot(now: number = Date.now()): WeekSnapshot | undefined {
  const stored = readStoredWeek()
  return stored?.weekStart === startOfWeek(now) ? stored : undefined
}

/** Remembers the week card's numbers for the next launch. */
export function saveWeekSnapshot(profile: XpProfile, now: number = Date.now()): void {
  const next: WeekSnapshot = { weekStart: startOfWeek(now), done: profile.thisWeekWorkouts, goal: profile.weeklyGoal, streak: profile.currentWeekStreak }
  const stored = readStoredWeek()
  const isSame = stored && stored.weekStart === next.weekStart && stored.done === next.done && stored.goal === next.goal && stored.streak === next.streak
  if (!isSame) writeJson(WEEK_KEY, next)
}

/**
 * Remembers whether last week's recap was on Home this week, so its room can be kept on the next launch.
 * The week's start is stored when it showed, and the same number below zero when it is known not to show.
 */
export function saveRecapShown(isShown: boolean, now: number = Date.now()): void {
  const next = isShown ? startOfWeek(now) : -startOfWeek(now)
  if (readJson<unknown>(RECAP_KEY) !== next) writeJson(RECAP_KEY, next)
}

/** True when Home cannot tell yet whether last week's recap will show: a recap day with nothing remembered about it. */
export function isRecapUndecided(now: number = Date.now()): boolean {
  if (!isLastWeekRecapDay(now)) return false
  const isKnownHidden = readJson<unknown>(RECAP_KEY) === -startOfWeek(now)
  return !isKnownHidden && !isRecapExpected(now)
}

/**
 * Whether last week's recap will most likely show once the workouts are read: it showed earlier this week,
 * or this is the first visit of a new week and last week had a workout that counted.
 */
export function isRecapExpected(now: number = Date.now()): boolean {
  if (!isLastWeekRecapDay(now)) return false
  const remembered = readJson<unknown>(RECAP_KEY)
  if (remembered === startOfWeek(now)) return true
  if (remembered === -startOfWeek(now)) return false
  const stored = readStoredWeek()
  return stored !== undefined && stored.weekStart === startOfWeek(lastWeekMoment(now)) && stored.done > 0
}
