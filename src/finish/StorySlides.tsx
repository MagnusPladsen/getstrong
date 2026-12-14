import { Flame, Target, TrendingUp, Trophy } from 'lucide-react'
import type { ReactNode } from 'react'
import type { Muscle } from '@/db/types'
import { formatMuscleLabel } from '@/exercises/muscles'
import { formatDurationMinutes, formatVolume } from '@/history/format-session'
import { t } from '@/i18n/translate'
import type { WeightUnit } from '@/lib/units'
import { workoutDisplayName } from '@/templates/template-display-name'
import { cn } from '@/lib/utils'
import { AchievementBadge } from '@/profile/xp-parts'
import { formatPrevious } from '@/session/prefill'
import { TIER_INFO } from '@/xp/achievements'
import { RANKS, rankForLevel } from '@/xp/levels'
import type { FinishData } from './finish-data'
import { MuscleLegend, MuscleMap } from './MuscleMap'
import { levelsOf, percentChange, type StorySlide } from './story-slides'

const TOP_MUSCLES = 5

function signed(value: number): string {
  return `${value > 0 ? '+' : ''}${value}%`
}

export function SlideFrame({ kicker, title, children }: { kicker: string; title: string; children: ReactNode }) {
  return (
    <div className="flex h-full flex-col gap-5">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-primary">{kicker}</p>
        <h2 className="mt-1 font-display text-3xl font-bold leading-tight">{title}</h2>
      </div>
      {children}
    </div>
  )
}

function RecordsSlide({ data, unit }: { data: FinishData; unit: WeightUnit }) {
  const { records } = data.workoutXp
  const legendary = TIER_INFO.legendary
  return (
    <SlideFrame kicker={t('finish.story.records.kicker')} title={t('finish.story.records.title', { count: records.length })}>
      <ul className="flex flex-col gap-2">
        {records.map((record) => (
          <li key={record.exercise.id} className="flex items-center gap-3 rounded-2xl bg-card p-4">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl" style={{ background: legendary.ink, color: legendary.fill }}>
              <Trophy aria-hidden="true" className="size-5" />
            </span>
            <span className="flex-1 font-semibold">{record.exercise.name}</span>
            <span className="font-display text-lg font-bold">{formatPrevious(record.bestSet, record.exercise.setType, unit)}</span>
          </li>
        ))}
      </ul>
    </SlideFrame>
  )
}

function LevelSlide({ data }: { data: FinishData }) {
  const levels = levelsOf(data)
  const isLevelUp = levels.after > levels.before
  const nextRank = RANKS.find((rank) => rank.fromLevel > levels.after)
  return (
    <SlideFrame
      kicker={isLevelUp ? t('finish.story.level.kickerUp') : t('finish.story.level.kickerAchievements')}
      title={isLevelUp ? t('finish.story.level.titleUp', { level: levels.after }) : t('finish.story.level.titleAchievement')}
    >
      {isLevelUp && (
        <div className="flex flex-col items-center gap-2 py-4 text-center">
          <span className="flex size-32 items-center justify-center rounded-full bg-primary font-display text-6xl font-bold text-primary-foreground motion-safe:animate-[gs-pop_600ms_ease-out]">
            {levels.after}
          </span>
          <p className="text-muted-foreground">
            {rankForLevel(levels.after).name}
            {nextRank && ` · ${t('finish.story.level.toRank', { count: nextRank.fromLevel - levels.after, rank: nextRank.name })}`}
          </p>
        </div>
      )}
      <ul className="flex flex-col gap-2">
        {data.achievements.map((state) => (
          <li key={state.achievement.id} className="flex items-center gap-3 rounded-2xl bg-card p-3">
            <AchievementBadge state={state} size="sm" />
            <span className="flex flex-1 flex-col">
              <span className="font-semibold">{state.achievement.name}</span>
              <span className="text-xs text-muted-foreground">{state.achievement.description}</span>
            </span>
            <span className="text-sm font-bold text-primary">+{TIER_INFO[state.achievement.tier].xp}</span>
          </li>
        ))}
      </ul>
    </SlideFrame>
  )
}

function CompareRow({ label, now, before, format }: { label: string; now: number; before: number; format: (value: number) => string }) {
  const change = percentChange(now, before)
  return (
    <li className="flex items-center justify-between gap-3 rounded-2xl bg-card p-4">
      <span className="flex flex-col">
        <span className="text-xs text-muted-foreground">{label}</span>
        <span className="font-display text-2xl font-bold">{format(now)}</span>
        <span className="text-xs text-muted-foreground">{t('finish.story.beatLast.was', { value: format(before) })}</span>
      </span>
      {change !== undefined && (
        <span className={cn('font-display text-xl font-bold', change > 0 ? 'text-primary' : 'text-muted-foreground')}>{signed(change)}</span>
      )}
    </li>
  )
}

function beatLastTitle(change: number | undefined): string {
  if (change === undefined) return t('finish.story.beatLast.compared')
  if (change > 0) return t('finish.story.beatLast.more', { change: signed(change) })
  return change === 0 ? t('finish.story.beatLast.same') : t('finish.story.beatLast.lighter')
}

function BeatLastSlide({ data, unit }: { data: FinishData; unit: WeightUnit }) {
  const { previous, totals } = data
  if (!previous) return null
  const change = percentChange(totals.volumeKg, previous.volumeKg)
  return (
    <SlideFrame kicker={t('finish.story.beatLast.kicker', { name: workoutDisplayName(data.session) })} title={beatLastTitle(change)}>
      <TrendingUp aria-hidden="true" className="size-10 text-primary" />
      <ul className="flex flex-col gap-2">
        <CompareRow label={t('finish.stats.volume')} now={totals.volumeKg} before={previous.volumeKg} format={(value) => formatVolume(value, unit)} />
        <CompareRow label={t('finish.stats.sets')} now={totals.sets} before={previous.sets} format={(value) => `${value}`} />
        <CompareRow label={t('finish.stats.time')} now={totals.durationMs} before={previous.durationMs} format={formatDurationMinutes} />
      </ul>
    </SlideFrame>
  )
}

function StreakSlide({ data }: { data: FinishData }) {
  const { weekStreak, dayStreak } = data.workoutXp
  const isWeeks = weekStreak > 0
  const value = isWeeks ? weekStreak : dayStreak
  return (
    <SlideFrame kicker={t('finish.story.streak.kicker')} title={t('finish.story.streak.title')}>
      <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center">
        <Flame aria-hidden="true" className="size-20 fill-primary text-primary motion-safe:animate-pulse" />
        <p className="font-display text-7xl font-bold leading-none">{value}</p>
        <p className="text-lg font-semibold">{isWeeks ? t('finish.story.streak.weeks', { count: value }) : t('finish.story.streak.days', { count: value })}</p>
        {isWeeks && dayStreak >= 2 && <p className="text-muted-foreground">{t('finish.story.streak.alsoDays', { count: dayStreak })}</p>}
      </div>
    </SlideFrame>
  )
}

function GoalsSlide({ data, unit }: { data: FinishData; unit: WeightUnit }) {
  const left = Math.max(0, data.weeklyGoal - data.weekWorkouts)
  const fraction = Math.min(1, data.weekWorkouts / data.weeklyGoal)
  return (
    <SlideFrame kicker={t('finish.story.goals.kicker')} title={left === 0 ? t('finish.story.goals.done') : t('finish.story.goals.left', { count: left })}>
      <div className="flex flex-col gap-2 rounded-2xl bg-card p-4">
        <p className="flex items-center gap-2 font-semibold">
          <Target aria-hidden="true" className="size-5 text-primary" />
          {t('finish.story.goals.progress', { done: data.weekWorkouts, count: data.weeklyGoal })}
        </p>
        <div aria-hidden="true" className="h-2.5 overflow-hidden rounded-full bg-muted">
          <div className="h-full rounded-full bg-primary" style={{ width: `${Math.round(fraction * 100)}%` }} />
        </div>
      </div>
      {data.average && (
        <ul className="flex flex-col gap-2">
          <CompareRow label={t('finish.story.goals.timeVsAverage')} now={data.totals.durationMs} before={data.average.durationMs} format={formatDurationMinutes} />
          <CompareRow label={t('finish.story.goals.volumeVsAverage')} now={data.totals.volumeKg} before={data.average.volumeKg} format={(value) => formatVolume(value, unit)} />
        </ul>
      )}
    </SlideFrame>
  )
}

function MusclesSlide({ data }: { data: FinishData }) {
  const top = data.muscles.slice(0, TOP_MUSCLES)
  return (
    <SlideFrame kicker={t('finish.story.muscles.kicker')} title={t('finish.story.muscles.title')}>
      <MuscleMap counts={data.muscles} className="flex min-h-0 flex-1 items-center justify-center gap-4" />
      <MuscleLegend />
      <ul className="flex flex-wrap justify-center gap-2">
        {top.map((entry) => (
          <li key={entry.muscle} className="rounded-full bg-card px-3 py-1 text-sm">
            {formatMuscleLabel(entry.muscle as Muscle)} · {t('finish.muscles.sets', { count: Math.round(entry.sets * 10) / 10 })}
          </li>
        ))}
      </ul>
    </SlideFrame>
  )
}

export function StorySlideView({ slide, data, unit }: { slide: StorySlide; data: FinishData; unit: WeightUnit }) {
  switch (slide) {
    case 'records':
      return <RecordsSlide data={data} unit={unit} />
    case 'level':
      return <LevelSlide data={data} />
    case 'beatLast':
      return <BeatLastSlide data={data} unit={unit} />
    case 'streak':
      return <StreakSlide data={data} />
    case 'goals':
      return <GoalsSlide data={data} unit={unit} />
    case 'muscles':
      return <MusclesSlide data={data} />
  }
}
