import seed from '@/exercises/exercise-seed.json'
import type { Exercise } from '@/db/types'
import type { HistorySummary, PastSession } from './history-summary'
import { ALL_SLOTS, inferSplit, resolveSplit, splitFromName } from './splits'
import { describeExercise } from './describe'
import { suggestExercises, type SuggestInput, type Suggestion } from './suggest'

const library = seed as Exercise[]
const byId = new Map(library.map((exercise) => [exercise.id, exercise]))

const BENCH = 'Barbell_Bench_Press_-_Medium_Grip'
const DUMBBELL_BENCH = 'Dumbbell_Bench_Press'
const OHP = 'Standing_Military_Press'
const INCLINE = 'Incline_Dumbbell_Press'
const LATERAL = 'Side_Lateral_Raise'
const PUSHDOWN = 'Triceps_Pushdown_-_Rope_Attachment'
const DIPS = 'Dips_-_Triceps_Version'
const PULLUPS = 'Pullups'
const ROW = 'Bent_Over_Barbell_Row'
const PULLDOWN = 'Wide-Grip_Lat_Pulldown'
const FACE_PULL = 'Face_Pull'
const CURL = 'Barbell_Curl'
const SQUAT = 'Barbell_Squat'
const RDL = 'Romanian_Deadlift'
const LEG_PRESS = 'Leg_Press'
const LEG_CURL = 'Lying_Leg_Curls'
const CALF = 'Standing_Calf_Raises'
const JOG = 'Running_Treadmill'
const PLANK = 'Plank'

const DAY = 86_400_000
const NOW = Date.UTC(2026, 11, 30)

function past(exerciseIds: string[], daysAgo: number, extra: Partial<PastSession> = {}): PastSession {
  return { name: '', startedAt: NOW - daysAgo * DAY, exerciseIds, ...extra }
}

/** A push, pull, legs rotation: `rounds` of each, newest first (legs, pull, push, legs, ...). */
function rotation(rounds: number): HistorySummary {
  const sessions: PastSession[] = []
  for (let round = 0; round < rounds; round++) {
    sessions.push(past([SQUAT, RDL, LEG_PRESS, LEG_CURL, CALF], round * 7 + 1, { name: 'Leg day', templateId: 'legs' }))
    sessions.push(past([PULLUPS, ROW, FACE_PULL, CURL], round * 7 + 3, { name: 'Pull day', templateId: 'pull' }))
    sessions.push(past([BENCH, OHP, INCLINE, LATERAL, PUSHDOWN], round * 7 + 5, { name: 'Push day', templateId: 'push' }))
  }
  return { sessions }
}

const NO_HISTORY: HistorySummary = { sessions: [] }

function suggest(overrides: Partial<SuggestInput>): Suggestion[] {
  return suggestExercises({ context: { kind: 'workout' }, currentIds: [], library, history: NO_HISTORY, ...overrides })
}

function ids(suggestions: Suggestion[]): string[] {
  return suggestions.map((suggestion) => suggestion.exercise.id)
}

function reasonOf(suggestions: Suggestion[], exerciseId: string) {
  return suggestions.find((suggestion) => suggestion.exercise.id === exerciseId)?.reason
}

describe('what may be suggested', () => {
  test('should give the same list for the same input', () => {
    const input = { currentIds: [BENCH, ROW], history: rotation(6) }
    expect(suggest(input)).toEqual(suggest(input))
  })

  test('should give three to five exercises, each once, none of them already there', () => {
    for (const currentIds of [[], [BENCH], [BENCH, OHP, DIPS], [SQUAT, RDL, LEG_PRESS], [JOG]]) {
      for (const history of [NO_HISTORY, rotation(6)]) {
        const found = ids(suggest({ currentIds, history }))
        expect(found.length).toBeGreaterThanOrEqual(3)
        expect(found.length).toBeLessThanOrEqual(5)
        expect(new Set(found).size).toBe(found.length)
        expect(found.filter((id) => currentIds.includes(id))).toEqual([])
      }
    }
  })

  test('should never suggest an archived exercise, even one the person trained', () => {
    const archived = library.map((exercise) => (exercise.id === OHP ? { ...exercise, archived: true } : exercise))
    expect(ids(suggest({ currentIds: [BENCH], history: rotation(6), library: archived }))).not.toContain(OHP)
  })

  test('should still give something when the library is tiny', () => {
    const small = [BENCH, PLANK, CURL].map((id) => byId.get(id)!)
    expect(ids(suggest({ library: small, fit: { level: 3 } })).sort()).toEqual([BENCH, CURL, PLANK].sort())
  })

  test('should give nothing for an empty library', () => {
    expect(suggest({ library: [] })).toEqual([])
  })
})

describe('rule 1: the person\'s own history', () => {
  test('should suggest what was done together with the exercise that is there, and say so', () => {
    const found = suggest({ currentIds: [BENCH], history: rotation(6) })
    expect(ids(found)).toEqual(expect.arrayContaining([OHP, INCLINE, LATERAL, PUSHDOWN]))
    expect(reasonOf(found, INCLINE)).toEqual({ key: 'usuallyWith', name: 'Barbell Bench Press' })
  })

  test('should put first what usually came right after the last exercise', () => {
    const found = suggest({ currentIds: [BENCH], history: rotation(6) })
    expect(found[0].exercise.id).toBe(OHP)
    expect(found[0].reason).toEqual({ key: 'usuallyAfter', name: 'Barbell Bench Press' })
  })

  test('should not take one workout as a habit', () => {
    const once: HistorySummary = { sessions: [past([BENCH, CALF], 2)] }
    expect(reasonOf(suggest({ currentIds: [BENCH], history: once }), CALF)).toBeUndefined()
  })

  test('should take one workout from the same template as enough, and name it', () => {
    const history: HistorySummary = { sessions: [past([BENCH, CALF], 2, { name: 'Odd day', templateId: 'odd' })] }
    const found = suggest({ currentIds: [BENCH], history, templateId: 'odd', name: 'Odd day' })
    expect(reasonOf(found, CALF)).toEqual({ key: 'lastTime', name: 'Odd day' })
  })

  test('should match workouts by name when there is no template', () => {
    const history: HistorySummary = { sessions: [past([BENCH, CALF], 2, { name: 'odd day' })] }
    expect(reasonOf(suggest({ currentIds: [BENCH], history, name: 'Odd day' }), CALF)).toEqual({ key: 'lastTime', name: 'odd day' })
  })

  test('should weigh recent workouts more than old ones', () => {
    const recent = Array.from({ length: 10 }, (_, index) => past([BENCH, 'Butterfly'], index + 1))
    const old = Array.from({ length: 10 }, (_, index) => past([BENCH, 'Cable_Crossover'], index + 100))
    const found = suggest({ currentIds: [BENCH], history: { sessions: [...recent, ...old] } })
    expect(ids(found)).toContain('Butterfly')
    expect(ids(found)).not.toContain('Cable_Crossover')
  })

  test('should keep a habit of two near-identical lifts, but below the rest', () => {
    const sessions = Array.from({ length: 6 }, (_, index) => past([BENCH, DUMBBELL_BENCH, OHP, PUSHDOWN], index * 3 + 1))
    const found = ids(suggest({ currentIds: [BENCH], history: { sessions } }))
    expect(found).toContain(DUMBBELL_BENCH)
    expect(found.indexOf(DUMBBELL_BENCH)).toBeGreaterThan(found.indexOf(PUSHDOWN))
  })

  test('should not suggest the warm-up jog once lifting has started', () => {
    const sessions = Array.from({ length: 6 }, (_, index) => past([JOG, BENCH, OHP, PUSHDOWN], index * 3 + 1))
    expect(ids(suggest({ currentIds: [BENCH], history: { sessions } }))).not.toContain(JOG)
  })

  test('should suggest cardio that usually comes next', () => {
    const sessions = Array.from({ length: 6 }, (_, index) => past([BENCH, 'Rowing_Stationary'], index * 3 + 1))
    expect(ids(suggest({ currentIds: [BENCH], history: { sessions } }))).toContain('Rowing_Stationary')
  })
})

describe('rule 2: training logic', () => {
  test('should suggest triceps and shoulders for a push day that only has chest', () => {
    const found = suggest({ currentIds: [BENCH, INCLINE], fit: { level: 2 } })
    expect(reasonOf(found, PUSHDOWN)).toEqual({ key: 'missing', muscle: 'triceps' })
    expect(found[0].reason).toEqual({ key: 'missing', muscle: 'shoulders' })
    expect(describeExercise(found[0].exercise).pattern).toBe('ohp')
  })

  test('should name a missing muscle once and call the next exercise for it a common choice', () => {
    const found = suggest({ currentIds: [BENCH] })
    const shoulderReasons = found.filter((suggestion) => describeExercise(suggestion.exercise).area === 'shoulders').map((suggestion) => suggestion.reason.key)
    expect(shoulderReasons).toEqual(['missing', 'staple'])
  })

  test('should not suggest a second version of a movement that is already there', () => {
    const found = suggest({ currentIds: [BENCH], fit: { level: 3 } })
    expect(found.map((suggestion) => describeExercise(suggestion.exercise).pattern)).not.toContain('press-flat')
  })

  test('should suggest one exercise per movement', () => {
    const patterns = suggest({ currentIds: [SQUAT] }).map((suggestion) => describeExercise(suggestion.exercise).pattern)
    expect(new Set(patterns).size).toBe(patterns.length)
  })

  test('should suggest a pull-up or a pulldown, not both', () => {
    const sessions = Array.from({ length: 6 }, (_, index) => past([ROW, PULLUPS, PULLDOWN, CURL], index * 3 + 1))
    const families = suggest({ currentIds: [ROW], history: { sessions } }).map((suggestion) => describeExercise(suggestion.exercise).family)
    expect(families.filter((family) => family === 'vertical-pull')).toHaveLength(1)
  })

  test('should balance pressing with a pull in an upper-body session', () => {
    const found = suggest({ currentIds: [BENCH, OHP], name: 'Upper' })
    expect(found[0].reason).toEqual({ key: 'balancePress' })
    expect(describeExercise(found[0].exercise).side).toBe('pull')
  })

  test('should balance pulling with a press in an upper-body session', () => {
    const found = suggest({ currentIds: [PULLUPS, ROW], name: 'Overkropp' })
    expect(found[0].reason).toEqual({ key: 'balancePull' })
  })

  test('should offer rear delts on a pressing day as balance', () => {
    const found = suggest({ currentIds: [BENCH, OHP, INCLINE, PUSHDOWN, LATERAL, 'Cable_Crossover', DIPS], fit: { level: 2 } })
    expect(reasonOf(found, 'Face_Pull')).toEqual({ key: 'balancePress' })
  })

  test('should suggest hamstrings after squats, then the small leg muscles', () => {
    const found = suggest({ currentIds: [SQUAT] })
    expect(found.find((suggestion) => suggestion.reason.key === 'missing')?.reason).toEqual({ key: 'missing', muscle: 'hamstrings' })
    expect(found.map((suggestion) => describeExercise(suggestion.exercise).pattern)).toEqual(expect.arrayContaining(['hinge', 'leg-press', 'leg-curl']))
  })

  test('should not call glutes missing once squats and deadlifts are there', () => {
    const found = suggest({ currentIds: [SQUAT, RDL, LEG_PRESS] })
    expect(found.filter((suggestion) => suggestion.reason.key === 'missing' && suggestion.reason.muscle === 'glutes')).toEqual([])
  })

  test('should put small lifts before big ones late in a session that has turned to small lifts', () => {
    const found = suggest({ currentIds: [BENCH, INCLINE, PUSHDOWN, LATERAL], fit: { level: 2 } })
    expect(describeExercise(found[0].exercise).kind).not.toBe('compound')
  })

  test('should offer a way to finish once the session is long', () => {
    const long = [SQUAT, BENCH, ROW, RDL, OHP, PULLDOWN, LEG_PRESS, INCLINE, CURL, PUSHDOWN, LATERAL, CALF]
    const found = suggest({ currentIds: long })
    expect(found.length).toBeGreaterThanOrEqual(3)
    expect(found[0].reason).toEqual({ key: 'finisher' })
    expect(found.filter((suggestion) => suggestion.reason.key === 'finisher')).toHaveLength(1)
  })

  test('should give the last place to a missing muscle when habits fill the list', () => {
    const sessions = Array.from({ length: 8 }, (_, index) => past([BENCH, INCLINE, 'Cable_Crossover', 'Butterfly', DUMBBELL_BENCH, 'Pushups', LATERAL], index * 3 + 1))
    const found = suggest({ currentIds: [BENCH], history: { sessions } })
    expect(found.at(-1)?.reason.key).toBe('missing')
  })

  test('should keep the habit reason when history and logic agree', () => {
    expect(reasonOf(suggest({ currentIds: [BENCH, OHP, INCLINE, LATERAL], history: rotation(6) }), PUSHDOWN)).toEqual({ key: 'usuallyAfter', name: 'Side Lateral Raise' })
  })
})

describe('level and kit', () => {
  test('should only offer beginner lifts to a person with no history and no stored level', () => {
    for (const currentIds of [[], [BENCH], [SQUAT], [PULLUPS, ROW]]) {
      const levels = suggest({ currentIds }).map((suggestion) => describeExercise(suggestion.exercise).level)
      expect(Math.max(...levels)).toBe(1)
    }
  })

  test('should offer harder lifts at a stored higher level', () => {
    expect(ids(suggest({ fit: { level: 2 } }))).toEqual(expect.arrayContaining([SQUAT, BENCH]))
  })

  test('should take the hardest lift the person has trained as their level', () => {
    const sessions = [past([SQUAT], 1), past([SQUAT], 4)]
    expect(ids(suggest({ currentIds: [SQUAT], history: { sessions } }))).toContain(RDL)
  })

  test('should keep to the stored kit for lifts the person has not trained', () => {
    const found = suggest({ fit: { level: 1, kit: new Set() } })
    expect(found.flatMap((suggestion) => describeExercise(suggestion.exercise).needs)).toEqual([])
    expect(ids(found)).toEqual(expect.arrayContaining(['Bodyweight_Squat', 'Pushups', PLANK]))
  })

  test('should drop the stored kit when the workout already uses other kit', () => {
    const found = suggest({ currentIds: [LEG_PRESS], fit: { level: 1, kit: new Set() } })
    expect(found.some((suggestion) => describeExercise(suggestion.exercise).needs.length > 0)).toBe(true)
  })

  test('should prefer an exercise with a how-to drawing when all else is equal', () => {
    const twins = ['Twin_A', 'Twin_B'].map((id): Exercise => ({ ...byId.get(PLANK)!, id, name: id, isCustom: true }))
    expect(ids(suggest({ library: twins, hasFigure: (id) => id === 'Twin_B' }))[0]).toBe('Twin_B')
  })

  test('should let community popularity break a tie', () => {
    const twins = ['Twin_A', 'Twin_B'].map((id): Exercise => ({ ...byId.get(PLANK)!, id, name: id, isCustom: true }))
    expect(ids(suggest({ library: twins, popularRanks: new Map([['Twin_B', 1]]) }))[0]).toBe('Twin_B')
  })

  test('should prefer a favourite inside a slot', () => {
    const found = ids(suggest({ currentIds: [BENCH], favoriteIds: new Set(['Machine_Shoulder_Military_Press']) }))
    expect(found[0]).toBe('Machine_Shoulder_Military_Press')
  })
})

describe('rule 3: an empty workout', () => {
  test('should give a brand-new person safe staples: legs, a press, a row, a shoulder press, a plank', () => {
    const found = suggest({})
    expect(ids(found)).toEqual(['Leg_Press', 'Machine_Bench_Press', 'Seated_Cable_Rows', 'Dumbbell_Shoulder_Press', PLANK])
    expect(found[0].reason).toEqual({ key: 'goodStart' })
    expect(found[1].reason).toEqual({ key: 'staple', muscle: 'chest' })
  })

  test('should start with the routine that is due, then how the other routines start', () => {
    const found = suggest({ history: rotation(4) })
    expect(ids(found)).toEqual([BENCH, OHP, INCLINE, SQUAT, PULLUPS])
    expect(found[0].reason).toEqual({ key: 'startOf', name: 'Push day' })
    expect(found[1].reason).toEqual({ key: 'lastTime', name: 'Push day' })
    expect(found[3].reason).toEqual({ key: 'startOf', name: 'Leg day' })
  })

  test('should offer the warm-up cardio first when it opens most workouts', () => {
    const sessions = Array.from({ length: 6 }, (_, index) => past([JOG, LEG_PRESS, 'Machine_Bench_Press', 'Seated_Cable_Rows', PLANK], index * 3 + 1, { name: 'Full body' }))
    const found = suggest({ history: { sessions } })
    expect(ids(found)).toEqual([JOG, LEG_PRESS, 'Machine_Bench_Press', 'Seated_Cable_Rows', PLANK])
    expect(found[0].reason).toEqual({ key: 'usualStart' })
  })

  test('should treat a workout with only cardio like an empty one', () => {
    expect(ids(suggest({ currentIds: [JOG], history: rotation(4) }))).toEqual(ids(suggest({ history: rotation(4) })))
    expect(ids(suggest({ currentIds: [JOG] }))).toEqual(ids(suggest({})))
  })

  test('should follow the name of an empty template, with the person\'s own lifts first', () => {
    const found = suggest({ context: { kind: 'template' }, name: 'Upper', history: rotation(4) })
    expect(ids(found).slice(0, 3)).toEqual([BENCH, ROW, OHP])
    expect(found[0].reason).toEqual({ key: 'oftenDo' })
    expect(found.map((suggestion) => describeExercise(suggestion.exercise).side)).not.toContain('legs')
  })

  test('should use the routine itself for an empty workout that carries its name', () => {
    const found = suggest({ history: rotation(4), name: 'Pull day', templateId: 'pull' })
    expect(ids(found).slice(0, 4).sort()).toEqual([PULLUPS, ROW, FACE_PULL, CURL].sort())
  })
})

describe('custom exercises', () => {
  const custom: Exercise = { id: 'own-press', name: 'Landmine Press', group: 'shoulders', equipment: 'barbell', primaryMuscles: ['shoulders'], secondaryMuscles: ['triceps'], instructions: [], setType: 'weight_reps', isCustom: true, archived: false }
  const blank: Exercise = { ...custom, id: 'own-blank', name: 'Mystery', group: 'full_body', primaryMuscles: [], secondaryMuscles: [] }

  test('should count a custom exercise by its muscles', () => {
    const found = suggest({ currentIds: [custom.id], library: [...library, custom] })
    expect(found.some((suggestion) => suggestion.reason.key === 'missing' && suggestion.reason.muscle === 'shoulders')).toBe(false)
    expect(found.some((suggestion) => suggestion.reason.key === 'missing' && suggestion.reason.muscle === 'chest')).toBe(true)
  })

  test('should suggest a custom exercise the person trains with the others', () => {
    const sessions = Array.from({ length: 4 }, (_, index) => past([BENCH, custom.id], index * 3 + 1))
    expect(ids(suggest({ currentIds: [BENCH], history: { sessions }, library: [...library, custom] }))[0]).toBe(custom.id)
  })

  test('should still suggest something when the workout only has exercises with no muscles set', () => {
    expect(suggest({ currentIds: [blank.id], library: [...library, blank] }).length).toBeGreaterThanOrEqual(3)
  })
})

describe('replace', () => {
  function replace(exerciseId: string, overrides: Partial<SuggestInput> = {}): Suggestion[] {
    return suggest({ context: { kind: 'replace', exerciseId }, currentIds: [exerciseId], ...overrides })
  }

  test('should offer the same movement with other equipment first', () => {
    const found = replace(SQUAT)
    expect(describeExercise(found[0].exercise).pattern).toBe('squat')
    expect(found[0].reason).toEqual({ key: 'sameMoveWith', equipment: found[0].exercise.equipment })
    expect(ids(found)).toContain(LEG_PRESS)
    expect(reasonOf(found, LEG_PRESS)).toEqual({ key: 'closeWith', equipment: 'machine' })
  })

  test('should only offer exercises for the same area', () => {
    for (const suggestion of replace(PULLDOWN)) expect(describeExercise(suggestion.exercise).area).toBe('back')
  })

  test('should not offer a deadlift in place of a pulldown, although both are stored under the back', () => {
    const everything = replace(PULLDOWN, { fit: { level: 3 }, limit: 40 })
    expect(ids(everything)).not.toContain('Barbell_Deadlift')
    expect(everything.map((suggestion) => describeExercise(suggestion.exercise).family)).toContain('row')
  })

  test('should say "same movement" without equipment when it is the same', () => {
    expect(reasonOf(replace(PULLDOWN), 'V-Bar_Pulldown')).toEqual({ key: 'sameMove' })
  })

  test('should not offer what is already in the workout', () => {
    expect(ids(replace(SQUAT, { currentIds: [SQUAT, LEG_PRESS] }))).not.toContain(LEG_PRESS)
  })

  test('should spread the alternatives over equipment', () => {
    const counts = new Map<string, number>()
    for (const suggestion of replace(SQUAT)) counts.set(suggestion.exercise.equipment, (counts.get(suggestion.exercise.equipment) ?? 0) + 1)
    expect(Math.max(...counts.values())).toBeLessThanOrEqual(2)
  })

  test('should lean towards alternatives the person has trained', () => {
    const sessions = [past(['Hack_Squat'], 1), past(['Hack_Squat'], 5), past(['Hack_Squat'], 9), past(['Hack_Squat'], 12)]
    expect(ids(replace(SQUAT, { history: { sessions } }))[0]).toBe('Hack_Squat')
  })

  test('should offer other cardio for a cardio exercise', () => {
    const found = replace(JOG)
    expect(found.length).toBeGreaterThanOrEqual(3)
    for (const suggestion of found) expect(suggestion.exercise.group).toBe('cardio')
    expect(found[0].reason).toEqual({ key: 'alsoCardio' })
  })

  test('should give nothing for an exercise that is not in the library', () => {
    expect(replace('gone')).toEqual([])
  })
})

describe('the kind of session', () => {
  const lifts = (...exerciseIds: string[]) => exerciseIds.map((id) => describeExercise(byId.get(id)!))

  test.each([
    [[BENCH, OHP, PUSHDOWN], 'push'],
    [[PULLUPS, ROW, CURL], 'pull'],
    [[PULLUPS, 'Barbell_Deadlift'], 'pull'],
    [[ROW, FACE_PULL], 'pull'],
    [[SQUAT, RDL, CALF], 'legs'],
    [['Barbell_Deadlift'], 'legs'],
    [[BENCH, ROW], 'upper'],
    [[SQUAT, BENCH], 'full'],
    [[CURL, PUSHDOWN], 'arms'],
    [[CURL], 'arms'],
    [[PLANK, 'Crunches'], 'core'],
    [[JOG], 'unknown'],
    [[], 'unknown'],
  ] as const)('should read %j as %s', (exerciseIds, split) => {
    expect(inferSplit(lifts(...exerciseIds))).toBe(split)
  })

  test.each([
    ['Upper', 'upper'],
    ['Overkropp A', 'upper'],
    ['Góra', 'upper'],
    ['Push day', 'push'],
    ['Chest & back', 'upper'],
    ['Bryst og skuldre', 'push'],
    ['Leg day', 'legs'],
    ['Bein', 'legs'],
    ['Nogi i pośladki', 'legs'],
    ['Full body', 'full'],
    ['Helkropp', 'full'],
    ['Push pull legs', 'full'],
    ['Rygg og biceps', 'pull'],
    ['Arms', 'arms'],
    ['Mage', 'core'],
    ['Bench day', undefined],
    ['Monday', undefined],
    [undefined, undefined],
  ] as const)('should read the name %j as %s', (name, split) => {
    expect(splitFromName(name)).toBe(split)
  })

  test('should let the name decide while the exercises fit inside it, and the exercises after that', () => {
    expect(resolveSplit(lifts(BENCH), 'Upper')).toBe('upper')
    expect(resolveSplit(lifts(SQUAT), 'Full body')).toBe('full')
    expect(resolveSplit(lifts(SQUAT), 'Upper')).toBe('legs')
    expect(resolveSplit(lifts(BENCH), undefined)).toBe('push')
  })
})

describe('the slot tables', () => {
  const patterns = new Set(library.map((exercise) => describeExercise(exercise).pattern))

  test('should only name preferred exercises that exist and fit their slot', () => {
    for (const slot of ALL_SLOTS) {
      for (const id of slot.preferred) {
        const exercise = byId.get(id)
        expect(exercise, `${slot.id}: ${id}`).toBeDefined()
        expect(slot.patterns, `${slot.id}: ${id}`).toContain(describeExercise(exercise!).pattern)
      }
    }
  })

  test('should only use movement patterns that some built-in exercise has', () => {
    for (const slot of ALL_SLOTS) for (const pattern of slot.patterns) expect(patterns, `${slot.id}: ${pattern}`).toContain(pattern)
  })
})

describe('describing an exercise', () => {
  test('should read cardio as cardio with no area', () => {
    expect(describeExercise(byId.get(JOG)!)).toMatchObject({ kind: 'cardio', area: undefined, side: 'none' })
  })

  test('should count a deadlift with the legs and a face pull with the pulls', () => {
    expect(describeExercise(byId.get('Barbell_Deadlift')!).side).toBe('legs')
    expect(describeExercise(byId.get(FACE_PULL)!).side).toBe('pull')
  })
})
