import { Play, Square, Timer, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { SetEntry } from '@/db/types'
import { t } from '@/i18n/translate'
import { formatDuration } from '@/lib/parse-number'
import { playRestAlert, unlockRestAudio } from '@/rest-timer/rest-alert'
import { getSetKind } from './set-kind'

const TICK_MS = 250

interface SetTimerProps {
  exerciseName: string
  sets: SetEntry[]
  /** Saves the timed seconds on the set and marks it done. */
  onComplete: (setId: string, durationSec: number) => void
}

function useTicker(isRunning: boolean): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!isRunning) return
    const intervalId = setInterval(() => setNow(Date.now()), TICK_MS)
    return () => clearInterval(intervalId)
  }, [isRunning])
  return now
}

/**
 * Times the next open set of a timed exercise. Counts down from the set's planned
 * seconds and finishes it on zero; without a plan it counts up until stopped.
 */
export function SetTimer({ exerciseName, sets, onComplete }: SetTimerProps) {
  const nextSet = sets.find((set) => !set.done)
  const [startedAt, setStartedAt] = useState<number>()
  const now = useTicker(startedAt !== undefined)
  const elapsedSec = startedAt === undefined ? 0 : Math.max(0, Math.floor((now - startedAt) / 1000))
  const targetSec = nextSet?.durationSec
  const remainingSec = targetSec === undefined ? undefined : Math.max(0, targetSec - elapsedSec)
  const nextSetId = nextSet?.id

  useEffect(() => {
    if (startedAt === undefined || nextSetId === undefined || targetSec === undefined) return
    const timeoutId = setTimeout(() => {
      playRestAlert()
      setStartedAt(undefined)
      onComplete(nextSetId, targetSec)
    }, Math.max(0, startedAt + targetSec * 1000 - Date.now()))
    return () => clearTimeout(timeoutId)
  }, [startedAt, nextSetId, targetSec, onComplete])

  if (!nextSet) return null
  const isWarmup = getSetKind(nextSet) === 'warmup'
  const setNumber = nextSet.order + 1
  const setLabel = isWarmup ? t('session.setTimer.warmup') : t('session.setTimer.set', { number: setNumber })
  const shownSec = remainingSec ?? elapsedSec

  function handleStart() {
    unlockRestAudio()
    setStartedAt(Date.now())
  }

  function handleStop() {
    if (!nextSet) return
    setStartedAt(undefined)
    if (elapsedSec > 0) onComplete(nextSet.id, elapsedSec)
  }

  return (
    <div
      role="group"
      aria-label={t('session.setTimer.label', { name: exerciseName })}
      className="flex min-h-12 items-center gap-3 rounded-lg border border-border bg-background px-3"
    >
      <Timer aria-hidden="true" className="size-5 shrink-0 text-primary" />
      <span className="flex flex-1 flex-col">
        <span className="text-xs text-muted-foreground">
          {setLabel} · {targetSec === undefined ? t('session.setTimer.stopwatch') : t('session.setTimer.countdown', { time: formatDuration(targetSec) })}
        </span>
        <span aria-live="off" className="font-display text-xl font-bold tabular-nums">{formatDuration(shownSec)}</span>
      </span>
      {startedAt === undefined ? (
        <button
          type="button"
          onClick={handleStart}
          className="flex min-h-11 items-center gap-1.5 rounded-full bg-primary px-4 text-sm font-bold text-primary-foreground"
        >
          <Play aria-hidden="true" className="size-4" />
          {isWarmup ? t('session.setTimer.startWarmup') : t('session.setTimer.startSet', { number: setNumber })}
        </button>
      ) : (
        <>
          <button
            type="button"
            aria-label={t('session.setTimer.cancel')}
            onClick={() => setStartedAt(undefined)}
            className="flex size-11 items-center justify-center rounded-full text-muted-foreground"
          >
            <X aria-hidden="true" className="size-5" />
          </button>
          <button
            type="button"
            onClick={handleStop}
            className="flex min-h-11 items-center gap-1.5 rounded-full border border-primary px-4 text-sm font-bold text-primary"
          >
            <Square aria-hidden="true" className="size-4" />
            {t('session.setTimer.done')}
          </button>
        </>
      )}
    </div>
  )
}
