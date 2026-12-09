import { MUSCLES, type Exercise, type Muscle, type MuscleGroup, type SetType } from '../src/db/types'

const SOURCE_URL =
  'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/dist/exercises.json'
const NAMES_PATH = new URL('./common-exercises.txt', import.meta.url)
const EXTRAS_PATH = new URL('./extra-exercises.json', import.meta.url)
const OUTPUT_PATH = new URL('../src/exercises/exercise-seed.json', import.meta.url)
const FIXES_PATH = new URL('./instruction-fixes.json', import.meta.url)
const MAX_INSTRUCTIONS = 5

export interface FreeExerciseDbEntry {
  id: string
  name: string
  force: string | null
  level: string
  mechanic: string | null
  equipment: string | null
  primaryMuscles: string[]
  secondaryMuscles: string[]
  instructions: string[]
  category: string
  images: string[]
}

const GROUP_BY_MUSCLE: Record<Muscle, MuscleGroup> = {
  chest: 'chest',
  lats: 'back',
  middle_back: 'back',
  lower_back: 'back',
  traps: 'back',
  shoulders: 'shoulders',
  neck: 'shoulders',
  biceps: 'arms',
  triceps: 'arms',
  forearms: 'arms',
  quadriceps: 'legs',
  hamstrings: 'legs',
  glutes: 'legs',
  calves: 'legs',
  adductors: 'legs',
  abductors: 'legs',
  abdominals: 'core',
}

const RENAMES: Record<string, string> = {
  'Barbell Bench Press - Medium Grip': 'Barbell Bench Press',
  'Barbell Incline Bench Press - Medium Grip': 'Barbell Incline Bench Press',
  'Dips - Triceps Version': 'Dips',
  'T-Bar Row with Handle': 'T-Bar Row',
  'Stiff-Legged Dumbbell Deadlift': 'Dumbbell Romanian Deadlift',
  'One-Arm Kettlebell Swings': 'Kettlebell Swing',
  'Leverage Iso Row': 'Machine Row',
  'Straight-Arm Dumbbell Pullover': 'Dumbbell Pullover',
  'Air Bike': 'Bicycle Crunch',
  'Push-Up Wide': 'Wide Push-Up',
  'Running, Treadmill': 'Treadmill Jog / Run',
  'Wide-Grip Lat Pulldown': 'Lat Pulldown',
}

const SET_TYPE_OVERRIDES: Record<string, SetType> = {
  Burpees: 'bodyweight_reps',
  'Jumping Jacks': 'bodyweight_reps',
  'Rope Jumping': 'time',
  'Mountain Climbers': 'bodyweight_reps',
  'Decline Push-Up': 'bodyweight_reps',
  'Inverted Row': 'bodyweight_reps',
  'Knee/Hip Raise On Parallel Bars': 'bodyweight_reps',
  'Ab Roller': 'bodyweight_reps',
  'Dips - Triceps Version': 'bodyweight_reps',
  "Farmer's Walk": 'weight_distance',
}

const GROUP_OVERRIDES: Record<string, MuscleGroup> = {
  "Farmer's Walk": 'full_body',
}

function toMuscle(datasetMuscle: string): Muscle {
  const muscle = datasetMuscle.replace(' ', '_')
  if (!(MUSCLES as readonly string[]).includes(muscle)) {
    throw new Error(`Unsupported muscle in dataset: "${datasetMuscle}"`)
  }
  return muscle as Muscle
}

function toSetType(raw: FreeExerciseDbEntry): SetType {
  const override = SET_TYPE_OVERRIDES[raw.name]
  if (override) return override
  if (raw.category === 'cardio') return 'distance_time'
  if (raw.name.includes('Plank') || raw.name.includes('Hold')) return 'time'
  if (raw.equipment === 'body only') return 'bodyweight_reps'
  return 'weight_reps'
}

function toGroup(raw: FreeExerciseDbEntry, primaryMuscles: Muscle[]): MuscleGroup {
  const override = GROUP_OVERRIDES[raw.name]
  if (override) return override
  if (raw.category === 'cardio') return 'cardio'
  return GROUP_BY_MUSCLE[primaryMuscles[0]]
}

export function mapExercise(raw: FreeExerciseDbEntry): Exercise {
  const primaryMuscles = raw.primaryMuscles.map(toMuscle)
  return {
    id: raw.id,
    name: RENAMES[raw.name] ?? raw.name,
    group: toGroup(raw, primaryMuscles),
    equipment: raw.equipment ?? 'other',
    primaryMuscles,
    secondaryMuscles: raw.secondaryMuscles.map(toMuscle),
    instructions: raw.instructions.slice(0, MAX_INSTRUCTIONS),
    setType: toSetType(raw),
    isCustom: false,
    archived: false,
  }
}

/** Per exercise: a full list of steps, or replacement text keyed by step number (1-based). */
export type InstructionFixes = Record<string, string[] | Record<string, string>>

/** Applies researched corrections to the source how-to steps. */
export function applyInstructionFixes(exercises: Exercise[], fixes: InstructionFixes): Exercise[] {
  return exercises.map((exercise) => {
    const fix = fixes[exercise.id]
    if (!fix) return exercise
    if (Array.isArray(fix)) return { ...exercise, instructions: fix }
    const instructions = exercise.instructions.map((step, index) => fix[String(index + 1)] ?? step)
    return { ...exercise, instructions }
  })
}

export function findMissingNames(entries: FreeExerciseDbEntry[], wantedNames: string[]): string[] {
  const available = new Set(entries.map((entry) => entry.name))
  return wantedNames.filter((name) => !available.has(name))
}

async function readWantedNames(): Promise<string[]> {
  const text = await Bun.file(NAMES_PATH).text()
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
}

async function downloadEntries(): Promise<FreeExerciseDbEntry[]> {
  const response = await fetch(SOURCE_URL)
  if (!response.ok) throw new Error(`Download failed: ${response.status} ${response.statusText}`)
  return (await response.json()) as FreeExerciseDbEntry[]
}

async function main(): Promise<void> {
  const wantedNames = await readWantedNames()
  const entries = await downloadEntries()
  const missing = findMissingNames(entries, wantedNames)
  if (missing.length > 0) {
    console.error(`Names not found in dataset:\n${missing.join('\n')}`)
    process.exit(1)
  }
  const wanted = new Set(wantedNames)
  const extras = (await Bun.file(EXTRAS_PATH).json()) as Exercise[]
  const fixes = (await Bun.file(FIXES_PATH).json()) as InstructionFixes
  const mapped = [...entries.filter((entry) => wanted.has(entry.name)).map(mapExercise), ...extras]
  const exercises = applyInstructionFixes(mapped, fixes).sort((first, second) => first.id.localeCompare(second.id))
  await Bun.write(OUTPUT_PATH, `${JSON.stringify(exercises, null, 2)}\n`)
  console.log(`Wrote ${exercises.length} exercises`)
}

if (import.meta.main) {
  main().catch((error: unknown) => {
    console.error(error)
    process.exit(1)
  })
}
