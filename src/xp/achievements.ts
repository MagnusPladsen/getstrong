import type { Exercise, JournalEntry, Template } from '@/db/types'

export const TIERS = ['common', 'uncommon', 'rare', 'epic', 'legendary'] as const
export type Tier = (typeof TIERS)[number]

export const TIER_INFO: Record<Tier, { label: string; xp: number; fill: string; ink: string }> = {
  common: { label: 'Common', xp: 50, fill: '#E5E5E5', ink: '#171717' },
  uncommon: { label: 'Uncommon', xp: 150, fill: '#A3E635', ink: '#1A2E05' },
  rare: { label: 'Rare', xp: 400, fill: '#38BDF8', ink: '#082F49' },
  epic: { label: 'Epic', xp: 1000, fill: '#C084FC', ink: '#3B0764' },
  legendary: { label: 'Legendary', xp: 2500, fill: '#FACC15', ink: '#422006' },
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

interface AchievementBase {
  id: string
  short: string
  name: string
  description: string
  tier: Tier
  series: string
  tip: string
  target: number
  formatProgress: (value: number) => string
}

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

type Step = [target: number, tier: Tier]

interface Ladder {
  series: string
  steps: Step[]
  short: (target: number) => string
  name: (target: number) => string
  description: (target: number) => string
  tip: string
  valueOf: (stats: TrainingStats) => number
  formatProgress?: (value: number) => string
}

const count = (value: number) => Math.floor(value).toLocaleString('en-US')

function ladder(prefix: string, spec: Ladder): StatAchievement[] {
  return spec.steps.map(([target, tier]) => ({
    kind: 'stat',
    id: `${prefix}-${target}`,
    short: spec.short(target),
    name: spec.name(target),
    description: spec.description(target),
    tier,
    series: spec.series,
    tip: spec.tip,
    target,
    valueOf: spec.valueOf,
    formatProgress: spec.formatProgress ?? count,
  }))
}

function single(id: string, spec: Omit<StatAchievement, 'kind' | 'id' | 'formatProgress'> & { formatProgress?: (value: number) => string }): StatAchievement {
  return { kind: 'stat', id, formatProgress: count, ...spec }
}

function event(id: string, spec: Omit<EventAchievement, 'kind' | 'id' | 'formatProgress'>): EventAchievement {
  return { kind: 'event', id, formatProgress: count, ...spec }
}

const tonnes = (kg: number) => `${(kg / 1000).toLocaleString('en-US', { maximumFractionDigits: 1 })} t`
const hours = (minutes: number) => `${Math.floor(minutes / 60).toLocaleString('en-US')} h`
const ratio = (value: number) => `${value.toLocaleString('en-US', { maximumFractionDigits: 2 })}×`
const kilos = (value: number) => `${value.toLocaleString('en-US', { maximumFractionDigits: 1 })} kg`

const LADDERS: StatAchievement[] = [
  ...ladder('workouts', {
    series: 'Workouts finished',
    steps: [[1, 'common'], [5, 'common'], [10, 'common'], [25, 'uncommon'], [50, 'rare'], [100, 'rare'], [250, 'epic'], [500, 'legendary'], [1000, 'legendary']],
    short: (n) => (n >= 1000 ? `${n / 1000}k` : `${n}`),
    name: (n) => (n === 1 ? 'First workout' : `${n.toLocaleString('en-US')} workouts`),
    description: (n) => (n === 1 ? 'Finish your first workout.' : `Finish ${n.toLocaleString('en-US')} workouts.`),
    tip: 'A workout counts once it has at least 3 completed sets.',
    valueOf: (stats) => stats.workouts,
  }),
  ...ladder('sets', {
    series: 'Sets completed',
    steps: [[50, 'common'], [100, 'common'], [500, 'uncommon'], [1000, 'rare'], [2500, 'rare'], [5000, 'epic'], [10000, 'legendary'], [25000, 'legendary']],
    short: (n) => (n >= 1000 ? `${n / 1000}k` : `${n}`),
    name: (n) => `${n.toLocaleString('en-US')} sets`,
    description: (n) => `Complete ${n.toLocaleString('en-US')} working sets.`,
    tip: 'Warm-up sets don’t count here.',
    valueOf: (stats) => stats.sets,
  }),
  ...ladder('lifted', {
    series: 'Total lifted',
    steps: [[1, 'common'], [5, 'common'], [10, 'uncommon'], [25, 'rare'], [50, 'rare'], [100, 'epic'], [250, 'epic'], [500, 'legendary'], [1000, 'legendary']],
    short: (n) => `${n}t`,
    name: (n) => `${n.toLocaleString('en-US')} ${n === 1 ? 'tonne' : 'tonnes'}`,
    description: (n) => `Lift ${n.toLocaleString('en-US')} ${n === 1 ? 'tonne' : 'tonnes'} in total.`,
    tip: 'Volume is weight × reps of every completed working set.',
    valueOf: (stats) => stats.volumeKg / 1000,
    formatProgress: (value) => tonnes(value * 1000),
  }),
  ...ladder('records', {
    series: 'Personal records',
    steps: [[1, 'common'], [5, 'common'], [10, 'uncommon'], [25, 'rare'], [50, 'epic'], [100, 'epic'], [250, 'legendary']],
    short: (n) => (n === 1 ? 'PR' : `${n}PR`),
    name: (n) => (n === 1 ? 'First record' : `${n} records`),
    description: (n) => (n === 1 ? 'Beat a personal record.' : `Set ${n} personal records.`),
    tip: 'Add a little weight or one more rep than your best.',
    valueOf: (stats) => stats.records,
  }),
  ...ladder('week-streak', {
    series: 'Weekly goal streak',
    steps: [[1, 'common'], [2, 'common'], [4, 'uncommon'], [8, 'rare'], [12, 'rare'], [26, 'epic'], [52, 'legendary'], [104, 'legendary']],
    short: (n) => `${n}wk`,
    name: (n) => (n === 1 ? 'First full week' : n === 52 ? 'A year strong' : `${n}-week streak`),
    description: (n) => (n === 1 ? 'Hit your weekly goal.' : `Hit your weekly goal ${n} weeks in a row.`),
    tip: 'Your weekly goal is set in Settings. Plan light weeks instead of skipping.',
    valueOf: (stats) => stats.bestWeekStreak,
  }),
  ...ladder('day-streak', {
    series: 'Day streak',
    steps: [[3, 'common'], [5, 'common'], [7, 'uncommon'], [14, 'rare'], [30, 'epic']],
    short: (n) => `${n}d`,
    name: (n) => `${n}-day streak`,
    description: (n) => `Keep a day streak going for ${n} training days.`,
    tip: 'Up to 2 rest days in a row keep the streak alive.',
    valueOf: (stats) => stats.bestDayStreak,
  }),
  ...ladder('variety', {
    series: 'Exercise variety',
    steps: [[5, 'common'], [10, 'common'], [25, 'uncommon'], [50, 'rare'], [100, 'epic']],
    short: (n) => `${n}ex`,
    name: (n) => `${n} exercises`,
    description: (n) => `Train ${n} different exercises.`,
    tip: 'Swap an exercise for a variation now and then.',
    valueOf: (stats) => stats.distinctExercises,
  }),
  ...ladder('time', {
    series: 'Time trained',
    steps: [[10, 'common'], [50, 'uncommon'], [100, 'rare'], [500, 'epic']],
    short: (n) => `${n}h`,
    name: (n) => `${n} hours`,
    description: (n) => `Train for ${n} hours in total.`,
    tip: 'Every finished workout adds its duration.',
    valueOf: (stats) => stats.minutes / 60,
    formatProgress: (value) => hours(value * 60),
  }),
]

function bodyweightLift(lift: BigLift, times: number, tier: Tier, label: string): StatAchievement {
  return single(`bw-${lift}-${times}`, {
    short: `${times}×`,
    name: `${label} ${times}× bodyweight`,
    description: `${label} ${times} times your bodyweight for at least one rep.`,
    tier,
    series: 'Strength vs bodyweight',
    tip: 'Log your bodyweight in the journal so it can be checked.',
    target: times,
    valueOf: (stats) => stats.bestLiftRatio[lift],
    formatProgress: ratio,
  })
}

function club(lift: BigLift, kg: number, label: string): StatAchievement {
  return single(`club-${lift}-${kg}`, {
    short: `${kg}`,
    name: `${kg} kg ${label.toLowerCase()}`,
    description: `${label} ${kg} kg for at least one rep.`,
    tier: 'rare',
    series: 'Strength clubs',
    tip: `Counts the barbell ${label.toLowerCase()}.`,
    target: kg,
    valueOf: (stats) => stats.bestLiftKg[lift],
    formatProgress: kilos,
  })
}

const STRENGTH: StatAchievement[] = [
  bodyweightLift('bench', 1, 'rare', 'Bench'),
  bodyweightLift('squat', 1.5, 'rare', 'Squat'),
  bodyweightLift('deadlift', 2, 'rare', 'Deadlift'),
  bodyweightLift('bench', 1.5, 'epic', 'Bench'),
  bodyweightLift('squat', 2, 'epic', 'Squat'),
  bodyweightLift('deadlift', 2.5, 'epic', 'Deadlift'),
  club('bench', 100, 'Bench'),
  club('squat', 140, 'Squat'),
  club('deadlift', 180, 'Deadlift'),
  single('club-total-500', {
    short: '500',
    name: '500 kg total',
    description: 'Best bench, squat and deadlift add up to 500 kg.',
    tier: 'epic',
    series: 'Strength clubs',
    tip: 'Uses your heaviest set of each barbell lift.',
    target: 500,
    valueOf: (stats) => BIG_LIFTS.reduce((sum, lift) => sum + stats.bestLiftKg[lift], 0),
    formatProgress: kilos,
  }),
]

const HABITS: StatAchievement[] = [
  single('habit-early-bird', { short: 'AM', name: 'Early bird', description: 'Start 10 workouts before 07:00.', tier: 'uncommon', series: 'Habits', tip: 'The start time of the workout counts.', target: 10, valueOf: (stats) => stats.earlyBirds }),
  single('habit-night-owl', { short: 'PM', name: 'Night owl', description: 'Start 10 workouts after 21:00.', tier: 'uncommon', series: 'Habits', tip: 'The start time of the workout counts.', target: 10, valueOf: (stats) => stats.nightOwls }),
  single('habit-double-day', { short: '2×', name: 'Double day', description: 'Finish two workouts on the same day.', tier: 'uncommon', series: 'Habits', tip: 'Morning lift, evening cardio counts.', target: 1, valueOf: (stats) => stats.doubleDays }),
  single('habit-comeback', { short: 'CB', name: 'Comeback', description: 'Train again after 14 or more days off.', tier: 'uncommon', series: 'Habits', tip: 'Breaks happen. Coming back is what counts.', target: 1, valueOf: (stats) => stats.comebacks }),
  single('habit-full-week', { short: 'All', name: 'Whole body week', description: 'Train chest, back, shoulders, arms, legs and core in one week.', tier: 'uncommon', series: 'Habits', tip: 'Weeks run Monday to Sunday.', target: 1, valueOf: (stats) => stats.fullWeeks }),
  single('first-timed-set', { short: 'T', name: 'On the clock', description: 'Complete a timed set.', tier: 'common', series: 'Getting started', tip: 'Planks and cardio are timed exercises.', target: 1, valueOf: (stats) => stats.timedSets }),
]

const bodyweightDates = (sources: EventSources) =>
  sources.journal.filter((entry) => entry.bodyweightKg !== undefined).map((entry) => dateKeyToTime(entry.date))

const EVENTS: EventAchievement[] = [
  event('first-template', {
    short: 'TPL', name: 'Make it yours', description: 'Create your own template.', tier: 'common', series: 'Getting started', tip: 'Profile › Templates › New template.', target: 1,
    eventDates: (sources) => sources.templates.filter((template) => !template.isDefault).map((template) => template.updatedAt),
  }),
  event('first-custom-exercise', {
    short: 'NEW', name: 'Inventor', description: 'Add a custom exercise.', tier: 'common', series: 'Getting started', tip: 'Exercises › Add exercise.', target: 1,
    eventDates: (sources) => sources.exercises.filter((exercise) => exercise.isCustom).map(() => undefined),
  }),
  event('first-journal', {
    short: 'J', name: 'Dear diary', description: 'Write a journal note.', tier: 'common', series: 'Getting started', tip: 'Profile › Journal.', target: 1,
    eventDates: (sources) => sources.journal.filter((entry) => entry.notes.trim() !== '').map((entry) => dateKeyToTime(entry.date)),
  }),
  event('bodyweight-1', { short: 'BW', name: 'On the scale', description: 'Log your bodyweight.', tier: 'common', series: 'Body', tip: 'Profile › Journal.', target: 1, eventDates: bodyweightDates }),
  event('bodyweight-7', { short: 'BW7', name: 'Weigh-in week', description: 'Log your bodyweight on 7 days.', tier: 'common', series: 'Body', tip: 'Same time of day gives the steadiest numbers.', target: 7, eventDates: bodyweightDates }),
  event('bodyweight-30', { short: 'BW30', name: 'Tracker', description: 'Log your bodyweight on 30 days.', tier: 'uncommon', series: 'Body', tip: 'Same time of day gives the steadiest numbers.', target: 30, eventDates: bodyweightDates }),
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
