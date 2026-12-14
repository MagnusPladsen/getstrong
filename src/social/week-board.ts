import { startOfWeek } from '@/progress/weekly-muscle-sets'
import { RECENT_WORKOUT_COUNT, type ProfileSnapshot } from './profile-snapshot'
import type { Friend } from './social-api'
import { t } from '@/i18n/translate'

export interface WeekBoardRow {
  username: string
  isMe: boolean
  workouts: number
  minutes: number
  /** Snapshots hold only the latest workouts, so a friend's real count may be higher. */
  isAtLeast: boolean
}

export interface MyWeek {
  workouts: number
  minutes: number
}

function friendWeek(snapshot: ProfileSnapshot, weekStart: number): Omit<WeekBoardRow, 'username' | 'isMe'> {
  const thisWeek = snapshot.recentWorkouts.filter((workout) => workout.startedAt >= weekStart)
  return {
    workouts: thisWeek.length,
    minutes: thisWeek.reduce((sum, workout) => sum + workout.minutes, 0),
    isAtLeast: thisWeek.length === RECENT_WORKOUT_COUNT,
  }
}

/** This week's workouts for you and every friend with a public profile, most first; ties go to more minutes. */
export function buildWeekBoard(me: MyWeek, friends: Friend[], now: number): WeekBoardRow[] {
  const weekStart = startOfWeek(now)
  const friendRows = friends.flatMap((friend): WeekBoardRow[] =>
    friend.status === 'accepted' && friend.snapshot ? [{ username: friend.username, isMe: false, ...friendWeek(friend.snapshot, weekStart) }] : [],
  )
  const myRow: WeekBoardRow = { username: 'You', isMe: true, workouts: me.workouts, minutes: me.minutes, isAtLeast: false }
  return [myRow, ...friendRows].sort(
    (first, second) => second.workouts - first.workouts || second.minutes - first.minutes || Number(second.isMe) - Number(first.isMe),
  )
}

export function formatBoardWorkouts(row: WeekBoardRow): string {
  return row.isAtLeast ? t('social.weekBoard.workoutsAtLeast', { count: row.workouts }) : t('social.weekBoard.workouts', { count: row.workouts })
}
