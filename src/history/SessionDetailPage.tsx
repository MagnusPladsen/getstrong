import { useLiveQuery } from 'dexie-react-hooks'
import { CalendarClock, Check, CopyCheck, CopyPlus, Pencil, RotateCcw } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { db } from '@/db/db'
import type { Template } from '@/db/types'
import type { WeightUnit } from '@/lib/units'
import { loadSessionRecords, type ExerciseRecords } from '@/progress/personal-records'
import { PersonalRecordsSection } from '@/progress/PersonalRecordsSection'
import SessionCommentField from '@/session/SessionCommentField'
import ExerciseCard from '@/session/ExerciseCard'
import {
  calculateVolumeKg,
  getActiveSession,
  getSessionDetail,
  startSession,
  type SessionDetail,
} from '@/session/session-repo'
import { buildSupersetLabels } from '@/session/superset'
import { getSetting } from '@/settings/settings-repo'
import { SaveAsTemplateSheet } from '@/templates/SaveAsTemplateSheet'
import { loadSessionTemplateDraft } from '@/templates/template-from-session'
import { formatDurationMinutes, formatSessionDay, formatVolume } from './format-session'
import { BackButton } from '@/components/BackButton'
import { confirmDeleteWorkout } from './delete-workout'
import { EditSessionForm } from './EditSessionForm'
import { SessionExerciseView } from './SessionExerciseView'
import { PastWorkoutExtras } from './PastWorkoutExtras'
import { MuscleSummarySection } from '@/finish/MuscleSummarySection'
import { countMuscleSets } from '@/progress/weekly-muscle-sets'
import { cn } from '@/lib/utils'
import { buildWorkoutSummary } from './workout-summary'
import { shareText } from '@/lib/share-text'
import { showToast } from '@/lib/toast'
import { NotFoundMessage } from '@/components/NotFoundMessage'
import { t } from '@/i18n/translate'
import { workoutDisplayName } from '@/templates/template-display-name'
import { WorkoutHighFives } from '@/social/WorkoutHighFives'

type LoadedSession =
  | { status: 'missing' }
  | { status: 'active' }
  | {
      status: 'finished'
      detail: SessionDetail
      unit: WeightUnit
      showRpe: boolean
      records: ExerciseRecords[]
      /** The template that already plans exactly this workout, if you have one. */
      savedAs?: Template
    }

async function loadSession(sessionId: string): Promise<LoadedSession> {
  const session = await db.sessions.get(sessionId)
  if (!session) return { status: 'missing' }
  if (session.endedAt === undefined) return { status: 'active' }
  const detail = await getSessionDetail(db, sessionId)
  return {
    status: 'finished',
    detail,
    unit: await getSetting<WeightUnit>(db, 'unit', 'kg'),
    showRpe: await getSetting<boolean>(db, 'showRpe', false),
    records: await loadSessionRecords(db, session, detail.exercises.map((entry) => entry.exercise)),
    savedAs: (await loadSessionTemplateDraft(db, sessionId))?.savedAs,
  }
}

const ACTION_CLASS =
  'flex min-h-12 min-w-0 items-center justify-center gap-2 rounded-xl border border-border bg-card px-2 text-left text-sm leading-tight font-semibold active:bg-secondary'

function NotFound({ isActive }: { isActive: boolean }) {
  return (
    <NotFoundMessage
      title={t('history.detail.notFound')}
      backTo={isActive ? '/workout' : '/history'}
      backLabel={isActive ? t('history.detail.goToWorkout') : t('history.detail.backToHistory')}
    >
      {isActive && <p className="text-muted-foreground">{t('history.detail.stillRunning')}</p>}
    </NotFoundMessage>
  )
}

export default function SessionDetailPage() {
  const { sessionId = '' } = useParams()
  const navigate = useNavigate()
  const loaded = useLiveQuery(() => loadSession(sessionId), [sessionId])
  const [isEditingDetails, setIsEditingDetails] = useState(false)
  const [isEditMode, setIsEditMode] = useState(false)
  const [isSavingTemplate, setIsSavingTemplate] = useState(false)
  if (loaded === undefined) return null
  if (loaded.status !== 'finished') return <NotFound isActive={loaded.status === 'active'} />
  const { detail, unit, showRpe, records, savedAs } = loaded
  const { session } = detail
  const volumeKg = calculateVolumeKg(detail.exercises)
  const supersetLabels = buildSupersetLabels(detail.exercises.map((entry) => entry.sessionExercise))
  const hasSets = detail.exercises.some((entry) => entry.sets.length > 0)

  async function handleDelete() {
    if (await confirmDeleteWorkout(session.id)) navigate('/history')
  }

  async function handleRepeat() {
    if (await getActiveSession(db)) {
      showToast({
        message: t('history.detail.finishFirst'),
        action: { label: t('history.detail.openWorkout'), onSelect: () => void navigate('/workout') },
      })
      return
    }
    await startSession(db, { repeatSessionId: session.id })
    navigate('/workout')
  }

  async function handleShare() {
    const outcome = await shareText(workoutDisplayName(session), buildWorkoutSummary(detail, unit))
    if (outcome === 'copied') showToast(t('history.detail.copied'))
    if (outcome === 'failed') showToast(t('history.detail.shareFailed'))
  }

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-6 p-4 lg:max-w-2xl">
      <BackButton fallback="/history" label={t('history.detail.back')} />
      <div className="flex flex-col gap-4">
        {isEditingDetails ? (
          <EditSessionForm session={session} onDone={() => setIsEditingDetails(false)} />
        ) : (
          <header className="flex items-start gap-2">
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <h1 className="pt-1 text-2xl font-bold [overflow-wrap:anywhere]">{workoutDisplayName(session)}</h1>
              <p className="text-sm text-muted-foreground">
                {formatSessionDay(session.startedAt)} · {formatDurationMinutes((session.endedAt ?? session.startedAt) - session.startedAt)} ·{' '}
                {formatVolume(volumeKg, unit)}
              </p>
            </div>
            <button
              type="button"
              aria-label={isEditMode ? t('history.detail.doneEditing') : t('history.detail.edit')}
              onClick={() => setIsEditMode((current) => !current)}
              className={cn(
                'flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-4 text-sm font-semibold',
                isEditMode ? 'border-primary bg-primary text-primary-foreground' : 'border-border active:bg-secondary',
              )}
            >
              {isEditMode ? <Check aria-hidden="true" className="size-4" /> : <Pencil aria-hidden="true" className="size-4" />}
              {isEditMode ? t('history.detail.doneShort') : t('history.detail.editShort')}
            </button>
            <PastWorkoutExtras
              sessionId={session.id}
              unit={unit}
              onShare={() => void handleShare()}
              onEditDetails={() => setIsEditingDetails(true)}
              onDelete={() => void handleDelete()}
            />
          </header>
        )}
        {isEditMode && !isEditingDetails && (
          <button type="button" onClick={() => setIsEditingDetails(true)} className={ACTION_CLASS}>
            <CalendarClock aria-hidden="true" className="size-5 shrink-0" />
            {t('history.detail.editDetails')}
          </button>
        )}
        {!isEditMode && !isEditingDetails && (
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => void handleRepeat()} className={ACTION_CLASS}>
              <RotateCcw aria-hidden="true" className="size-5 shrink-0" />
              {t('history.detail.repeat')}
            </button>
            {savedAs ? (
              <Link to={`/templates/${savedAs.id}`} className={ACTION_CLASS}>
                <CopyCheck aria-hidden="true" className="size-5 shrink-0 text-primary" />
                {t('history.detail.viewTemplate')}
              </Link>
            ) : (
              <button type="button" disabled={!hasSets} onClick={() => setIsSavingTemplate(true)} className={cn(ACTION_CLASS, 'disabled:opacity-40')}>
                <CopyPlus aria-hidden="true" className="size-5 shrink-0" />
                {t('history.detail.saveAsTemplate')}
              </button>
            )}
          </div>
        )}
      </div>
      <WorkoutHighFives startedAt={session.startedAt} />
      <PersonalRecordsSection entries={records} unit={unit} />
      {isEditMode ? (
        <>
          {detail.exercises.map((entry) => (
            <ExerciseCard
              key={entry.sessionExercise.id}
              sessionExercise={entry.sessionExercise}
              exercise={entry.exercise}
              sets={entry.sets}
              previousSets={[]}
              stickyNote=""
              unit={unit}
              showRpe={showRpe}
              supersetLabel={supersetLabels.get(entry.sessionExercise.id)}
            />
          ))}
          <SessionCommentField session={session} />
        </>
      ) : (
        <>
          {detail.exercises.map((entry) => (
            <SessionExerciseView
              key={entry.sessionExercise.id}
              sessionExercise={entry.sessionExercise}
              exercise={entry.exercise}
              sets={entry.sets}
              unit={unit}
              showRpe={showRpe}
              supersetLabel={supersetLabels.get(entry.sessionExercise.id)}
            />
          ))}
          {session.comment?.trim() && <p className="whitespace-pre-line rounded-2xl bg-card p-4 text-sm">{session.comment.trim()}</p>}
        </>
      )}
      <MuscleSummarySection counts={countMuscleSets(detail.exercises.flatMap((entry) => entry.sets), new Map(detail.exercises.map((entry) => [entry.exercise.id, entry.exercise])))} />
      <button type="button" onClick={() => void handleDelete()} className="min-h-11 self-center text-sm text-destructive underline">
        {t('history.detail.delete')}
      </button>
      {isSavingTemplate && (
        <SaveAsTemplateSheet sessionId={session.id} onClose={() => setIsSavingTemplate(false)} />
      )}
    </main>
  )
}
