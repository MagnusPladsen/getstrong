import { Play } from 'lucide-react'
import { useState } from 'react'
import { MuscleLegend, MuscleMap } from '@/finish/MuscleMap'
import { SlideFrame } from '@/finish/StorySlides'
import { StoryPlayer } from '@/finish/WorkoutStory'
import { formatDurationMinutes, formatVolume } from '@/history/format-session'
import { intlLocale, t } from '@/i18n/translate'
import type { WeightUnit } from '@/lib/units'
import { cn } from '@/lib/utils'
import { formatMuscleLabel } from '@/exercises/muscles'
import type { WeekRecap } from './week-recap'
import { weekdayLetters } from './xp-format'

/** Which week the recap covers: Profile shows this one, Home looks back at the last. */
export type RecapWeek = 'this' | 'last'

const TOP_MUSCLES = 5

function weekLabel(week: RecapWeek): string {
  return week === 'this' ? t('profile.recap.thisWeek') : t('profile.recap.lastWeek')
}

function weekSlideTitle(left: number, week: RecapWeek): string {
  if (left === 0) return t('profile.recap.goalDone')
  return week === 'this' ? t('profile.recap.moreToGoal', { count: left }) : t('profile.recap.everyCounted')
}

function xpText(xp: number): string {
  return `+${xp.toLocaleString(intlLocale())} XP`
}

function WeekSlide({ recap, week }: { recap: WeekRecap; week: RecapWeek }) {
  const left = Math.max(0, recap.weeklyGoal - recap.workouts)
  const letters = weekdayLetters()
  return (
    <SlideFrame kicker={weekLabel(week)} title={weekSlideTitle(left, week)}>
      <p className="text-center text-lg font-semibold">
        {t('profile.recap.ofGoal', { done: recap.workouts, count: recap.weeklyGoal })}
      </p>
      <ol aria-label={t('profile.recap.daysTrained')} className="flex justify-center gap-2">
        {recap.trainedDays.map((isTrained, day) => (
          <li
            key={`day-${day}`}
            className={cn('flex size-10 items-center justify-center rounded-full text-sm font-bold', isTrained ? 'bg-primary text-primary-foreground' : 'bg-card text-muted-foreground')}
          >
            {letters[day]}
          </li>
        ))}
      </ol>
    </SlideFrame>
  )
}

function TotalsSlide({ recap, unit }: { recap: WeekRecap; unit: WeightUnit }) {
  const tiles = [
    { label: t('profile.recap.time'), value: formatDurationMinutes(recap.durationMs) },
    { label: t('profile.recap.volume'), value: formatVolume(recap.volumeKg, unit) },
    { label: t('profile.recap.sets'), value: recap.sets.toLocaleString(intlLocale()) },
    { label: t('profile.recap.records'), value: recap.records.toLocaleString(intlLocale()) },
  ]
  return (
    <SlideFrame kicker={t('profile.recap.totalsKicker')} title={t('profile.recap.totalsTitle')}>
      <ul className="grid grid-cols-2 gap-2">
        {tiles.map((tile) => (
          <li key={tile.label} className="flex flex-col gap-1 rounded-2xl bg-card p-4">
            <span className="text-xs font-bold uppercase tracking-widest text-muted-foreground">{tile.label}</span>
            <span className="font-display text-2xl font-bold">{tile.value}</span>
          </li>
        ))}
      </ul>
    </SlideFrame>
  )
}

function XpSlide({ recap }: { recap: WeekRecap }) {
  return (
    <SlideFrame kicker={t('profile.recap.xpKicker')} title={xpText(recap.xp)}>
      <p className="text-center text-muted-foreground">
        {t('profile.recap.fromWorkouts', { count: recap.workouts })}
        {recap.records > 0 ? ` ${t('profile.recap.andRecords', { count: recap.records })}` : ''}.
      </p>
    </SlideFrame>
  )
}

function MusclesSlide({ recap }: { recap: WeekRecap }) {
  return (
    <SlideFrame kicker={t('profile.recap.musclesKicker')} title={t('profile.recap.musclesTitle')}>
      <MuscleMap counts={recap.muscles} className="flex min-h-0 flex-1 items-center justify-center gap-4" />
      <MuscleLegend />
      <ul className="flex flex-wrap justify-center gap-2">
        {recap.muscles.slice(0, TOP_MUSCLES).map((entry) => (
          <li key={entry.muscle} className="rounded-full bg-card px-3 py-1 text-sm">
            {formatMuscleLabel(entry.muscle)} · <span className="font-bold">{entry.sets}</span> {t('profile.recap.setWord', { count: entry.sets })}
          </li>
        ))}
      </ul>
    </SlideFrame>
  )
}

function weekSlides(recap: WeekRecap, unit: WeightUnit, week: RecapWeek) {
  const slides = [
    { key: 'week', view: <WeekSlide recap={recap} week={week} /> },
    { key: 'totals', view: <TotalsSlide recap={recap} unit={unit} /> },
    { key: 'xp', view: <XpSlide recap={recap} /> },
  ]
  if (recap.muscles.length > 0) slides.push({ key: 'muscles', view: <MusclesSlide recap={recap} /> })
  return slides
}

interface WeekRecapCardProps {
  recap: WeekRecap
  unit: WeightUnit
  week?: RecapWeek
  /** Extra detail after the totals, such as high-fives from friends. */
  note?: string
}

/** A card that sums up a week and plays it as a story. */
export function WeekRecapCard({ recap, unit, week = 'this', note }: WeekRecapCardProps) {
  const [isPlaying, setIsPlaying] = useState(false)
  if (recap.workouts === 0) return null
  const slides = weekSlides(recap, unit, week)
  const title = week === 'this' ? t('profile.recap.title') : t('profile.recap.lastTitle')
  const summary = [t('profile.recap.workouts', { count: recap.workouts }), xpText(recap.xp), note].filter(Boolean).join(' · ')
  return (
    <>
      <button
        type="button"
        aria-label={week === 'this' ? t('profile.recap.watch', { summary }) : t('profile.recap.watchLast', { summary })}
        onClick={() => setIsPlaying(true)}
        className="flex items-center gap-3 rounded-2xl bg-card p-4 text-left hover:bg-secondary"
      >
        <span aria-hidden="true" className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
          <Play className="size-5" />
        </span>
        <span className="flex flex-1 flex-col">
          <span className="font-semibold">{title}</span>
          <span className="text-sm text-muted-foreground">{summary}</span>
        </span>
      </button>
      {isPlaying && (
        <StoryPlayer
          label={title}
          caption={weekLabel(week)}
          slideKeys={slides.map((slide) => slide.key)}
          renderSlide={(index) => slides[index].view}
          startIndex={0}
          onClose={() => setIsPlaying(false)}
        />
      )}
    </>
  )
}
