export const MAX_LEVEL = 100

export interface Rank {
  name: string
  fromLevel: number
}

export const RANKS: Rank[] = [
  { name: 'Rookie', fromLevel: 1 },
  { name: 'Iron', fromLevel: 5 },
  { name: 'Steel', fromLevel: 10 },
  { name: 'Titanium', fromLevel: 20 },
  { name: 'Carbon', fromLevel: 35 },
  { name: 'Diamond', fromLevel: 50 },
  { name: 'Master', fromLevel: 65 },
  { name: 'Legend', fromLevel: 80 },
  { name: 'Mythic', fromLevel: 100 },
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
