import { useNavigate } from 'react-router'
import { db } from '@/db/db'
import ExerciseForm from './ExerciseForm'
import { createCustomExercise, type CustomExerciseInput } from './exercise-repo'
import { BackButton } from '@/components/BackButton'

export default function NewExercisePage() {
  const navigate = useNavigate()

  async function handleSubmit(input: CustomExerciseInput) {
    const exercise = await createCustomExercise(db, input)
    navigate(`/exercises/${exercise.id}`, { replace: true })
  }

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-4 p-4">
      <BackButton fallback="/exercises" label="Exercises" />
      <h1 className="text-2xl font-bold">New exercise</h1>
      <ExerciseForm submitLabel="Create exercise" onSubmit={handleSubmit} />
    </main>
  )
}
