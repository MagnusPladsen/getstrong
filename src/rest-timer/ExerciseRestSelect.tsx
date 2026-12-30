import { Timer, TimerOff } from 'lucide-react'
import { db } from '@/db/db'
import { t } from '@/i18n/translate'
import { formatDuration } from '@/lib/parse-number'
import { cn } from '@/lib/utils'
import { REST_OFF, REST_OPTIONS, setExerciseRest } from './rest-options'

const DEFAULT_VALUE = 'default'

interface ExerciseRestSelectProps {
  exerciseId: string
  exerciseName: string
  customSec?: number
  defaultSec: number
}

/** A chip with the rest time after each set of this exercise. Tap it to pick another time, the app default or no timer. */
export function ExerciseRestSelect({ exerciseId, exerciseName, customSec, defaultSec }: ExerciseRestSelectProps) {
  const isOff = customSec === REST_OFF
  const shownSec = customSec ?? defaultSec

  function handleChange(value: string) {
    void setExerciseRest(db, exerciseId, value === DEFAULT_VALUE ? undefined : Number(value))
  }

  return (
    <label
      className={cn(
        'relative flex h-10 shrink-0 items-center gap-1.5 rounded-full border border-border bg-secondary px-2.5 text-sm font-medium tabular-nums whitespace-nowrap max-[359px]:px-2',
        customSec === undefined ? 'text-muted-foreground' : 'text-primary',
      )}
    >
      {isOff ? <TimerOff aria-hidden="true" className="size-4" /> : <Timer aria-hidden="true" className="size-4" />}
      <span aria-hidden="true">{isOff ? t('restTimer.exerciseRest.off') : formatDuration(shownSec)}</span>
      <select
        aria-label={t('restTimer.exerciseRest.label', { name: exerciseName })}
        value={customSec ?? DEFAULT_VALUE}
        onChange={(event) => handleChange(event.target.value)}
        className="absolute inset-x-0 -inset-y-0.5 cursor-pointer opacity-0"
      >
        <optgroup label={t('restTimer.exerciseRest.heading')}>
          <option value={DEFAULT_VALUE}>{t('restTimer.exerciseRest.default', { time: formatDuration(defaultSec) })}</option>
          <option value={REST_OFF}>{t('restTimer.exerciseRest.none')}</option>
          {REST_OPTIONS.map((option) => (
            <option key={option} value={option}>
              {formatDuration(option)}
            </option>
          ))}
        </optgroup>
      </select>
    </label>
  )
}
