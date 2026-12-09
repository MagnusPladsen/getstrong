import { levelProgress } from '@/xp/levels'
import type { FinishData } from './finish-data'

export type StorySlide = 'records' | 'level' | 'beatLast' | 'streak' | 'goals' | 'muscles'
export type FinishTile = 'time' | 'volume' | 'sets' | 'records'

const MIN_DAY_STREAK = 2

export function levelsOf(data: FinishData): { before: number; after: number } {
  const { xpBefore, xp } = data.workoutXp
  return { before: levelProgress(xpBefore).level, after: levelProgress(xpBefore + xp).level }
}

/** The story's slides, most important first, leaving out slides with nothing to show. */
export function buildStorySlides(data: FinishData): StorySlide[] {
  const levels = levelsOf(data)
  const { workoutXp } = data
  const slides: (StorySlide | false)[] = [
    workoutXp.records.length > 0 && 'records',
    (levels.after > levels.before || data.achievements.length > 0) && 'level',
    data.previous !== undefined && 'beatLast',
    (workoutXp.weekStreak > 0 || workoutXp.dayStreak >= MIN_DAY_STREAK) && 'streak',
    'goals',
    data.muscles.length > 0 && 'muscles',
  ]
  return slides.filter((slide): slide is StorySlide => slide !== false)
}

const TILE_SLIDES: Record<FinishTile, StorySlide[]> = {
  time: ['goals'],
  volume: ['beatLast', 'goals'],
  sets: ['muscles', 'goals'],
  records: ['records', 'level'],
}

/** Which slide a stat tile opens the story at. */
export function slideIndexForTile(slides: StorySlide[], tile: FinishTile): number {
  const index = TILE_SLIDES[tile].map((slide) => slides.indexOf(slide)).find((candidate) => candidate >= 0)
  return index ?? 0
}

export function percentChange(now: number, before: number): number | undefined {
  if (before <= 0) return undefined
  return Math.round(((now - before) / before) * 100)
}
