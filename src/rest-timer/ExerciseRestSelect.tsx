import { Timer, TimerOff } from 'lucide-react'
import { db } from '@/db/db'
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

export function ExerciseRestSelect({ exerciseId, exerciseName, customSec, defaultSec }: ExerciseRestSelectProps) {
  const isOff = customSec === REST_OFF
  const shownSec = customSec ?? defaultSec

  function handleChange(value: string) {
    void setExerciseRest(db, exerciseId, value === DEFAULT_VALUE ? undefined : Number(value))
  }

  return (
    <label
      className={cn(
        'relative flex h-11 items-center gap-1 rounded-full px-2 text-sm tabular-nums',
        customSec === undefined ? 'text-muted-foreground' : 'text-primary',
      )}
    >
      {isOff ? <TimerOff aria-hidden="true" className="size-4" /> : <Timer aria-hidden="true" className="size-4" />}
      <span aria-hidden="true">{isOff ? 'Off' : formatDuration(shownSec)}</span>
      <select
        aria-label={`Rest after ${exerciseName}`}
        value={customSec ?? DEFAULT_VALUE}
        onChange={(event) => handleChange(event.target.value)}
        className="absolute inset-0 cursor-pointer opacity-0"
      >
        <option value={DEFAULT_VALUE}>Default ({formatDuration(defaultSec)})</option>
        <option value={REST_OFF}>No rest timer</option>
        {REST_OPTIONS.map((option) => (
          <option key={option} value={option}>
            {formatDuration(option)}
          </option>
        ))}
      </select>
    </label>
  )
}
