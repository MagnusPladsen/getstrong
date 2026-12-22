import { useLiveQuery } from 'dexie-react-hooks'
import { confirmAction } from '@/lib/confirm-action'
import { describeDeletionImpact, loadSessionDeletionImpact } from '@/xp/deletion-impact'
import { CalendarClock, Check, CopyPlus, Pencil, RotateCcw, Share2 } from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { db } from '@/db/db'
import type { WeightUnit } from '@/lib/units'
import { loadSessionRecords, type ExerciseRecords } from '@/progress/personal-records'
import { PersonalRecordsSection } from '@/progress/PersonalRecordsSection'
import SessionCommentField from '@/session/SessionCommentField'
import ExerciseCard from '@/session/ExerciseCard'
import {
  calculateVolumeKg,
  deleteSession,
  getActiveSession,
  getSessionDetail,
  startSession,
  type SessionDetail,
} from '@/session/session-repo'
import { buildSupersetLabels } from '@/session/superset'
import { getSetting } from '@/settings/settings-repo'
import { createTemplateFromSession } from '@/templates/template-repo'
import { formatDurationMinutes, formatSessionDay, formatVolume } from './format-session'
import { BackButton } from '@/components/BackButton'
import { EditSessionForm } from './EditSessionForm'
import { SessionExerciseView } from './SessionExerciseView'
import { PastWorkoutExtras } from './PastWorkoutExtras'
import { MuscleSummarySection } from '@/finish/MuscleSummarySection'
import { countMuscleSets } from '@/progress/weekly-muscle-sets'
import { cn } from '@/lib/utils'
import { buildWorkoutSummary } from './workout-summary'
import { shareText, type ShareOutcome } from '@/lib/share-text'
import { NotFoundMessage } from '@/components/NotFoundMessage'
import { t } from '@/i18n/translate'
import { workoutDisplayName } from '@/templates/template-display-name'
import { WorkoutHighFives } from '@/social/WorkoutHighFives'

type LoadedSession =
  | { status: 'missing' }
  | { status: 'active' }
  | { status: 'finished'; detail: SessionDetail; unit: WeightUnit; showRpe: boolean; records: ExerciseRecords[] }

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
  }
}

function shareMessageFor(outcome: ShareOutcome): string | undefined {
  if (outcome === 'copied') return t('history.detail.copied')
  if (outcome === 'failed') return t('history.detail.shareFailed')
  return undefined
}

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
  const [shareMessage, setShareMessage] = useState<string | undefined>()
  if (loaded === undefined) return null
  if (loaded.status !== 'finished') return <NotFound isActive={loaded.status === 'active'} />
  const { detail, unit, showRpe, records } = loaded
  const { session } = detail
  const volumeKg = calculateVolumeKg(detail.exercises)
  const supersetLabels = buildSupersetLabels(detail.exercises.map((entry) => entry.sessionExercise))

  async function handleDelete() {
    const impact = describeDeletionImpact(await loadSessionDeletionImpact(db, session.id))
    const isConfirmed = await confirmAction({
      title: t('history.detail.deleteTitle'),
      message: [impact, t('history.detail.cannotUndo')].filter(Boolean).join('\n\n'),
      confirmLabel: t('history.detail.delete'),
    })
    if (!isConfirmed) return
    await deleteSession(db, session.id)
    navigate('/history')
  }

  async function handleRepeat() {
    if (await getActiveSession(db)) {
      window.alert(t('history.detail.finishFirst'))
      return
    }
    await startSession(db, { repeatSessionId: session.id })
    navigate('/workout')
  }

  async function handleShare() {
    const outcome = await shareText(workoutDisplayName(session), buildWorkoutSummary(detail, unit))
    setShareMessage(shareMessageFor(outcome))
  }

  async function handleSaveAsTemplate() {
    const template = await createTemplateFromSession(db, session.id)
    navigate(`/templates/${template.id}`)
  }

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-6 p-4 lg:max-w-2xl">
      <BackButton fallback="/history" label={t('history.detail.back')} />
      {isEditingDetails ? (
        <EditSessionForm session={session} onDone={() => setIsEditingDetails(false)} />
      ) : (
        <header className="flex flex-col gap-1">
          <div className="flex items-start gap-2">
            <h1 className="min-w-0 flex-1 pt-1 text-2xl font-bold">{workoutDisplayName(session)}</h1>
            <button
              type="button"
              aria-label={t('history.detail.share')}
              onClick={() => void handleShare()}
              className="flex size-11 shrink-0 items-center justify-center rounded-full border border-border"
            >
              <Share2 aria-hidden="true" className="size-4" />
            </button>
            <PastWorkoutExtras sessionId={session.id} unit={unit} />
            {isEditMode && (
              <button
                type="button"
                aria-label={t('history.detail.editDetails')}
                onClick={() => setIsEditingDetails(true)}
                className="flex size-11 shrink-0 items-center justify-center rounded-full border border-border"
              >
                <CalendarClock aria-hidden="true" className="size-4" />
              </button>
            )}
            <button
              type="button"
              aria-label={isEditMode ? t('history.detail.doneEditing') : t('history.detail.edit')}
              onClick={() => setIsEditMode((current) => !current)}
              className={cn(
                'flex size-11 shrink-0 items-center justify-center rounded-full border',
                isEditMode ? 'border-primary bg-primary text-primary-foreground' : 'border-border',
              )}
            >
              {isEditMode ? <Check aria-hidden="true" className="size-4" /> : <Pencil aria-hidden="true" className="size-4" />}
            </button>
          </div>
          <p className="text-sm text-muted-foreground">
            {formatSessionDay(session.startedAt)} · {formatDurationMinutes((session.endedAt ?? session.startedAt) - session.startedAt)} ·{' '}
            {formatVolume(volumeKg, unit)}
          </p>
        </header>
      )}
      <WorkoutHighFives startedAt={session.startedAt} />
      {shareMessage && <p role="status" className="text-sm text-muted-foreground">{shareMessage}</p>}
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
      <div className="flex flex-col gap-2">
        <button
          type="button"
          onClick={() => void handleRepeat()}
          className="flex min-h-12 items-center justify-center gap-2 rounded-xl border border-border bg-card px-3 text-sm font-medium"
        >
          <RotateCcw aria-hidden="true" className="size-5" />
          {t('history.detail.repeat')}
        </button>
        <button
          type="button"
          onClick={() => void handleSaveAsTemplate()}
          className="flex min-h-12 items-center justify-center gap-2 rounded-xl border border-border bg-card px-3 text-sm font-medium"
        >
          <CopyPlus aria-hidden="true" className="size-5" />
          {t('history.detail.saveAsTemplate')}
        </button>
      </div>
      <button type="button" onClick={() => void handleDelete()} className="min-h-11 self-center text-sm text-destructive underline">
        {t('history.detail.delete')}
      </button>
    </main>
  )
}
