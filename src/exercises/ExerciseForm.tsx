import { useRef, useState, type FormEvent } from 'react'
import { MUSCLE_GROUPS, MUSCLES, SET_TYPES, type Muscle, type MuscleGroup, type SetType } from '@/db/types'
import type { CustomExerciseInput } from './exercise-repo'
import { BUILT_IN_EQUIPMENT, formatEquipmentLabel, formatMuscleLabel } from './muscles'
import { t } from '@/i18n/translate'
import { cn } from '@/lib/utils'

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
  const [equipment, setEquipment] = useState(initialValue?.equipment || DEFAULT_EQUIPMENT)
  const equipmentOptions = BUILT_IN_EQUIPMENT.includes(equipment) ? BUILT_IN_EQUIPMENT : [...BUILT_IN_EQUIPMENT, equipment]
  const nameRef = useRef<HTMLInputElement>(null)
  const [nameError, setNameError] = useState('')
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
    setNameError('')
    if (name.trim() === '') {
      setNameError(t('exercises.errors.nameRequired'))
      nameRef.current?.focus()
      return
    }
    try {
      await onSubmit({
        name,
        group,
        equipment,
        primaryMuscles,
        secondaryMuscles,
        setType,
      })
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : t('exercises.form.genericError'))
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <label htmlFor="exercise-name">{t('exercises.form.name')}</label>
        <input
          id="exercise-name"
          ref={nameRef}
          value={name}
          enterKeyHint="done"
          aria-invalid={nameError !== ''}
          aria-describedby={nameError ? 'exercise-name-error' : undefined}
          onChange={(event) => {
            setName(event.target.value)
            setNameError('')
          }}
          className={cn(FIELD_CLASS, nameError && 'border-destructive')}
        />
        {nameError && (
          <p id="exercise-name-error" role="alert" className="text-sm text-destructive">
            {nameError}
          </p>
        )}
      </div>
      <label className="flex flex-col gap-1">
        {t('exercises.form.group')}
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
        {t('exercises.form.equipment')}
        <select value={equipment} onChange={(event) => setEquipment(event.target.value)} className={FIELD_CLASS}>
          {equipmentOptions.map((value) => (
            <option key={value} value={value}>
              {formatEquipmentLabel(value)}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1">
        {t('exercises.form.setType')}
        <select
          value={setType}
          disabled={isSetTypeLocked}
          aria-describedby={isSetTypeLocked ? 'set-type-locked' : undefined}
          onChange={(event) => setSetType(event.target.value as SetType)}
          className={FIELD_CLASS}
        >
          {SET_TYPES.map((value) => (
            <option key={value} value={value}>
              {t(`exercises.setTypes.${value}`)}
            </option>
          ))}
        </select>
        {isSetTypeLocked && (
          <span id="set-type-locked" className="text-sm text-muted-foreground">
            {t('exercises.form.setTypeLocked')}
          </span>
        )}
      </label>
      <MuscleChips title={t('exercises.detail.primaryMuscles')} selected={primaryMuscles} onToggle={togglePrimary} />
      <MuscleChips title={t('exercises.detail.secondaryMuscles')} selected={secondaryMuscles} onToggle={toggleSecondary} />
      {errorMessage && <p role="alert" className="text-destructive">{errorMessage}</p>}
      <button type="submit" className="min-h-12 rounded-xl bg-primary px-4 font-semibold text-primary-foreground">
        {submitLabel}
      </button>
    </form>
  )
}
