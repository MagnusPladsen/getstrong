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
import type { Achievement, SeriesKey } from '@/xp/achievements'
import { intlLocale } from '@/i18n/translate'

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

const ICONS_BY_SERIES: Readonly<Partial<Record<SeriesKey, LucideIcon>>> = {
  workouts: Dumbbell,
  sets: ListChecks,
  lifted: Weight,
  records: Trophy,
  weekStreak: CalendarCheck,
  dayStreak: Flame,
  variety: Shapes,
  time: Clock,
  strengthClubs: Medal,
  strengthVsBodyweight: BicepsFlexed,
  body: Scale,
}

/** One icon per kind of achievement, so badges read at a glance at any size. */
export function achievementIcon(achievement: Pick<Achievement, 'id' | 'series'>): LucideIcon {
  return ICONS_BY_ID[achievement.id] ?? ICONS_BY_SERIES[achievement.series] ?? Sparkles
}

/** The number in a badge's short label, in the app language's decimals and kept to four characters: "1000t" → "1k", "BW30" → "30", "PR" → "". */
export function badgeValue(short: string): string {
  const match = /(\d+(?:\.\d+)?)(k|×)?/.exec(short)
  if (!match) return ''
  const [, digits, suffix = ''] = match
  const value = Number(digits)
  if (suffix === '' && value >= 1000) return `${value / 1000}k`
  return `${value.toLocaleString(intlLocale(), { maximumFractionDigits: 2, useGrouping: false })}${suffix}`
}
