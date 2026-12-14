import type { Exercise, JournalEntry, Template } from '@/db/types'
import type { Messages } from '@/i18n/messages/en'
import { format, intlLocale, messages, messagesIn, t } from '@/i18n/translate'
import type { Widen } from '@/i18n/types'

export const TIERS = ['common', 'uncommon', 'rare', 'epic', 'legendary'] as const
export type Tier = (typeof TIERS)[number]

export interface TierInfo {
  /** Translated when read. */
  readonly label: string
  xp: number
  fill: string
  ink: string
}

function tierInfo(tier: Tier, xp: number, fill: string, ink: string): TierInfo {
  return {
    xp,
    fill,
    ink,
    get label(): string {
      return t(`xp.tiers.${tier}`)
    },
  }
}

export const TIER_INFO: Record<Tier, TierInfo> = {
  common: tierInfo('common', 50, '#E5E5E5', '#171717'),
  uncommon: tierInfo('uncommon', 150, '#A3E635', '#1A2E05'),
  rare: tierInfo('rare', 400, '#38BDF8', '#082F49'),
  epic: tierInfo('epic', 1000, '#C084FC', '#3B0764'),
  legendary: tierInfo('legendary', 2500, '#FACC15', '#422006'),
}

/** Running totals after each counted workout; every achievement that depends on workouts reads these. */
export interface TrainingStats {
  workouts: number
  sets: number
  volumeKg: number
  records: number
  bestWeekStreak: number
  bestDayStreak: number
  distinctExercises: number
  minutes: number
  timedSets: number
  earlyBirds: number
  nightOwls: number
  doubleDays: number
  comebacks: number
  fullWeeks: number
  bestLiftKg: Record<BigLift, number>
  bestLiftRatio: Record<BigLift, number>
}

export const BIG_LIFTS = ['bench', 'squat', 'deadlift'] as const
export type BigLift = (typeof BIG_LIFTS)[number]

export const BIG_LIFT_EXERCISE_IDS: Record<BigLift, string> = {
  bench: 'Barbell_Bench_Press_-_Medium_Grip',
  squat: 'Barbell_Squat',
  deadlift: 'Barbell_Deadlift',
}

export interface EventSources {
  templates: Template[]
  exercises: Exercise[]
  journal: JournalEntry[]
}

export type SeriesKey = keyof Messages['xp']['series']
type TipKey = keyof Messages['xp']['tips']

interface AchievementCore {
  id: string
  short: string
  tier: Tier
  series: SeriesKey
  target: number
  formatProgress: (value: number) => string
}

/** Text read from the catalog in the active language each time it is accessed. */
interface AchievementText {
  readonly name: string
  readonly description: string
  readonly tip: string
}

type AchievementBase = AchievementCore & AchievementText

/** Earned by training: checked after each workout. */
export interface StatAchievement extends AchievementBase {
  kind: 'stat'
  valueOf: (stats: TrainingStats) => number
}

/** Earned outside workouts: the date of the n-th matching event is when it was earned (undefined when unknown). */
export interface EventAchievement extends AchievementBase {
  kind: 'event'
  eventDates: (sources: EventSources) => (number | undefined)[]
}

export type Achievement = StatAchievement | EventAchievement

interface AchievementCopy {
  name: string
  description: string
}

function copyIn(catalog: Widen<Messages>, id: string): AchievementCopy | undefined {
  return (catalog.xp.achievements as Readonly<Record<string, AchievementCopy | undefined>>)[id]
}

function achievementCopy(id: string): AchievementCopy {
  return copyIn(messages(), id) ?? copyIn(messagesIn('en'), id) ?? { name: id, description: '' }
}

/** The display name of a series, such as "Workouts finished". */
export function seriesName(series: SeriesKey): string {
  return t(`xp.series.${series}`)
}

function withText<Core extends AchievementCore>(core: Core, tip: TipKey): Core & AchievementText {
  return Object.defineProperties(core, {
    name: { enumerable: true, get: (): string => format(achievementCopy(core.id).name, { target: core.target }) },
    description: { enumerable: true, get: (): string => format(achievementCopy(core.id).description, { target: core.target }) },
    tip: { enumerable: true, get: (): string => t(`xp.tips.${tip}`) },
  }) as Core & AchievementText
}

type Step = [target: number, tier: Tier]

interface Ladder {
  series: SeriesKey
  steps: Step[]
  short: (target: number) => string
  tip: TipKey
  valueOf: (stats: TrainingStats) => number
  formatProgress?: (value: number) => string
}

const count = (value: number): string => Math.floor(value).toLocaleString(intlLocale())

function ladder(prefix: string, spec: Ladder): StatAchievement[] {
  return spec.steps.map(([target, tier]) =>
    withText(
      {
        kind: 'stat' as const,
        id: `${prefix}-${target}`,
        short: spec.short(target),
        tier,
        series: spec.series,
        target,
        valueOf: spec.valueOf,
        formatProgress: spec.formatProgress ?? count,
      },
      spec.tip,
    ),
  )
}

type StatSpec = Omit<StatAchievement, 'kind' | 'id' | 'formatProgress' | keyof AchievementText> & {
  tip: TipKey
  formatProgress?: (value: number) => string
}

function single(id: string, { tip, formatProgress = count, ...spec }: StatSpec): StatAchievement {
  return withText({ kind: 'stat' as const, id, formatProgress, ...spec }, tip)
}

type EventSpec = Omit<EventAchievement, 'kind' | 'id' | 'formatProgress' | keyof AchievementText> & { tip: TipKey }

function event(id: string, { tip, ...spec }: EventSpec): EventAchievement {
  return withText({ kind: 'event' as const, id, formatProgress: count, ...spec }, tip)
}

const tonnes = (kg: number): string => `${(kg / 1000).toLocaleString(intlLocale(), { maximumFractionDigits: 1 })} t`
const hours = (minutes: number): string => t('xp.units.hours', { value: Math.floor(minutes / 60) })
const ratio = (value: number): string => `${value.toLocaleString(intlLocale(), { maximumFractionDigits: 2 })}×`
const kilos = (value: number): string => `${value.toLocaleString(intlLocale(), { maximumFractionDigits: 1 })} kg`

const LADDERS: StatAchievement[] = [
  ...ladder('workouts', {
    series: 'workouts',
    steps: [[1, 'common'], [5, 'common'], [10, 'common'], [25, 'uncommon'], [50, 'rare'], [100, 'rare'], [250, 'epic'], [500, 'legendary'], [1000, 'legendary']],
    short: (n) => (n >= 1000 ? `${n / 1000}k` : `${n}`),
    tip: 'workouts',
    valueOf: (stats) => stats.workouts,
  }),
  ...ladder('sets', {
    series: 'sets',
    steps: [[50, 'common'], [100, 'common'], [500, 'uncommon'], [1000, 'rare'], [2500, 'rare'], [5000, 'epic'], [10000, 'legendary'], [25000, 'legendary']],
    short: (n) => (n >= 1000 ? `${n / 1000}k` : `${n}`),
    tip: 'sets',
    valueOf: (stats) => stats.sets,
  }),
  ...ladder('lifted', {
    series: 'lifted',
    steps: [[1, 'common'], [5, 'common'], [10, 'uncommon'], [25, 'rare'], [50, 'rare'], [100, 'epic'], [250, 'epic'], [500, 'legendary'], [1000, 'legendary']],
    short: (n) => `${n}t`,
    tip: 'lifted',
    valueOf: (stats) => stats.volumeKg / 1000,
    formatProgress: (value) => tonnes(value * 1000),
  }),
  ...ladder('records', {
    series: 'records',
    steps: [[1, 'common'], [5, 'common'], [10, 'uncommon'], [25, 'rare'], [50, 'epic'], [100, 'epic'], [250, 'legendary']],
    short: (n) => (n === 1 ? 'PR' : `${n}PR`),
    tip: 'records',
    valueOf: (stats) => stats.records,
  }),
  ...ladder('week-streak', {
    series: 'weekStreak',
    steps: [[1, 'common'], [2, 'common'], [4, 'uncommon'], [8, 'rare'], [12, 'rare'], [26, 'epic'], [52, 'legendary'], [104, 'legendary']],
    short: (n) => `${n}wk`,
    tip: 'weekStreak',
    valueOf: (stats) => stats.bestWeekStreak,
  }),
  ...ladder('day-streak', {
    series: 'dayStreak',
    steps: [[3, 'common'], [5, 'common'], [7, 'uncommon'], [14, 'rare'], [30, 'epic']],
    short: (n) => `${n}d`,
    tip: 'dayStreak',
    valueOf: (stats) => stats.bestDayStreak,
  }),
  ...ladder('variety', {
    series: 'variety',
    steps: [[5, 'common'], [10, 'common'], [25, 'uncommon'], [50, 'rare'], [100, 'epic']],
    short: (n) => `${n}ex`,
    tip: 'variety',
    valueOf: (stats) => stats.distinctExercises,
  }),
  ...ladder('time', {
    series: 'time',
    steps: [[10, 'common'], [50, 'uncommon'], [100, 'rare'], [500, 'epic']],
    short: (n) => `${n}h`,
    tip: 'time',
    valueOf: (stats) => stats.minutes / 60,
    formatProgress: (value) => hours(value * 60),
  }),
]

const CLUB_TIPS: Record<BigLift, TipKey> = { bench: 'clubBench', squat: 'clubSquat', deadlift: 'clubDeadlift' }

function bodyweightLift(lift: BigLift, times: number, tier: Tier): StatAchievement {
  return single(`bw-${lift}-${times}`, {
    short: `${times}×`,
    tier,
    series: 'strengthVsBodyweight',
    tip: 'bodyweight',
    target: times,
    valueOf: (stats) => stats.bestLiftRatio[lift],
    formatProgress: ratio,
  })
}

function club(lift: BigLift, kg: number): StatAchievement {
  return single(`club-${lift}-${kg}`, {
    short: `${kg}`,
    tier: 'rare',
    series: 'strengthClubs',
    tip: CLUB_TIPS[lift],
    target: kg,
    valueOf: (stats) => stats.bestLiftKg[lift],
    formatProgress: kilos,
  })
}

const STRENGTH: StatAchievement[] = [
  bodyweightLift('bench', 1, 'rare'),
  bodyweightLift('squat', 1.5, 'rare'),
  bodyweightLift('deadlift', 2, 'rare'),
  bodyweightLift('bench', 1.5, 'epic'),
  bodyweightLift('squat', 2, 'epic'),
  bodyweightLift('deadlift', 2.5, 'epic'),
  club('bench', 100),
  club('squat', 140),
  club('deadlift', 180),
  single('club-total-500', {
    short: '500',
    tier: 'epic',
    series: 'strengthClubs',
    tip: 'clubTotal',
    target: 500,
    valueOf: (stats) => BIG_LIFTS.reduce((sum, lift) => sum + stats.bestLiftKg[lift], 0),
    formatProgress: kilos,
  }),
]

const HABITS: StatAchievement[] = [
  single('habit-early-bird', { short: 'AM', tier: 'uncommon', series: 'habits', tip: 'startTime', target: 10, valueOf: (stats) => stats.earlyBirds }),
  single('habit-night-owl', { short: 'PM', tier: 'uncommon', series: 'habits', tip: 'startTime', target: 10, valueOf: (stats) => stats.nightOwls }),
  single('habit-double-day', { short: '2×', tier: 'uncommon', series: 'habits', tip: 'doubleDay', target: 1, valueOf: (stats) => stats.doubleDays }),
  single('habit-comeback', { short: 'CB', tier: 'uncommon', series: 'habits', tip: 'comeback', target: 1, valueOf: (stats) => stats.comebacks }),
  single('habit-full-week', { short: 'All', tier: 'uncommon', series: 'habits', tip: 'fullWeek', target: 1, valueOf: (stats) => stats.fullWeeks }),
  single('first-timed-set', { short: 'T', tier: 'common', series: 'gettingStarted', tip: 'timedSet', target: 1, valueOf: (stats) => stats.timedSets }),
]

const bodyweightDates = (sources: EventSources): number[] =>
  sources.journal.filter((entry) => entry.bodyweightKg !== undefined).map((entry) => dateKeyToTime(entry.date))

const EVENTS: EventAchievement[] = [
  event('first-template', {
    short: 'TPL', tier: 'common', series: 'gettingStarted', tip: 'template', target: 1,
    eventDates: (sources) => sources.templates.filter((template) => !template.isDefault).map((template) => template.updatedAt),
  }),
  event('first-custom-exercise', {
    short: 'NEW', tier: 'common', series: 'gettingStarted', tip: 'customExercise', target: 1,
    eventDates: (sources) => sources.exercises.filter((exercise) => exercise.isCustom).map(() => undefined),
  }),
  event('first-journal', {
    short: 'J', tier: 'common', series: 'gettingStarted', tip: 'journal', target: 1,
    eventDates: (sources) => sources.journal.filter((entry) => entry.notes.trim() !== '').map((entry) => dateKeyToTime(entry.date)),
  }),
  event('bodyweight-1', { short: 'BW', tier: 'common', series: 'body', tip: 'journal', target: 1, eventDates: bodyweightDates }),
  event('bodyweight-7', { short: 'BW7', tier: 'common', series: 'body', tip: 'weighIn', target: 7, eventDates: bodyweightDates }),
  event('bodyweight-30', { short: 'BW30', tier: 'uncommon', series: 'body', tip: 'weighIn', target: 30, eventDates: bodyweightDates }),
]

export const ACHIEVEMENTS: Achievement[] = [...LADDERS, ...STRENGTH, ...HABITS, ...EVENTS]

export function dateKeyToTime(dateKey: string): number {
  const [year, month, day] = dateKey.split('-').map(Number)
  return new Date(year, month - 1, day, 12).getTime()
}

export function seriesSteps(achievement: Achievement): string {
  return ACHIEVEMENTS.filter((other) => other.series === achievement.series)
    .map((other) => other.name)
    .join(' · ')
}
