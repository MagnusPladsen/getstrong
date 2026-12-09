import { useLiveQuery } from 'dexie-react-hooks'
import { CopyPlus, PartyPopper, Pencil, RotateCcw, Share2 } from 'lucide-react'
import { useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { db } from '@/db/db'
import type { WeightUnit } from '@/lib/units'
import { pickFunFact } from '@/motivation/fun-facts'
import { QuoteCard } from '@/motivation/QuoteCard'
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
import { buildWorkoutSummary } from './workout-summary'
import { shareText, type ShareOutcome } from '@/lib/share-text'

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

const SHARE_MESSAGES: Record<ShareOutcome, string | undefined> = {
  shared: undefined,
  cancelled: undefined,
  copied: 'Workout copied. Paste it anywhere.',
  failed: 'Couldn’t share or copy this workout.',
}

function NotFound({ isActive }: { isActive: boolean }) {
  return (
    <main className="mx-auto flex max-w-xl flex-col gap-3 p-4">
      <h1 className="text-2xl font-bold">Workout not found</h1>
      {isActive && <p className="text-muted-foreground">This workout is still in progress.</p>}
      <Link to={isActive ? '/workout' : '/history'} className="flex min-h-11 items-center underline">
        {isActive ? 'Go to workout' : 'Back to history'}
      </Link>
    </main>
  )
}

export default function SessionDetailPage() {
  const { sessionId = '' } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const isJustFinished = (location.state as { isJustFinished?: boolean } | null)?.isJustFinished === true
  const loaded = useLiveQuery(() => loadSession(sessionId), [sessionId])
  const [isEditing, setIsEditing] = useState(false)
  const [shareMessage, setShareMessage] = useState<string | undefined>()
  if (loaded === undefined) return null
  if (loaded.status !== 'finished') return <NotFound isActive={loaded.status === 'active'} />
  const { detail, unit, showRpe, records } = loaded
  const { session } = detail
  const volumeKg = calculateVolumeKg(detail.exercises)
  const funFact = pickFunFact(session.id, volumeKg, ((session.endedAt ?? session.startedAt) - session.startedAt) / 60_000)
  const supersetLabels = buildSupersetLabels(detail.exercises.map((entry) => entry.sessionExercise))

  async function handleDelete() {
    if (!window.confirm("Delete this workout? This can't be undone.")) return
    await deleteSession(db, session.id)
    navigate('/history')
  }

  async function handleRepeat() {
    if (await getActiveSession(db)) {
      window.alert('Finish or discard the workout in progress first.')
      return
    }
    await startSession(db, { repeatSessionId: session.id })
    navigate('/workout')
  }

  async function handleShare() {
    const outcome = await shareText(session.name, buildWorkoutSummary(detail, unit))
    setShareMessage(SHARE_MESSAGES[outcome])
  }

  async function handleSaveAsTemplate() {
    const template = await createTemplateFromSession(db, session.id)
    navigate(`/templates/${template.id}`)
  }

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-4 p-4 lg:max-w-2xl">
      <BackButton fallback="/history" label="History" />
      {isEditing ? (
        <EditSessionForm session={session} onDone={() => setIsEditing(false)} />
      ) : (
        <header className="flex items-start gap-3">
          <div className="flex flex-1 flex-col gap-1">
            <h1 className="text-2xl font-bold">{session.name}</h1>
            <p className="text-sm text-muted-foreground">
              {formatSessionDay(session.startedAt)} · {formatDurationMinutes((session.endedAt ?? session.startedAt) - session.startedAt)} ·{' '}
              {formatVolume(volumeKg, unit)}
            </p>
          </div>
          <button
            type="button"
            aria-label="Share workout"
            onClick={() => void handleShare()}
            className="flex size-11 shrink-0 items-center justify-center rounded-full border border-border"
          >
            <Share2 aria-hidden="true" className="size-4" />
          </button>
          <button
            type="button"
            aria-label="Edit name, date and duration"
            onClick={() => setIsEditing(true)}
            className="flex size-11 shrink-0 items-center justify-center rounded-full border border-border"
          >
            <Pencil aria-hidden="true" className="size-4" />
          </button>
        </header>
      )}
      {shareMessage && <p role="status" className="text-sm text-muted-foreground">{shareMessage}</p>}
      {isJustFinished && (
        <section aria-label="Workout complete" className="flex flex-col gap-2">
          <h2 className="text-lg font-semibold text-primary">Workout complete</h2>
          {funFact && (
            <p className="flex items-start gap-3 rounded-xl bg-primary p-4 font-display text-lg font-bold text-primary-foreground">
              <PartyPopper aria-hidden="true" className="mt-0.5 size-6 shrink-0" />
              {funFact}
            </p>
          )}
          <QuoteCard seed={`${session.id}-done`} />
        </section>
      )}
      <PersonalRecordsSection entries={records} unit={unit} />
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
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => void handleRepeat()}
          className="flex min-h-12 items-center justify-center gap-2 rounded-xl border border-border bg-card px-3 text-sm font-medium"
        >
          <RotateCcw aria-hidden="true" className="size-5" />
          Repeat workout
        </button>
        <button
          type="button"
          onClick={() => void handleSaveAsTemplate()}
          className="flex min-h-12 items-center justify-center gap-2 rounded-xl border border-border bg-card px-3 text-sm font-medium"
        >
          <CopyPlus aria-hidden="true" className="size-5" />
          Save as template
        </button>
      </div>
      <button type="button" onClick={() => void handleDelete()} className="min-h-11 self-center text-sm text-destructive underline">
        Delete workout
      </button>
    </main>
  )
}
