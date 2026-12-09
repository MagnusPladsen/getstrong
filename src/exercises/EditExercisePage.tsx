import { useLiveQuery } from 'dexie-react-hooks'
import { hasInAppHistory } from '@/lib/in-app-history'
import { confirmAction } from '@/lib/confirm-action'
import { useNavigate, useParams } from 'react-router'
import { db } from '@/db/db'
import ExerciseForm from './ExerciseForm'
import { archiveExercise, getExercise, hasLoggedSets, updateCustomExercise, type CustomExerciseInput } from './exercise-repo'
import { BackButton } from '@/components/BackButton'
import { NotFoundMessage } from '@/components/NotFoundMessage'

export default function EditExercisePage() {
  const { exerciseId = '' } = useParams()
  const navigate = useNavigate()
  const exercise = useLiveQuery(async () => (await getExercise(db, exerciseId)) ?? null, [exerciseId])
  const isSetTypeLocked = useLiveQuery(() => hasLoggedSets(db, exerciseId), [exerciseId])

  if (exercise === undefined || isSetTypeLocked === undefined) return null
  if (exercise === null || !exercise.isCustom) return <NotFoundMessage title="Exercise not found" backTo="/exercises" backLabel="Back to exercises" />

  async function handleSubmit(input: CustomExerciseInput) {
    await updateCustomExercise(db, exerciseId, input)
    if (hasInAppHistory()) navigate(-1)
    else navigate(`/exercises/${exerciseId}`, { replace: true })
  }

  async function handleArchive() {
    const isConfirmed = await confirmAction({ title: `Archive ${exercise?.name}?`, message: 'Past workouts keep it.', confirmLabel: 'Archive exercise' })
    if (!isConfirmed) return
    await archiveExercise(db, exerciseId)
    navigate('/exercises', { replace: true })
  }

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-4 p-4">
      <BackButton fallback="/exercises" label="Exercises" />
      <h1 className="text-2xl font-bold">Edit exercise</h1>
      <ExerciseForm initialValue={exercise} submitLabel="Save changes" isSetTypeLocked={isSetTypeLocked} onSubmit={handleSubmit} />
      <button type="button" onClick={handleArchive} className="min-h-11 rounded-lg border border-border px-4">
        Archive exercise
      </button>
    </main>
  )
}
