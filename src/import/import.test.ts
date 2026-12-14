import { createDb, type GetStrongDb } from '@/db/db'
import type { Exercise } from '@/db/types'
import { resetLocaleForTests } from '@/i18n/locale-store'
import { parseCsv } from './csv-parse'
import { parseHevyCsv } from './hevy-csv'
import { guessGroup, importWorkouts, inferSetType, NEW_EXERCISE, planImport } from './import-workouts'
import { parseStrongCsv, parseStrongDurationSec } from './strong-csv'

const STRONG_CLASSIC = `Date,Workout Name,Duration,Exercise Name,Set Order,Weight,Reps,Distance,Seconds,Notes,Workout Notes,RPE
2024-01-15 08:30:00,"Push, heavy",1h 5m,Bench Press (Barbell),W,40,10,0,0,,Felt good,
2024-01-15 08:30:00,"Push, heavy",1h 5m,Bench Press (Barbell),1,100,5,0,0,Paused reps,Felt good,8
2024-01-15 08:30:00,"Push, heavy",1h 5m,Bench Press (Barbell),Rest Timer,0,0,0,90,,Felt good,
2024-01-15 08:30:00,"Push, heavy",1h 5m,Plank,1,0,0,0,60,,Felt good,
`

const STRONG_NEW = `Workout #;Date;Workout Name;Duration (sec);Exercise Name;Set Order;Weight (lbs);Reps;RPE;Distance (meters);Seconds;Notes;Workout Notes
1;2024-02-01 18:00:00;Legs;3600;Squat (Barbell);1;225;5;;;;;
`

const HEVY = `"title","start_time","end_time","description","exercise_title","superset_id","exercise_notes","set_index","set_type","weight_kg","reps","distance_km","duration_seconds","rpe"
"Pull","15 Jan 2024, 18:00","15 Jan 2024, 19:10","","Lat Pulldown (Cable)","0","","0","warmup","30","12","","",""
"Pull","15 Jan 2024, 18:00","15 Jan 2024, 19:10","","Lat Pulldown (Cable)","0","","1","normal","60","10","","","8.5"
"Pull","15 Jan 2024, 18:00","15 Jan 2024, 19:10","","Bicep Curl (Dumbbell)","0","","0","dropset","12","10","","",""
`

describe('parseCsv', () => {
  it('should keep quoted commas and escaped quotes inside a cell', () => {
    expect(parseCsv('a,b\n"x, ""y""",2\n')).toEqual([['a', 'b'], ['x, "y"', '2']])
  })

  it('should split on semicolons when the header uses them', () => {
    expect(parseCsv('a;b\r\n1;2')).toEqual([['a', 'b'], ['1', '2']])
  })
})

describe('parseStrongCsv', () => {
  it('should group rows into one workout with its duration and notes', () => {
    const [workout] = parseStrongCsv(STRONG_CLASSIC, 'kg')
    expect(workout).toMatchObject({ name: 'Push, heavy', comment: 'Felt good', endedAt: workout.startedAt + 65 * 60_000 })
  })

  it('should read warm-ups, RPE and set notes and skip rest timer rows', () => {
    const [workout] = parseStrongCsv(STRONG_CLASSIC, 'kg')
    expect(workout.exercises[0]).toMatchObject({
      name: 'Bench Press (Barbell)',
      note: 'Paused reps',
      sets: [{ kind: 'warmup', weightKg: 40, reps: 10 }, { kind: 'normal', weightKg: 100, reps: 5, rpe: 8 }],
    })
  })

  it('should keep a timed exercise with only seconds', () => {
    const [workout] = parseStrongCsv(STRONG_CLASSIC, 'kg')
    expect(workout.exercises[1].sets).toEqual([expect.objectContaining({ durationSec: 60 })])
  })

  it('should convert pounds when the header says lbs', () => {
    const [workout] = parseStrongCsv(STRONG_NEW, 'kg')
    expect(workout.exercises[0].sets[0].weightKg).toBeCloseTo(102.06, 1)
  })

  it('should read duration in seconds when the header says sec', () => {
    const [workout] = parseStrongCsv(STRONG_NEW, 'kg')
    expect(workout.endedAt - workout.startedAt).toBe(3_600_000)
  })

  it('should reject a file that is not a Strong export', () => {
    expect(() => parseStrongCsv(HEVY, 'kg')).toThrow(/Strong export/)
  })

  it('should read hours and minutes from a duration text', () => {
    expect(parseStrongDurationSec('1h 5m', false)).toBe(3900)
  })
})

describe('parseHevyCsv', () => {
  it('should read start and end times', () => {
    const [workout] = parseHevyCsv(HEVY)
    expect(workout.endedAt - workout.startedAt).toBe(70 * 60_000)
  })

  it('should map set types and keep the superset key', () => {
    const [workout] = parseHevyCsv(HEVY)
    expect(workout.exercises.map((exercise) => [exercise.sets[0].kind, exercise.supersetKey])).toEqual([
      ['warmup', '0'],
      ['drop', '0'],
    ])
  })

  it('should reject a file that is not a Hevy export', () => {
    expect(() => parseHevyCsv(STRONG_CLASSIC)).toThrow(/Hevy export/)
  })
})

describe('inferSetType and guessGroup', () => {
  it('should infer weight and reps', () => {
    expect(inferSetType([{ kind: 'normal', weightKg: 20, reps: 5 }])).toBe('weight_reps')
  })

  it('should infer time when only seconds are logged', () => {
    expect(inferSetType([{ kind: 'normal', durationSec: 60 }])).toBe('time')
  })

  it('should guess arms for a curl', () => {
    expect(guessGroup('Bicep Curl (Dumbbell)')).toBe('arms')
  })
})

describe('importWorkouts', () => {
  let db: GetStrongDb
  const bench: Exercise = {
    id: 'bench',
    name: 'Barbell Bench Press',
    group: 'chest',
    equipment: 'barbell',
    primaryMuscles: ['chest'],
    secondaryMuscles: [],
    instructions: [],
    setType: 'weight_reps',
    isCustom: false,
    archived: false,
  }

  beforeEach(async () => {
    db = createDb(`import-${crypto.randomUUID()}`)
    await db.exercises.add(bench)
  })

  afterEach(() => db.close())

  it('should match "Bench Press (Barbell)" to the built-in Barbell Bench Press', async () => {
    await importWorkouts(db, parseStrongCsv(STRONG_CLASSIC, 'kg'))
    expect(await db.sets.where('exerciseId').equals('bench').count()).toBe(2)
  })

  it('should create a custom exercise for an unknown name', async () => {
    const result = await importWorkouts(db, parseStrongCsv(STRONG_CLASSIC, 'kg'))
    const plank = (await db.exercises.toArray()).find((exercise) => exercise.name === 'Plank')
    expect([result.newExercises, plank?.setType, plank?.isCustom]).toEqual([1, 'time', true])
  })

  it('should save finished sessions with done sets', async () => {
    await importWorkouts(db, parseStrongCsv(STRONG_CLASSIC, 'kg'))
    const sets = await db.sets.toArray()
    expect(sets.every((set) => set.done)).toBe(true)
  })

  it('should skip workouts that were imported before', async () => {
    const workouts = parseStrongCsv(STRONG_CLASSIC, 'kg')
    await importWorkouts(db, workouts)
    expect(await importWorkouts(db, workouts)).toEqual({ workouts: 0, skipped: 1, newExercises: 0, relinkedExercises: 0, relinkedWorkouts: 0 })
  })

  it('should link Hevy supersets with one shared id', async () => {
    await importWorkouts(db, parseHevyCsv(HEVY))
    const supersetIds = (await db.sessionExercises.toArray()).map((row) => row.supersetId)
    expect(new Set(supersetIds).size).toBe(1)
  })

  async function addEarlierImport(name: string): Promise<void> {
    await db.exercises.add({ ...bench, id: 'earlier-custom', name, isCustom: true })
    await db.sessions.add({ id: 'old-session', name: 'Push, heavy', startedAt: 1, endedAt: 2, comment: '' })
    await db.sessionExercises.add({ id: 'old-entry', sessionId: 'old-session', exerciseId: 'earlier-custom', order: 0, note: '' })
    await db.sets.add({ id: 'old-set', sessionId: 'old-session', sessionExerciseId: 'old-entry', exerciseId: 'earlier-custom', order: 0, done: true })
  }

  it('should move workouts from an exercise an earlier import created onto the matched app exercise', async () => {
    await addEarlierImport('Bench Press (Barbell)')
    const result = await importWorkouts(db, parseStrongCsv(STRONG_CLASSIC, 'kg'))
    expect([result.relinkedExercises, result.relinkedWorkouts, (await db.sets.get('old-set'))?.exerciseId, await db.exercises.get('earlier-custom')]).toEqual([
      1,
      1,
      'bench',
      undefined,
    ])
  })

  it('should link an imported exercise to the one the person picked', async () => {
    await importWorkouts(db, parseStrongCsv(STRONG_CLASSIC, 'kg'), {
      choices: { 'Bench Press (Barbell)': 'bench', Plank: 'bench' },
      isAddingWorkouts: true,
      isRelinkingEarlierImports: true,
      isKeepingNotes: true,
    })
    expect(await db.exercises.count()).toBe(1)
  })

  it('should reuse the earlier imported exercise instead of a duplicate when the person picks new', async () => {
    await addEarlierImport('Plank')
    await importWorkouts(db, parseStrongCsv(STRONG_CLASSIC, 'kg'), {
      choices: { 'Bench Press (Barbell)': 'bench', Plank: NEW_EXERCISE },
      isAddingWorkouts: true,
      isRelinkingEarlierImports: true,
      isKeepingNotes: true,
    })
    expect((await db.exercises.toArray()).filter((exercise) => exercise.name === 'Plank')).toHaveLength(1)
  })

  it('should only relink earlier imports when adding workouts is turned off', async () => {
    const result = await importWorkouts(db, parseStrongCsv(STRONG_CLASSIC, 'kg'), {
      choices: {},
      isAddingWorkouts: false,
      isRelinkingEarlierImports: true,
      isKeepingNotes: true,
    })
    expect([result.workouts, await db.sessions.count()]).toEqual([0, 0])
  })

  it('should leave out notes when the person turns them off', async () => {
    await importWorkouts(db, parseStrongCsv(STRONG_CLASSIC, 'kg'), {
      choices: {},
      isAddingWorkouts: true,
      isRelinkingEarlierImports: true,
      isKeepingNotes: false,
    })
    expect((await db.sessions.toArray())[0].comment).toBe('')
  })
})

describe('planImport', () => {
  let db: GetStrongDb

  beforeEach(async () => {
    db = createDb(`plan-${crypto.randomUUID()}`)
    await db.exercises.add({ id: 'bench', name: 'Barbell Bench Press', group: 'chest', equipment: 'barbell', primaryMuscles: [], secondaryMuscles: [], instructions: [], setType: 'weight_reps', isCustom: false, archived: false })
  })

  afterEach(() => db.close())

  it('should list each imported exercise once with how many workouts use it and its match', async () => {
    const plan = await planImport(db, parseStrongCsv(STRONG_CLASSIC, 'kg'))
    expect(plan.exercises.map(({ name, workoutCount, match }) => [name, workoutCount, match.exerciseId])).toEqual([
      ['Bench Press (Barbell)', 1, 'bench'],
      ['Plank', 1, undefined],
    ])
  })

  it('should count workouts already on this device separately from new ones', async () => {
    const workouts = parseStrongCsv(STRONG_CLASSIC, 'kg')
    await importWorkouts(db, workouts)
    const plan = await planImport(db, workouts)
    expect([plan.newWorkoutCount, plan.existingWorkoutCount]).toEqual([0, 1])
  })

  it('should not suggest an exercise an earlier import created as a match for the file', async () => {
    await db.exercises.add({ id: 'earlier-plank', name: 'Plank', group: 'core', equipment: 'body only', primaryMuscles: [], secondaryMuscles: [], instructions: [], setType: 'time', isCustom: true, archived: false })
    const plan = await planImport(db, parseStrongCsv(STRONG_CLASSIC, 'kg'))
    expect(plan.exercises.flatMap((summary) => [summary.match.exerciseId, ...summary.match.candidateIds]).includes('earlier-plank')).toBe(false)
  })

  it('should list which exercises came from an earlier import', async () => {
    await db.exercises.add({ id: 'earlier-plank', name: 'Plank', group: 'core', equipment: 'body only', primaryMuscles: [], secondaryMuscles: [], instructions: [], setType: 'time', isCustom: true, archived: false })
    expect((await planImport(db, parseStrongCsv(STRONG_CLASSIC, 'kg'))).earlierImportIds).toEqual(['earlier-plank'])
  })
})

describe('import while the app is in Norwegian', () => {
  const BENCH_ID = 'Barbell_Bench_Press_-_Medium_Grip'
  let db: GetStrongDb

  beforeEach(async () => {
    resetLocaleForTests('nb')
    db = createDb(`import-nb-${crypto.randomUUID()}`)
    await db.exercises.add({ id: BENCH_ID, name: 'Benkpress med stang', group: 'chest', equipment: 'barbell', primaryMuscles: [], secondaryMuscles: [], instructions: [], setType: 'weight_reps', isCustom: false, archived: false })
  })

  afterEach(() => {
    db.close()
    resetLocaleForTests('en')
  })

  it('should match the English Strong name to a built-in exercise stored under its Norwegian name', async () => {
    const plan = await planImport(db, parseStrongCsv(STRONG_CLASSIC, 'kg'))
    expect(plan.exercises[0].match).toMatchObject({ exerciseId: BENCH_ID, confidence: 'sure' })
  })

  it('should log the sets on the Norwegian-named built-in exercise', async () => {
    await importWorkouts(db, parseStrongCsv(STRONG_CLASSIC, 'kg'))
    expect(await db.sets.where('exerciseId').equals(BENCH_ID).count()).toBe(2)
  })
})
