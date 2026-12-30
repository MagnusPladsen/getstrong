import { useState, type ReactNode } from 'react'
import { db } from '@/db/db'
import { JOG_WARMUP_EXERCISE_ID } from '@/exercises/default-templates'
import { t } from '@/i18n/translate'
import TemplateSheet from '@/templates/TemplateSheet'
import ExercisePicker from './ExercisePicker'
import { startSession, templateStartsWithCardio } from './session-repo'
import WarmupDialog from './WarmupDialog'

type Step =
  | { kind: 'idle' }
  | { kind: 'previewing'; templateId: string }
  | { kind: 'asking'; templateId?: string }
  | { kind: 'picking'; templateId?: string }

interface StartWorkout {
  requestStart: (templateId?: string) => void
  openTemplate: (templateId: string) => void
  dialog: ReactNode
}

export function useStartWorkout(onStarted?: () => void): StartWorkout {
  const [step, setStep] = useState<Step>({ kind: 'idle' })

  async function start(templateId: string | undefined, warmupExerciseId?: string) {
    setStep({ kind: 'idle' })
    await startSession(db, { templateId, warmupExerciseId })
    onStarted?.()
  }

  /** Every new workout asks about the warm-up first, unless its template already starts with cardio. */
  async function requestStart(templateId?: string) {
    if (templateId && (await templateStartsWithCardio(db, templateId))) return start(templateId)
    setStep({ kind: 'asking', templateId })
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
        onJog={() => void start(step.templateId, JOG_WARMUP_EXERCISE_ID)}
        onOtherCardio={() => setStep({ kind: 'picking', templateId: step.templateId })}
        onSkip={() => void start(step.templateId)}
        onCancel={() => setStep({ kind: 'idle' })}
      />
    ) : step.kind === 'picking' ? (
      <ExercisePicker
        title={t('session.warmup.pickTitle')}
        initialGroup="cardio"
        onPick={(exercise) => void start(step.templateId, exercise.id)}
        onClose={() => setStep({ kind: 'asking', templateId: step.templateId })}
      />
    ) : null

  return {
    requestStart: (templateId) => void requestStart(templateId),
    openTemplate: (templateId) => setStep({ kind: 'previewing', templateId }),
    dialog,
  }
}
