import type { SharedMilestone } from './milestones'

export type HighFiveKind = 'workout' | SharedMilestone['kind']

/** What a high-five is for: a friend's workout or milestone, found by its time. */
export interface HighFiveTarget {
  kind: HighFiveKind
  at: number
}

export interface HighFive extends HighFiveTarget {
  friendId: string
  isMine: boolean
  username: string
  createdAt: number
}

const KINDS: HighFiveKind[] = ['workout', 'level', 'achievement', 'records']
const RECEIVED_DAYS = 7
const DAY_MS = 86_400_000

const TARGET_WORDS: Record<HighFiveKind, string> = {
  workout: 'your workout',
  level: 'your level-up',
  achievement: 'your achievement',
  records: 'your new records',
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function toHighFive(row: unknown): HighFive[] {
  if (!isRecord(row) || typeof row.friendship_id !== 'string' || typeof row.username !== 'string') return []
  const kind = KINDS.find((item) => item === row.target_kind)
  const at = Number(row.target_at)
  const createdAt = Date.parse(String(row.created_at))
  if (!kind || !Number.isFinite(at) || !Number.isFinite(createdAt)) return []
  return [{ friendId: row.friendship_id, isMine: row.is_mine === true, username: row.username, kind, at, createdAt }]
}

/** Reads rows from list_high_fives, dropping anything malformed. */
export function parseHighFiveRows(rows: unknown): HighFive[] {
  return Array.isArray(rows) ? rows.flatMap(toHighFive) : []
}

export function isHighFived(highFives: HighFive[], friendId: string, target: HighFiveTarget): boolean {
  return highFives.some((item) => item.isMine && item.friendId === friendId && item.kind === target.kind && item.at === target.at)
}

/** High-fives friends gave you in the last week, newest first. */
export function receivedHighFives(highFives: HighFive[], now: number): HighFive[] {
  return highFives
    .filter((item) => !item.isMine && now - item.createdAt <= RECEIVED_DAYS * DAY_MS)
    .sort((first, second) => second.createdAt - first.createdAt)
}

export function describeReceivedHighFive(highFive: HighFive): string {
  return `@${highFive.username} high-fived ${TARGET_WORDS[highFive.kind]}`
}

const WORKOUT_KINDS: HighFiveKind[] = ['workout', 'level', 'records']

/** Friends who high-fived a workout of yours, or the level-up or records it brought, in the order they did it. */
export function highFiversForWorkout(highFives: HighFive[], startedAt: number): string[] {
  const usernames = highFives
    .filter((item) => !item.isMine && item.at === startedAt && WORKOUT_KINDS.includes(item.kind))
    .sort((first, second) => first.createdAt - second.createdAt)
    .map((item) => item.username)
  return [...new Set(usernames)]
}

export function highFiveKey(friendId: string, target: HighFiveTarget): string {
  return `${friendId}|${target.kind}|${target.at}`
}

function toCountEntry(row: unknown): [string, number][] {
  if (!isRecord(row) || typeof row.friendship_id !== 'string') return []
  const kind = KINDS.find((item) => item === row.target_kind)
  const at = Number(row.target_at)
  const total = Number(row.total)
  if (!kind || !Number.isFinite(at) || !Number.isInteger(total) || total <= 0) return []
  return [[highFiveKey(row.friendship_id, { kind, at }), total]]
}

/** Reads rows from high_five_counts into totals keyed by highFiveKey. */
export function parseHighFiveCounts(rows: unknown): Record<string, number> {
  return Object.fromEntries(Array.isArray(rows) ? rows.flatMap(toCountEntry) : [])
}

/** "You and 2 others", "3 high-fives" or nothing. */
export function describeHighFiveCount(total: number, isGiven: boolean): string {
  if (total <= 0) return ''
  if (isGiven) return total === 1 ? 'You high-fived' : `You and ${total - 1} ${total === 2 ? 'other' : 'others'}`
  return `${total} ${total === 1 ? 'high-five' : 'high-fives'}`
}
