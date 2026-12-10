import { Play } from 'lucide-react'
import { useState } from 'react'
import { MuscleLegend, MuscleMap } from '@/finish/MuscleMap'
import { SlideFrame } from '@/finish/StorySlides'
import { StoryPlayer } from '@/finish/WorkoutStory'
import { formatDurationMinutes, formatVolume } from '@/history/format-session'
import type { WeightUnit } from '@/lib/units'
import { cn } from '@/lib/utils'
import { formatMuscleLabel } from '@/exercises/muscles'
import type { WeekRecap } from './week-recap'

const DAY_LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S']

/** Which week the recap covers: Profile shows this one, Home looks back at the last. */
export type RecapWeek = 'this' | 'last'

const WEEK_LABEL: Record<RecapWeek, string> = { this: 'This week', last: 'Last week' }
const TOP_MUSCLES = 5

function plural(count: number, word: string): string {
  return `${count} ${word}${count === 1 ? '' : 's'}`
}

function weekSlideTitle(left: number, week: RecapWeek): string {
  if (left === 0) return 'Weekly goal done'
  return week === 'this' ? `${left} more to hit your goal` : 'Every workout counted'
}

function WeekSlide({ recap, week }: { recap: WeekRecap; week: RecapWeek }) {
  const left = Math.max(0, recap.weeklyGoal - recap.workouts)
  return (
    <SlideFrame kicker={WEEK_LABEL[week]} title={weekSlideTitle(left, week)}>
      <p className="text-center text-lg font-semibold">
        {recap.workouts} of {recap.weeklyGoal} workouts
      </p>
      <ol aria-label="Days trained" className="flex justify-center gap-2">
        {recap.trainedDays.map((isTrained, day) => (
          <li
            key={`day-${day}`}
            className={cn('flex size-10 items-center justify-center rounded-full text-sm font-bold', isTrained ? 'bg-primary text-primary-foreground' : 'bg-card text-muted-foreground')}
          >
            {DAY_LETTERS[day]}
          </li>
        ))}
      </ol>
    </SlideFrame>
  )
}

function TotalsSlide({ recap, unit }: { recap: WeekRecap; unit: WeightUnit }) {
  const tiles = [
    { label: 'Time', value: formatDurationMinutes(recap.durationMs) },
    { label: 'Volume', value: formatVolume(recap.volumeKg, unit) },
    { label: 'Sets', value: String(recap.sets) },
    { label: 'Records', value: String(recap.records) },
  ]
  return (
    <SlideFrame kicker="Totals" title="The work you put in">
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
    <SlideFrame kicker="XP" title={`+${recap.xp.toLocaleString('en-US')} XP`}>
      <p className="text-center text-muted-foreground">
        From {plural(recap.workouts, 'workout')}
        {recap.records > 0 ? ` and ${plural(recap.records, 'personal record')}` : ''}.
      </p>
    </SlideFrame>
  )
}

function MusclesSlide({ recap }: { recap: WeekRecap }) {
  return (
    <SlideFrame kicker="Muscles" title="What you trained">
      <MuscleMap counts={recap.muscles} className="flex min-h-0 flex-1 items-center justify-center gap-4" />
      <MuscleLegend />
      <ul className="flex flex-wrap justify-center gap-2">
        {recap.muscles.slice(0, TOP_MUSCLES).map((entry) => (
          <li key={entry.muscle} className="rounded-full bg-card px-3 py-1 text-sm">
            {formatMuscleLabel(entry.muscle)} · <span className="font-bold">{entry.sets}</span> {entry.sets === 1 ? 'set' : 'sets'}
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
  const title = week === 'this' ? 'Week recap' : 'Last week’s recap'
  const summary = [plural(recap.workouts, 'workout'), `+${recap.xp.toLocaleString('en-US')} XP`, note].filter(Boolean).join(' · ')
  return (
    <>
      <button
        type="button"
        aria-label={`Watch ${title.toLowerCase()}: ${summary}`}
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
          caption={WEEK_LABEL[week]}
          slideKeys={slides.map((slide) => slide.key)}
          renderSlide={(index) => slides[index].view}
          startIndex={0}
          onClose={() => setIsPlaying(false)}
        />
      )}
    </>
  )
}
