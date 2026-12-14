import type { Messages } from '@/i18n/messages/en'
import { t } from '@/i18n/translate'

export const MAX_LEVEL = 100

export type RankKey = keyof Messages['xp']['ranks']

export interface Rank {
  key: RankKey
  /** Translated when read. */
  readonly name: string
  fromLevel: number
}

function rank(key: RankKey, fromLevel: number): Rank {
  return {
    key,
    fromLevel,
    get name(): string {
      return t(`xp.ranks.${key}`)
    },
  }
}

export const RANKS: Rank[] = [
  rank('rookie', 1),
  rank('iron', 5),
  rank('steel', 10),
  rank('titanium', 20),
  rank('carbon', 35),
  rank('diamond', 50),
  rank('master', 65),
  rank('legend', 80),
  rank('mythic', 100),
]

/** XP needed to go from `level` to `level + 1`. */
export function levelCost(level: number): number {
  return Math.round((150 + 40 * level + level * level) / 10) * 10
}

export interface LevelProgress {
  level: number
  rank: Rank
  nextRank?: Rank
  /** XP earned inside the current level. */
  xpIntoLevel: number
  /** Cost of the current level; 0 at the max level. */
  levelCostXp: number
  xpToNext: number
  fraction: number
}

export function rankForLevel(level: number): Rank {
  return RANKS.filter((rank) => rank.fromLevel <= level).at(-1) ?? RANKS[0]
}

export function levelProgress(totalXp: number): LevelProgress {
  let level = 1
  let remaining = Math.max(0, totalXp)
  while (level < MAX_LEVEL && remaining >= levelCost(level)) {
    remaining -= levelCost(level)
    level += 1
  }
  const cost = level < MAX_LEVEL ? levelCost(level) : 0
  return {
    level,
    rank: rankForLevel(level),
    nextRank: RANKS.find((rank) => rank.fromLevel > level),
    xpIntoLevel: cost === 0 ? 0 : remaining,
    levelCostXp: cost,
    xpToNext: cost === 0 ? 0 : cost - remaining,
    fraction: cost === 0 ? 1 : remaining / cost,
  }
}
