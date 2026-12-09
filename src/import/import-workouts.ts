import { newId, type GetStrongDb } from '@/db/db'
import type { Exercise, MuscleGroup, SessionExercise, SetEntry, SetType } from '@/db/types'
import type { ImportedExercise, ImportedSet, ImportedWorkout } from './imported-workout'

export interface ImportResult {
  workouts: number
  skipped: number
  newExercises: number
}

const GROUP_KEYWORDS: [MuscleGroup, RegExp][] = [
  ['cardio', /\b(run|jog|treadmill|bike|cycling|row(ing)? machine|elliptical|stair|walk|swim)/],
  ['arms', /\b(curl|tricep|bicep|skull|pushdown|kickback|wrist)/],
  ['legs', /\b(squat|lunge|leg|calf|deadlift|hip thrust|glute|step up)/],
  ['shoulders', /\b(shoulder|overhead|lateral raise|front raise|face pull|delt|shrug|arnold)/],
  ['back', /\b(row|pull ?up|chin ?up|pulldown|pullover|back extension)/],
  ['chest', /\b(bench|chest|fly|flye|push ?up|dip|pec)/],
  ['core', /\b(crunch|plank|sit ?up|ab |abs|leg raise|russian twist|core)/],
]

const EQUIPMENT_WORDS = ['barbell', 'dumbbell', 'cable', 'machine', 'kettlebell']

function normalizeName(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
}

function sortedWords(name: string): string {
  return normalizeName(name).split(' ').sort().join(' ')
}

/** "Bench Press (Barbell)" → ["Bench Press (Barbell)", "Barbell Bench Press", "Bench Press"]. */
function candidateNames(name: string): string[] {
  const match = /^(.*?)\s*\(([^)]+)\)\s*$/.exec(name)
  return match ? [name, `${match[2]} ${match[1]}`, match[1]] : [name]
}

function findExercise(exercises: Exercise[], name: string): Exercise | undefined {
  for (const candidate of candidateNames(name)) {
    const exact = exercises.find((exercise) => normalizeName(exercise.name) === normalizeName(candidate))
    if (exact) return exact
    const reordered = exercises.find((exercise) => sortedWords(exercise.name) === sortedWords(candidate))
    if (reordered) return reordered
  }
  return undefined
}

export function inferSetType(sets: ImportedSet[]): SetType {
  const has = (key: keyof ImportedSet) => sets.some((set) => set[key] !== undefined && set[key] !== 0)
  if (has('distanceM')) return has('weightKg') ? 'weight_distance' : 'distance_time'
  if (has('reps')) return has('weightKg') ? 'weight_reps' : 'bodyweight_reps'
  return 'time'
}

export function guessGroup(name: string): MuscleGroup {
  const lowerName = ` ${name.toLowerCase()} `
  return GROUP_KEYWORDS.find(([, pattern]) => pattern.test(lowerName))?.[0] ?? 'full_body'
}

function guessEquipment(name: string): string {
  const lowerName = name.toLowerCase()
  if (/bodyweight|body weight|push ?up|pull ?up|chin ?up|plank/.test(lowerName)) return 'body only'
  return EQUIPMENT_WORDS.find((word) => lowerName.includes(word)) ?? 'other'
}

function buildCustomExercise(imported: ImportedExercise): Exercise {
  return {
    id: newId(),
    name: imported.name,
    group: guessGroup(imported.name),
    equipment: guessEquipment(imported.name),
    primaryMuscles: [],
    secondaryMuscles: [],
    instructions: [],
    setType: inferSetType(imported.sets),
    isCustom: true,
    archived: false,
  }
}

function buildSets(imported: ImportedExercise, sessionExercise: SessionExercise, completedAt: number): SetEntry[] {
  return imported.sets.map((set, order) => ({
    id: newId(),
    sessionId: sessionExercise.sessionId,
    sessionExerciseId: sessionExercise.id,
    exerciseId: sessionExercise.exerciseId,
    order,
    weightKg: set.weightKg,
    reps: set.reps,
    durationSec: set.durationSec,
    distanceM: set.distanceM,
    done: true,
    completedAt,
    kind: set.kind,
    rpe: set.rpe,
  }))
}

async function resolveExercise(db: GetStrongDb, exercises: Exercise[], imported: ImportedExercise): Promise<{ exercise: Exercise; isNew: boolean }> {
  const found = findExercise(exercises, imported.name)
  if (found) return { exercise: found, isNew: false }
  const exercise = buildCustomExercise(imported)
  await db.exercises.add(exercise)
  exercises.push(exercise)
  return { exercise, isNew: true }
}

/** Saves one workout as a finished session and returns how many exercises it had to create. */
async function addWorkout(db: GetStrongDb, workout: ImportedWorkout, exercises: Exercise[]): Promise<number> {
  const sessionId = newId()
  await db.sessions.add({ id: sessionId, name: workout.name, startedAt: workout.startedAt, endedAt: workout.endedAt, comment: workout.comment })
  const supersetIds = new Map<string, string>()
  let newExercises = 0
  for (const [order, imported] of workout.exercises.entries()) {
    const { exercise, isNew } = await resolveExercise(db, exercises, imported)
    if (isNew) newExercises += 1
    const supersetId = imported.supersetKey ? (supersetIds.get(imported.supersetKey) ?? newId()) : undefined
    if (imported.supersetKey && supersetId) supersetIds.set(imported.supersetKey, supersetId)
    const sessionExercise: SessionExercise = { id: newId(), sessionId, exerciseId: exercise.id, order, note: imported.note, supersetId }
    await db.sessionExercises.add(sessionExercise)
    await db.sets.bulkAdd(buildSets(imported, sessionExercise, workout.endedAt))
  }
  return newExercises
}

function workoutKey(name: string, startedAt: number): string {
  return `${name}|${Math.floor(startedAt / 60_000)}`
}

/** Adds imported workouts as finished sessions; skips ones already present (same name and start minute). */
export function importWorkouts(db: GetStrongDb, workouts: ImportedWorkout[]): Promise<ImportResult> {
  return db.transaction('rw', [db.sessions, db.sessionExercises, db.sets, db.exercises], async () => {
    const exercises = (await db.exercises.toArray()).filter((exercise) => !exercise.archived)
    const existing = new Set((await db.sessions.toArray()).map((session) => workoutKey(session.name, session.startedAt)))
    const result: ImportResult = { workouts: 0, skipped: 0, newExercises: 0 }
    for (const workout of workouts) {
      const key = workoutKey(workout.name, workout.startedAt)
      if (existing.has(key)) {
        result.skipped += 1
        continue
      }
      existing.add(key)
      result.newExercises += await addWorkout(db, workout, exercises)
      result.workouts += 1
    }
    return result
  })
}
