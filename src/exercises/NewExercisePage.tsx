import { useNavigate, useSearchParams } from 'react-router'
import { db } from '@/db/db'
import ExerciseForm from './ExerciseForm'
import { createCustomExercise, type CustomExerciseInput } from './exercise-repo'
import { BackButton } from '@/components/BackButton'
import { t } from '@/i18n/translate'
import { showToast } from '@/lib/toast'
import { MUSCLE_GROUPS } from '@/db/types'

export default function NewExercisePage() {
  const navigate = useNavigate()
  /** The Exercises search passes along what was typed, so "Create it" starts with the name filled in. */
  const suggestedName = useSearchParams()[0].get('name') ?? ''

  async function handleSubmit(input: CustomExerciseInput) {
    const exercise = await createCustomExercise(db, input)
    showToast(t('exercises.form.created', { name: exercise.name }))
    navigate(`/exercises/${exercise.id}`, { replace: true })
  }

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-5 p-4">
      <BackButton fallback="/exercises" label={t('exercises.title')} />
      <h1 className="text-2xl font-bold">{t('exercises.form.newTitle')}</h1>
      <ExerciseForm
        initialValue={suggestedName ? { name: suggestedName, group: MUSCLE_GROUPS[0], equipment: '', primaryMuscles: [], secondaryMuscles: [], setType: 'weight_reps' } : undefined}
        submitLabel={t('exercises.form.create')}
        onSubmit={handleSubmit}
      />
    </main>
  )
}
