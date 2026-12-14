import { newId, type GetStrongDb } from '@/db/db'
import type { Exercise, MuscleGroup, SessionExercise, SetEntry, SetType } from '@/db/types'
import { mergeExercises } from '@/db/exercise-sync'
import { loadEnglishExerciseNames, type EnglishExerciseNames } from './english-exercise-names'
import { matchExercise, normalizeName, type ExerciseMatch } from './exercise-matching'
import type { ImportedExercise, ImportedSet, ImportedWorkout } from './imported-workout'

export interface ImportResult {
  workouts: number
  skipped: number
  newExercises: number
  /** Custom exercises from an earlier import that were merged into the exercise now chosen. */
  relinkedExercises: number
  relinkedWorkouts: number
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

/** Picks which exercise an imported name links to: "new" or an exercise id. */
export const NEW_EXERCISE = 'new'

export interface ImportOptions {
  /** Imported exercise name → exercise id, or NEW_EXERCISE. Names left out use the automatic match. */
  choices: Readonly<Record<string, string>>
  isAddingWorkouts: boolean
  isRelinkingEarlierImports: boolean
  isKeepingNotes: boolean
}

export interface ImportedExerciseSummary {
  name: string
  workoutCount: number
  match: ExerciseMatch
  /** A custom exercise an earlier import created under this same name. */
  earlierImportId?: string
}

export interface ImportPlan {
  newWorkoutCount: number
  existingWorkoutCount: number
  exercises: ImportedExerciseSummary[]
  /** Custom exercises an earlier import of these exercises created. */
  earlierImportIds: string[]
}

function workoutKey(name: string, startedAt: number): string {
  return `${name}|${Math.floor(startedAt / 60_000)}`
}

function findEarlierImport(name: string, exercises: Exercise[]): Exercise | undefined {
  return exercises.find((exercise) => exercise.isCustom && !exercise.archived && normalizeName(exercise.name) === normalizeName(name))
}

function countWorkoutsPerExercise(workouts: ImportedWorkout[]): Map<string, number> {
  const counts = new Map<string, number>()
  for (const workout of workouts) for (const name of new Set(workout.exercises.map((entry) => entry.name))) counts.set(name, (counts.get(name) ?? 0) + 1)
  return counts
}

/** Earlier imports are what is being fixed, so they never count as a match for the file. */
function summarizeExercises(workouts: ImportedWorkout[], exercises: Exercise[], englishNames: EnglishExerciseNames): ImportedExerciseSummary[] {
  const counts = countWorkoutsPerExercise(workouts)
  const earlierImportIds = new Set([...counts.keys()].map((name) => findEarlierImport(name, exercises)?.id))
  const matchable = exercises.filter((exercise) => !earlierImportIds.has(exercise.id))
  return [...counts].map(([name, workoutCount]) => ({
    name,
    workoutCount,
    match: matchExercise(name, matchable, englishNames),
    earlierImportId: findEarlierImport(name, exercises)?.id,
  }))
}

/** What an import would do, for the person to review before anything is saved. */
export async function planImport(db: GetStrongDb, workouts: ImportedWorkout[]): Promise<ImportPlan> {
  const existing = new Set((await db.sessions.toArray()).map((session) => workoutKey(session.name, session.startedAt)))
  const existingWorkoutCount = workouts.filter((workout) => existing.has(workoutKey(workout.name, workout.startedAt))).length
  const exercises = summarizeExercises(workouts, await db.exercises.toArray(), await loadEnglishExerciseNames())
  return {
    newWorkoutCount: workouts.length - existingWorkoutCount,
    existingWorkoutCount,
    exercises,
    earlierImportIds: exercises.flatMap((summary) => (summary.earlierImportId ? [summary.earlierImportId] : [])),
  }
}

export function automaticChoice(summary: ImportedExerciseSummary): string {
  return summary.match.exerciseId ?? summary.earlierImportId ?? NEW_EXERCISE
}

/** Imported name → the exercise id it links to; brand-new exercises are created when first used. */
class ExerciseLinker {
  private readonly linked = new Map<string, string>()
  private readonly db: GetStrongDb
  private readonly summaries: Map<string, ImportedExerciseSummary>
  private readonly choices: Readonly<Record<string, string>>
  newExercises = 0

  constructor(db: GetStrongDb, summaries: Map<string, ImportedExerciseSummary>, choices: Readonly<Record<string, string>>) {
    this.db = db
    this.summaries = summaries
    this.choices = choices
  }

  chosenId(name: string): string {
    const summary = this.summaries.get(name)
    const choice = this.choices[name] ?? (summary ? automaticChoice(summary) : NEW_EXERCISE)
    return choice === NEW_EXERCISE ? (summary?.earlierImportId ?? NEW_EXERCISE) : choice
  }

  async idFor(imported: ImportedExercise): Promise<string> {
    const known = this.linked.get(imported.name)
    if (known) return known
    let id = this.chosenId(imported.name)
    if (id === NEW_EXERCISE) {
      const exercise = buildCustomExercise(imported)
      await this.db.exercises.add(exercise)
      this.newExercises += 1
      id = exercise.id
    }
    this.linked.set(imported.name, id)
    return id
  }
}

/** Saves one workout as a finished session. */
async function addWorkout(db: GetStrongDb, workout: ImportedWorkout, linker: ExerciseLinker, isKeepingNotes: boolean): Promise<void> {
  const sessionId = newId()
  await db.sessions.add({ id: sessionId, name: workout.name, startedAt: workout.startedAt, endedAt: workout.endedAt, comment: isKeepingNotes ? workout.comment : '' })
  const supersetIds = new Map<string, string>()
  for (const [order, imported] of workout.exercises.entries()) {
    const exerciseId = await linker.idFor(imported)
    const supersetId = imported.supersetKey ? (supersetIds.get(imported.supersetKey) ?? newId()) : undefined
    if (imported.supersetKey && supersetId) supersetIds.set(imported.supersetKey, supersetId)
    const note = isKeepingNotes ? imported.note : ''
    const sessionExercise: SessionExercise = { id: newId(), sessionId, exerciseId, order, note, supersetId }
    await db.sessionExercises.add(sessionExercise)
    await db.sets.bulkAdd(buildSets(imported, sessionExercise, workout.endedAt))
  }
}

/** Moves workouts off custom exercises an earlier import created, onto the exercise now chosen for that name. */
async function relinkEarlierImports(db: GetStrongDb, summaries: ImportedExerciseSummary[], linker: ExerciseLinker): Promise<Pick<ImportResult, 'relinkedExercises' | 'relinkedWorkouts'>> {
  const merges: Record<string, string> = {}
  for (const summary of summaries) {
    const target = linker.chosenId(summary.name)
    if (summary.earlierImportId && target !== NEW_EXERCISE && target !== summary.earlierImportId) merges[summary.earlierImportId] = target
  }
  const entries = await db.sessionExercises.where('exerciseId').anyOf(Object.keys(merges)).toArray()
  await mergeExercises(db, merges)
  return { relinkedExercises: Object.keys(merges).length, relinkedWorkouts: new Set(entries.map((entry) => entry.sessionId)).size }
}

const DEFAULT_OPTIONS: ImportOptions = { choices: {}, isAddingWorkouts: true, isRelinkingEarlierImports: true, isKeepingNotes: true }

/** Adds imported workouts as finished sessions, skipping ones already present (same name and start minute). */
export async function importWorkouts(db: GetStrongDb, workouts: ImportedWorkout[], options: ImportOptions = DEFAULT_OPTIONS): Promise<ImportResult> {
  const englishNames = await loadEnglishExerciseNames()
  const tables = [db.sessions, db.sessionExercises, db.sets, db.exercises, db.templates, db.stickyNotes, db.settings]
  return db.transaction('rw', tables, async () => {
    const exercises = await db.exercises.toArray()
    const summaries = summarizeExercises(workouts, exercises, englishNames)
    const linker = new ExerciseLinker(db, new Map(summaries.map((summary) => [summary.name, summary])), options.choices)
    const relinked = options.isRelinkingEarlierImports ? await relinkEarlierImports(db, summaries, linker) : { relinkedExercises: 0, relinkedWorkouts: 0 }
    const existing = new Set((await db.sessions.toArray()).map((session) => workoutKey(session.name, session.startedAt)))
    const result: ImportResult = { workouts: 0, skipped: 0, newExercises: 0, ...relinked }
    for (const workout of workouts) {
      const key = workoutKey(workout.name, workout.startedAt)
      if (existing.has(key)) result.skipped += 1
      else if (options.isAddingWorkouts) {
        existing.add(key)
        await addWorkout(db, workout, linker, options.isKeepingNotes)
        result.workouts += 1
      }
    }
    result.newExercises = linker.newExercises
    return result
  })
}
