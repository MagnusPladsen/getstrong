import { useState, type FormEvent } from 'react'
import { MUSCLE_GROUPS, MUSCLES, SET_TYPES, type Muscle, type MuscleGroup, type SetType } from '@/db/types'
import type { CustomExerciseInput } from './exercise-repo'
import { formatMuscleLabel } from './muscles'

const SET_TYPE_LABELS: Record<SetType, string> = {
  weight_reps: 'Weight × reps',
  bodyweight_reps: 'Bodyweight reps',
  time: 'Time',
  distance_time: 'Distance + time',
  weight_distance: 'Weight + distance',
}

const DEFAULT_EQUIPMENT = 'other'

export interface ExerciseFormProps {
  initialValue?: CustomExerciseInput
  submitLabel: string
  isSetTypeLocked?: boolean
  onSubmit: (input: CustomExerciseInput) => Promise<void>
}

interface MuscleChipsProps {
  title: string
  selected: Muscle[]
  onToggle: (muscle: Muscle) => void
}

function MuscleChips({ title, selected, onToggle }: MuscleChipsProps) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-sm text-muted-foreground">{title}</legend>
      <div className="flex flex-wrap gap-2">
        {MUSCLES.map((muscle) => (
          <button
            key={muscle}
            type="button"
            aria-pressed={selected.includes(muscle)}
            onClick={() => onToggle(muscle)}
            className="min-h-11 rounded-full border border-border px-4 text-sm aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground"
          >
            {formatMuscleLabel(muscle)}
          </button>
        ))}
      </div>
    </fieldset>
  )
}

const FIELD_CLASS = 'min-h-11 rounded-lg border border-border bg-card px-3'

export default function ExerciseForm({ initialValue, submitLabel, isSetTypeLocked = false, onSubmit }: ExerciseFormProps) {
  const [name, setName] = useState(initialValue?.name ?? '')
  const [group, setGroup] = useState<MuscleGroup>(initialValue?.group ?? MUSCLE_GROUPS[0])
  const [equipment, setEquipment] = useState(initialValue?.equipment ?? '')
  const [setType, setSetType] = useState<SetType>(initialValue?.setType ?? 'weight_reps')
  const [primaryMuscles, setPrimaryMuscles] = useState<Muscle[]>(initialValue?.primaryMuscles ?? [])
  const [secondaryMuscles, setSecondaryMuscles] = useState<Muscle[]>(initialValue?.secondaryMuscles ?? [])
  const [errorMessage, setErrorMessage] = useState('')

  function toggle(selected: Muscle[], muscle: Muscle): Muscle[] {
    return selected.includes(muscle) ? selected.filter((item) => item !== muscle) : [...selected, muscle]
  }

  function togglePrimary(muscle: Muscle) {
    setPrimaryMuscles(toggle(primaryMuscles, muscle))
    setSecondaryMuscles(secondaryMuscles.filter((item) => item !== muscle))
  }

  function toggleSecondary(muscle: Muscle) {
    setSecondaryMuscles(toggle(secondaryMuscles, muscle))
    setPrimaryMuscles(primaryMuscles.filter((item) => item !== muscle))
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setErrorMessage('')
    try {
      await onSubmit({
        name,
        group,
        equipment: equipment.trim() || DEFAULT_EQUIPMENT,
        primaryMuscles,
        secondaryMuscles,
        setType,
      })
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Something went wrong')
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1">
        Name
        <input value={name} onChange={(event) => setName(event.target.value)} className={FIELD_CLASS} />
      </label>
      <label className="flex flex-col gap-1">
        Group
        <select
          value={group}
          onChange={(event) => setGroup(event.target.value as MuscleGroup)}
          className={FIELD_CLASS}
        >
          {MUSCLE_GROUPS.map((value) => (
            <option key={value} value={value}>
              {formatMuscleLabel(value)}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1">
        Equipment
        <input
          value={equipment}
          onChange={(event) => setEquipment(event.target.value)}
          className={FIELD_CLASS}
        />
      </label>
      <label className="flex flex-col gap-1">
        Set type
        <select
          value={setType}
          disabled={isSetTypeLocked}
          aria-describedby={isSetTypeLocked ? 'set-type-locked' : undefined}
          onChange={(event) => setSetType(event.target.value as SetType)}
          className={FIELD_CLASS}
        >
          {SET_TYPES.map((value) => (
            <option key={value} value={value}>
              {SET_TYPE_LABELS[value]}
            </option>
          ))}
        </select>
        {isSetTypeLocked && (
          <span id="set-type-locked" className="text-sm text-muted-foreground">
            Locked because this exercise has logged sets. Create a new exercise to track it differently.
          </span>
        )}
      </label>
      <MuscleChips title="Primary muscles" selected={primaryMuscles} onToggle={togglePrimary} />
      <MuscleChips title="Secondary muscles" selected={secondaryMuscles} onToggle={toggleSecondary} />
      {errorMessage && <p role="alert">{errorMessage}</p>}
      <button type="submit" className="min-h-11 rounded-lg bg-primary px-4 text-primary-foreground">
        {submitLabel}
      </button>
    </form>
  )
}
