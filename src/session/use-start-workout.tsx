import { useState, type ReactNode } from 'react'
import { db } from '@/db/db'
import { JOG_WARMUP_EXERCISE_ID } from '@/exercises/default-templates'
import { t } from '@/i18n/translate'
import TemplateSheet from '@/templates/TemplateSheet'
import ExercisePicker from './ExercisePicker'
import { startSession } from './session-repo'
import WarmupDialog from './WarmupDialog'

type Step = { kind: 'idle' } | { kind: 'previewing'; templateId: string } | { kind: 'asking' } | { kind: 'picking' }

interface StartWorkout {
  /** Starts a workout. Without a template it is an empty one, and the warm-up question comes first. */
  requestStart: (templateId?: string) => void
  openTemplate: (templateId: string) => void
  dialog: ReactNode
}

/**
 * Starting a workout from the chooser. An empty workout asks how to warm up as its last step. A template never asks:
 * it holds its own warm-up (the built-in ones start with a jog, and the editor offers to add one to your own).
 */
export function useStartWorkout(onStarted?: () => void): StartWorkout {
  const [step, setStep] = useState<Step>({ kind: 'idle' })

  async function start(templateId: string | undefined, warmupExerciseId?: string) {
    setStep({ kind: 'idle' })
    await startSession(db, { templateId, warmupExerciseId })
    onStarted?.()
  }

  function requestStart(templateId?: string) {
    if (templateId) return void start(templateId)
    setStep({ kind: 'asking' })
  }

  const dialog =
    step.kind === 'previewing' ? (
      <TemplateSheet
        templateId={step.templateId}
        onStart={() => void requestStart(step.templateId)}
        onClose={() => setStep({ kind: 'idle' })}
      />
    ) : step.kind === 'asking' ? (
      <WarmupDialog
        onJog={() => void start(undefined, JOG_WARMUP_EXERCISE_ID)}
        onOtherCardio={() => setStep({ kind: 'picking' })}
        onSkip={() => void start(undefined)}
        onCancel={() => setStep({ kind: 'idle' })}
      />
    ) : step.kind === 'picking' ? (
      <ExercisePicker
        title={t('session.warmup.pickTitle')}
        initialGroup="cardio"
        onPick={(exercise) => void start(undefined, exercise.id)}
        onClose={() => setStep({ kind: 'asking' })}
      />
    ) : null

  return {
    requestStart,
    openTemplate: (templateId) => setStep({ kind: 'previewing', templateId }),
    dialog,
  }
}
