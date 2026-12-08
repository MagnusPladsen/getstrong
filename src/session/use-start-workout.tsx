import { useState, type ReactNode } from 'react'
import { db } from '@/db/db'
import { JOG_WARMUP_EXERCISE_ID } from '@/exercises/default-templates'
import ExercisePicker from './ExercisePicker'
import { startSession, templateStartsWithCardio } from './session-repo'
import WarmupDialog from './WarmupDialog'

type Step = { kind: 'idle' } | { kind: 'asking'; templateId?: string } | { kind: 'picking'; templateId?: string }

export function useStartWorkout(onStarted?: () => void): { requestStart: (templateId?: string) => void; dialog: ReactNode } {
  const [step, setStep] = useState<Step>({ kind: 'idle' })

  async function start(templateId: string | undefined, warmupExerciseId?: string) {
    setStep({ kind: 'idle' })
    await startSession(db, { templateId, warmupExerciseId })
    onStarted?.()
  }

  async function requestStart(templateId?: string) {
    if (templateId && (await templateStartsWithCardio(db, templateId))) return start(templateId)
    setStep({ kind: 'asking', templateId })
  }

  const dialog =
    step.kind === 'asking' ? (
      <WarmupDialog
        onJog={() => void start(step.templateId, JOG_WARMUP_EXERCISE_ID)}
        onOtherCardio={() => setStep({ kind: 'picking', templateId: step.templateId })}
        onSkip={() => void start(step.templateId)}
        onCancel={() => setStep({ kind: 'idle' })}
      />
    ) : step.kind === 'picking' ? (
      <ExercisePicker
        title="Pick a warm-up"
        initialGroup="cardio"
        onPick={(exercise) => void start(step.templateId, exercise.id)}
        onClose={() => setStep({ kind: 'asking', templateId: step.templateId })}
      />
    ) : null

  return { requestStart: (templateId) => void requestStart(templateId), dialog }
}
