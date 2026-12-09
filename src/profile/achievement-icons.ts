import {
  BicepsFlexed,
  BookOpen,
  CalendarCheck,
  CirclePlus,
  Clock,
  Dumbbell,
  Flame,
  LayoutList,
  ListChecks,
  Medal,
  Moon,
  PersonStanding,
  Repeat2,
  RotateCcw,
  Scale,
  Shapes,
  Sparkles,
  Sunrise,
  Timer,
  Trophy,
  Weight,
  type LucideIcon,
} from 'lucide-react'
import type { Achievement } from '@/xp/achievements'

const ICONS_BY_ID: Readonly<Record<string, LucideIcon>> = {
  'habit-early-bird': Sunrise,
  'habit-night-owl': Moon,
  'habit-double-day': Repeat2,
  'habit-comeback': RotateCcw,
  'habit-full-week': PersonStanding,
  'first-timed-set': Timer,
  'first-template': LayoutList,
  'first-custom-exercise': CirclePlus,
  'first-journal': BookOpen,
}

const ICONS_BY_SERIES: Readonly<Record<string, LucideIcon>> = {
  'Workouts finished': Dumbbell,
  'Sets completed': ListChecks,
  'Total lifted': Weight,
  'Personal records': Trophy,
  'Weekly goal streak': CalendarCheck,
  'Day streak': Flame,
  'Exercise variety': Shapes,
  'Time trained': Clock,
  'Strength clubs': Medal,
  'Strength vs bodyweight': BicepsFlexed,
  Body: Scale,
}

/** One icon per kind of achievement, so badges read at a glance at any size. */
export function achievementIcon(achievement: Pick<Achievement, 'id' | 'series'>): LucideIcon {
  return ICONS_BY_ID[achievement.id] ?? ICONS_BY_SERIES[achievement.series] ?? Sparkles
}

/** The number in a badge's short label, kept to four characters: "1000t" → "1k", "BW30" → "30", "PR" → "". */
export function badgeValue(short: string): string {
  const match = /(\d+(?:\.\d+)?)(k|×)?/.exec(short)
  if (!match) return ''
  const [, digits, suffix = ''] = match
  const value = Number(digits)
  if (suffix === '' && value >= 1000) return `${value / 1000}k`
  return `${digits}${suffix}`
}
