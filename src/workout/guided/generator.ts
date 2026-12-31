import type { Exercise } from '@/db/types'
import { buildWarmupItem, isWarmupExercise, pickWarmup, warmupOptions } from './warmup'
import { fitsEquipment, GUIDED_TARGETS, PULL_TARGETS, PUSH_TARGETS, traitsOf, type ExerciseTraits, type GuidedEquipment, type Kit, type GuidedLevel, type GuidedTarget } from './exercise-traits'

/*
 * HOW START WITH HELP BUILDS A WORKOUT
 *
 * The rules a careful coach would follow, in the order the code applies them.
 *
 *  1. Pool. Only exercises that are not archived, are not cardio, fit the chosen equipment and fit the level.
 *     Equipment is taken at its word: a person ticks what they have (dumbbells, a bench, resistance bands,
 *     a pull-up bar) or "Gym" for everything. Floor exercises always fit. A dumbbell bench press needs dumbbells
 *     and a bench; pull-ups, chin-ups and hanging leg raises need a bar to hang from.
 *     A beginner gets level 1 only (machines, cables, dumbbell basics, bodyweight basics): no free barbell
 *     squat, deadlift or bench, no pull-ups or dips. On a bar a beginner hangs, pulls the shoulder blades down
 *     and raises the knees instead, in two exercises at most, because the grip tires first. Intermediate adds the full lifts. Technical lifts (front squat,
 *     push press, good morning, sumo deadlift) are for advanced plans only. Custom exercises join the pool
 *     when their muscles and equipment fit.
 *  2. Size. Time and level set how many exercises (30 min: 4 to 5, 45 min: 5 to 6, 60 min: 6 to 7), and no
 *     area gets more than its share (4 for chest, back and legs, 3 for the others, 2 for biceps or triceps
 *     when they share the plan with another area).
 *  3. Cover every chosen area first. Walk the chosen areas in coach order (legs, back, chest, core, shoulders,
 *     glutes, biceps, triceps) and give each one its main lift, unless a lift already picked works it as a
 *     helping muscle (a bench press covers triceps). So four exercises can cover a whole body.
 *  4. Then fill the remaining places in the same coach order, which lets push and pull areas take turns:
 *     second leg lift, second back lift, glutes, second chest lift, biceps, triceps and so on.
 *     When both pushing and pulling areas are chosen and the plan already holds more pushes than pulls, the
 *     next place goes to a pull while one is left (at home that is floor work for the back and rear shoulders).
 *  5. Inside an area, movements come in a fixed order: the big compound lift first (press, row or pull-down,
 *     squat), then a second angle (incline press, the other kind of pull, a hip hinge), then isolation.
 *  6. Never two near-identical exercises: a movement pattern (flat press, curl, squat) is used once per plan,
 *     and a close cousin (a second kind of row) loses to a different family while one is free.
 *     After a deadlift, a row with the chest or a hand supported is preferred over a bent-over row.
 *     At most two back exercises done lying face down on the floor, and one when there are weights to row with.
 *  7. Among the exercises that fit a place, prefer ones the person starred, ones they have done before, ones
 *     with a how-to drawing, the common lifts most programmes are built on, and kit that suits the level (machines for beginners, free weights later).
 *     A beginner, and a person who answered "I am not sure", get the common lifts almost always: safe, easy and good comes first.
 *     A small seeded random nudge breaks ties, so "Try another plan" gives another valid plan and the same seed the same plan.
 *  8. Order: heavy compound lifts first, other compounds, then isolation one area at a time, core last.
 *  9. Sets, reps and rest by type and level: heavy compounds 5 to 10 reps with 2 to 3 minutes of rest, other
 *     compounds 8 to 12, isolation 10 to 15 with about a minute, core 10 to 20 reps or a timed hold.
 *     Air squats and glute bridges get 12 to 15 reps: without a load, fewer do little.
 *     Beginners do 2 to 3 sets, intermediate 3, advanced 3 to 4. The first heavy lift gets a warm-up set
 *     (two for advanced). A beginner gets one light warm-up set on the first loaded compound lift instead:
 *     it is a rehearsal of the movement, and the habit is worth learning early.
 * 10. The plan must fit the time, general warm-up included. What goes first matters least: sets from the end, then extra exercises no
 *     chosen area depends on, then rest gets shorter, then compounds drop to 2 sets. A 30 minute plan keeps at
 *     least 4 exercises, 45 minutes 5, 60 minutes 6, when the chosen areas have that many.
 *     An area nothing fits (biceps with no equipment and no pull-up) is reported, never silently dropped.
 * 11. Every plan starts with a general warm-up (`warmup.ts`): about 5 minutes of easy cardio that fits the
 *     equipment. It is a row like any other, so it can be swapped or removed, and it counts in the time.
 * 12. Home plans say what they cannot do. With nothing to pull on (no bar, band or weights) the back only gets
 *     floor work and biceps nothing, so the plan names the one piece of kit that fixes it. With only a bar,
 *     chin-ups stand in for curls. With bands or a bar and no weights, the exercise that uses them wins over the plain floor one.
 */

export type GuidedMinutes = 30 | 45 | 60

export interface GuidedPlanInput {
  targets: readonly GuidedTarget[]
  level: GuidedLevel
  minutes: GuidedMinutes
  /** What the person has. Empty means bodyweight on the floor only. */
  equipment: readonly GuidedEquipment[]
  /** "I am not sure": keep to the well-known, simple exercises only. */
  isEasy?: boolean
  /** The person's exercise library. Archived ones are ignored. */
  exercises: readonly Exercise[]
  favoriteIds?: ReadonlySet<string>
  /** How many finished workouts each exercise was done in. */
  doneCounts?: ReadonlyMap<string, number>
  /** Exercises with a how-to drawing. */
  figureIds?: ReadonlySet<string>
  /** Same input and seed give the same plan. */
  seed: number
}

export interface PlanItem {
  exerciseId: string
  /** The area this exercise mainly trains, or undefined for one the person added by hand that trains none of them. */
  target?: GuidedTarget
  kind: ExerciseTraits['kind']
  /** Working sets, without the warm-up. */
  sets: number
  warmupSets: number
  repsLow?: number
  repsHigh?: number
  /** For timed holds such as the plank. */
  durationSec?: number
  restSec: number
  /** The general warm-up at the start of the plan: all of its sets are warm-up sets and it trains no chosen area. */
  isWarmup?: boolean
}

/** What to tell a person whose kit has nothing to pull on: `any` when they have none, `band` when pull-ups are still too hard. */
export type PullKitTip = 'any' | 'band'

export interface GuidedPlan {
  items: PlanItem[]
  /** Chosen areas that no fitting exercise trains, not even as a helping muscle. */
  uncovered: GuidedTarget[]
  estimatedMinutes: number
  /** Set when back or biceps were asked for and no real pulling exercise fits the equipment. */
  pullKitTip?: PullKitTip
}

const LEVEL_RANK: Readonly<Record<GuidedLevel, number>> = { beginner: 1, intermediate: 2, advanced: 3 }

const EXERCISE_COUNTS: Readonly<Record<GuidedMinutes, Record<GuidedLevel, number>>> = {
  30: { beginner: 4, intermediate: 5, advanced: 5 },
  45: { beginner: 5, intermediate: 6, advanced: 6 },
  60: { beginner: 6, intermediate: 7, advanced: 7 },
}

/**
 * Coach order: every area's first lift before any second one, big muscles before small, push and pull taking turns.
 * A small muscle gets its third exercise before a big one gets a fourth, so two chosen areas share a plan evenly.
 * The number of times an area appears is the most exercises it can get.
 */
const SLOT_ORDER: readonly GuidedTarget[] = [
  'legs', 'back', 'chest', 'core', 'shoulders', 'legs', 'back', 'glutes', 'chest', 'biceps', 'triceps', 'shoulders', 'core',
  'legs', 'glutes', 'back', 'chest', 'biceps', 'triceps', 'shoulders', 'biceps', 'triceps', 'glutes', 'core', 'legs', 'back', 'chest',
]

/** Arms share a plan with bigger areas: two direct exercises each is plenty, a third curl is not. */
const SMALL_TARGETS: ReadonlySet<GuidedTarget> = new Set(['biceps', 'triceps'])
const MAX_SHARED_SMALL_TARGET = 2

/** Areas that big lifts for another area train well enough to count as covered when places are few. */
const HELPED_TARGETS: ReadonlySet<GuidedTarget> = new Set(['shoulders', 'glutes', 'biceps', 'triceps'])

/** Per area, which movement patterns to look for in its first, second, third... place. */
const PATTERN_ORDER: Readonly<Record<GuidedTarget, readonly (readonly string[])[]>> = {
  chest: [['press-flat', 'pushup'], ['press-incline', 'pushup-decline', 'pushup-incline', 'pushup-wide'], ['fly'], ['press-decline', 'pushup-incline', 'pushup-decline', 'pushup-wide', 'pushup-knee']],
  back: [
    ['row-machine', 'row-free', 'row-body', 'pulldown', 'pullup', 'scap-pull', 'prone-pull'],
    ['pulldown', 'pullup', 'chinup', 'row-machine', 'row-free', 'row-body', 'hang', 'scap-pull'],
    ['back-extension', 'pulldown-straight', 'hinge', 'prone-raise'],
    ['shrug', 'pulldown-straight', 'row-machine', 'row-free', 'prone-raise', 'back-extension'],
    ['bird-dog'],
  ],
  shoulders: [['ohp'], ['lateral-raise'], ['rear-delt'], ['front-raise', 'upright-row']],
  biceps: [['curl'], ['curl-hammer'], ['curl-supported']],
  triceps: [['pushdown'], ['triceps-overhead', 'triceps-lying'], ['triceps-press', 'triceps-kickback']],
  legs: [['squat', 'leg-press'], ['hinge'], ['lunge', 'leg-press', 'squat'], ['leg-curl', 'leg-extension', 'wall-sit'], ['calf', 'leg-extension', 'leg-curl', 'adduction']],
  glutes: [['hip-thrust'], ['glute-kickback', 'abduction'], ['abduction', 'glute-kickback', 'flutter-kick', 'hip-thrust-single']],
  core: [['plank', 'dead-bug', 'crunch', 'hollow'], ['leg-raise', 'crunch', 'bicycle-crunch'], ['rotation', 'side-plank', 'anti-rotation', 'oblique-crunch', 'climber', 'rollout']],
}

const SCORE = {
  favorite: 5,
  perTimeDone: 0.75,
  doneCap: 4.5,
  figure: 2,
  staple: 2,
  /** For a beginner the well-known lift wins over everything but a favourite. */
  easyStaple: 7,
  usedFamily: -6,
  jitter: 2.5,
  /** Swapping: how much a replacement of the same pattern, family or kind is preferred. */
  samePattern: 8,
  sameFamily: 5,
  sameKind: 3,
}

/** Kit that suits a beginner: guided paths first. */
const BEGINNER_KIT_SCORE: Readonly<Record<string, number>> = { machine: 3.5, cable: 3, 'body only': 1, bands: 1, dumbbell: 0.5, kettlebells: 0.5 }
const PRACTISED_COMPOUND_SCORE: Readonly<Record<GuidedLevel, number>> = { beginner: 0, intermediate: 1.5, advanced: 2.5 }
const TECHNICAL_COMPOUND_SCORE = 1.5
/** With weights at hand, a plain push-up, air squat or band curl is a weaker pick than its loaded version. */
const BODYWEIGHT_WITH_KIT_SCORE = -4
const ADVANCED_HEAVY_SCORE = 1
/**
 * Bands or a bar ticked and no weights: the band row, band press or pull-up is the loaded version, so it beats the plain floor move.
 * More than a how-to drawing and the random nudge together, so the kit a person ticked always shows up.
 */
const HOME_KIT_SCORE = 5
const HOME_KIT: readonly Kit[] = ['bands', 'pullup-bar']

/** With no curl at hand, these train an area hard enough to take its place: a chin-up is the biceps lift on a bar. */
const STAND_INS: Readonly<Partial<Record<GuidedTarget, readonly string[]>>> = { biceps: ['Chin-Up'] }

type ByLevel<Value> = Readonly<Record<GuidedLevel, Value>>

const SETS: Readonly<Record<ExerciseTraits['kind'], ByLevel<number>>> = {
  compound: { beginner: 3, intermediate: 3, advanced: 4 },
  isolation: { beginner: 2, intermediate: 3, advanced: 3 },
  core: { beginner: 2, intermediate: 3, advanced: 3 },
}
const MIN_SETS: Readonly<Record<ExerciseTraits['kind'], ByLevel<number>>> = {
  compound: { beginner: 2, intermediate: 3, advanced: 3 },
  isolation: { beginner: 2, intermediate: 2, advanced: 2 },
  core: { beginner: 2, intermediate: 2, advanced: 2 },
}
/** When the chosen areas need fewer exercises than the time allows, each exercise gets one more set, up to this. */
const MAX_SETS: ByLevel<number> = { beginner: 3, intermediate: 4, advanced: 5 }

type RepRange = readonly [number, number]
const REPS = {
  heavy: { beginner: [8, 10], intermediate: [6, 8], advanced: [5, 8] },
  compound: { beginner: [10, 12], intermediate: [8, 10], advanced: [8, 10] },
  bodyweightCompound: { beginner: [8, 10], intermediate: [10, 12], advanced: [12, 15] },
  hardBodyweight: { beginner: [5, 8], intermediate: [5, 8], advanced: [8, 10] },
  isolation: { beginner: [12, 15], intermediate: [10, 12], advanced: [10, 12] },
  calf: { beginner: [12, 15], intermediate: [12, 15], advanced: [12, 15] },
  core: { beginner: [10, 12], intermediate: [12, 15], advanced: [15, 20] },
} satisfies Record<string, ByLevel<RepRange>>

const HOLD_SEC: ByLevel<number> = { beginner: 30, intermediate: 45, advanced: 60 }
/** Hanging from a bar: the grip gives out long before a plank would, so the holds are shorter. */
const HANG_HOLD_SEC: ByLevel<number> = { beginner: 15, intermediate: 30, advanced: 45 }
const HANG_IDS: ReadonlySet<string> = new Set(['gs_Dead_Hang'])
const REST_SEC = {
  heavy: { beginner: 120, intermediate: 150, advanced: 180 },
  compound: { beginner: 90, intermediate: 120, advanced: 120 },
  /** Push-ups, air squats and lunges: lighter than a loaded lift, so the breath comes back sooner. */
  bodyweight: { beginner: 60, intermediate: 75, advanced: 90 },
  isolation: { beginner: 60, intermediate: 60, advanced: 75 },
  core: { beginner: 45, intermediate: 45, advanced: 60 },
} satisfies Record<string, ByLevel<number>>

/** Pull-ups, dips on bars and diamond push-ups: a few hard reps, not a set of 12. */
const HARD_BODYWEIGHT_IDS: ReadonlySet<string> = new Set(['Pullups', 'Chin-Up', 'Dips_-_Triceps_Version', 'gs_Diamond_Push_Up'])

/** Light floor moves without a load: more reps, or the set is over before it does anything. */
const EASY_BODYWEIGHT_IDS: ReadonlySet<string> = new Set(['Bodyweight_Squat', 'gs_Glute_Bridge', 'gs_Band_Glute_Bridge'])
const EASY_BODYWEIGHT_REPS: RepRange = [12, 15]

/** A beginner's moves on a bar are done hanging, so a set is a few good reps: the grip sets the limit, not the muscle. */
const BAR_BASICS_REPS: Readonly<Record<string, RepRange>> = { gs_Scapular_Pull_Up: [6, 8], gs_Hanging_Knee_Raise: [6, 10] }
/** Everything a beginner does hanging from a bar. A plan holds two at most, so the hands last the whole workout. */
const BAR_BASICS_IDS: ReadonlySet<string> = new Set(['gs_Dead_Hang', 'gs_Scapular_Pull_Up', 'gs_Hanging_Knee_Raise'])
const MAX_BAR_BASICS = 2

/** Back work lying face down on the floor. They feel alike, so a plan holds two at most, and one when there are weights to row with. */
const FLOOR_BACK_IDS: ReadonlySet<string> = new Set(['Superman', 'gs_Superman_Pull', 'gs_Reverse_Snow_Angel'])
const MAX_FLOOR_BACK = { withWeights: 1, without: 2 }

const WORK_SEC_PER_SET = 40
const WARMUP_SET_SEC = 75
const SETUP_SEC_PER_EXERCISE = 60
/** A plan may run this much over the asked time before sets are taken off. */
const TIME_SLACK = 1.04
const ESTIMATE_STEP_MIN = 5
const WARMUP_SETS: ByLevel<number> = { beginner: 1, intermediate: 1, advanced: 2 }

interface Candidate {
  exercise: Exercise
  traits: ExerciseTraits
}

/** A small, fast, seedable random number generator (mulberry32). */
function seededUnit(seed: number): number {
  let state = (seed + 0x6d2b79f5) | 0
  state = Math.imul(state ^ (state >>> 15), state | 1)
  state ^= state + Math.imul(state ^ (state >>> 7), state | 61)
  return ((state ^ (state >>> 14)) >>> 0) / 4294967296
}

function hashText(text: string): number {
  let hash = 2166136261
  for (let index = 0; index < text.length; index += 1) hash = Math.imul(hash ^ text.charCodeAt(index), 16777619)
  return hash
}

/** The same exercise gets the same nudge for one seed, whatever order the pool is in. */
function jitterFor(seed: number, exerciseId: string): number {
  return seededUnit(hashText(exerciseId) ^ Math.imul(seed + 1, 0x9e3779b1)) * SCORE.jitter
}

function buildPool(input: GuidedPlanInput): Candidate[] {
  const maxLevel = LEVEL_RANK[input.level]
  return input.exercises.flatMap((exercise) => {
    if (exercise.archived) return []
    const traits = traitsOf(exercise)
    if (!traits || traits.level > maxLevel || (traits.isBeginnerOnly && input.level !== 'beginner')) return []
    if (!fitsEquipment(traits.needs, input.equipment)) return []
    if (input.isEasy && !traits.isStaple) return []
    return [{ exercise, traits }]
  })
}

/** True when loaded versions of the basic lifts are at hand, so a plain push-up or air squat is the weaker pick. */
function hasWeights(equipment: readonly GuidedEquipment[]): boolean {
  return equipment.includes('gym') || equipment.includes('dumbbells')
}

function tasteScore(candidate: Candidate, input: GuidedPlanInput): number {
  const { exercise, traits } = candidate
  const isPlainBodyweight = traits.needs.every((kit) => kit === 'bench' || kit === 'bands') && traits.kind !== 'core'
  const usesHomeKit = !hasWeights(input.equipment) && HOME_KIT.some((kit) => traits.needs.includes(kit))
  const kit = (isPlainBodyweight && hasWeights(input.equipment) ? BODYWEIGHT_WITH_KIT_SCORE : 0) + (usesHomeKit ? HOME_KIT_SCORE : 0)
  if (input.level === 'beginner') return kit + (BEGINNER_KIT_SCORE[exercise.equipment] ?? 0)
  if (traits.kind !== 'compound') return kit
  return kit + practisedScore(traits, input.level)
}

function practisedScore(traits: ExerciseTraits, level: GuidedLevel): number {
  const practised = traits.level === 2 ? PRACTISED_COMPOUND_SCORE[level] : traits.level === 3 ? TECHNICAL_COMPOUND_SCORE : 0
  return practised + (level === 'advanced' && traits.isHeavy ? ADVANCED_HEAVY_SCORE : 0)
}

/** A beginner, and a person who is not sure what to pick, get the lifts everybody knows. */
function stapleScore(input: GuidedPlanInput): number {
  return input.isEasy || input.level === 'beginner' ? SCORE.easyStaple : SCORE.staple
}

function baseScore(candidate: Candidate, input: GuidedPlanInput): number {
  const { id } = candidate.exercise
  const done = Math.min(SCORE.doneCap, (input.doneCounts?.get(id) ?? 0) * SCORE.perTimeDone)
  return (
    (input.favoriteIds?.has(id) ? SCORE.favorite : 0) +
    done +
    (input.figureIds?.has(id) ? SCORE.figure : 0) +
    (candidate.traits.isStaple ? stapleScore(input) : 0) +
    tasteScore(candidate, input) +
    jitterFor(input.seed, id)
  )
}

function byScore(scores: Map<string, number>) {
  return (first: Candidate, second: Candidate) =>
    (scores.get(second.exercise.id) ?? 0) - (scores.get(first.exercise.id) ?? 0) || first.exercise.id.localeCompare(second.exercise.id)
}

interface Picked extends Candidate {
  /** The area whose place this exercise fills (it may be a helping muscle of the exercise when nothing trains it directly). */
  forTarget: GuidedTarget
}

/** Rows that are held up by the lower back: after a deadlift, a supported row is the better choice. */
const BENT_OVER_ROWS: ReadonlySet<string> = new Set(['Bent_Over_Barbell_Row', 'Bent_Over_Two-Dumbbell_Row', 'Reverse_Grip_Bent-Over_Rows', 'T-Bar_Row_with_Handle'])

/** Rule 4, last part: with a deadlift in the plan, a bent-over row gives its place to the best supported row. */
function spareLowerBack(picked: Picked[], pool: Candidate[], input: GuidedPlanInput): Picked[] {
  if (!picked.some((entry) => entry.traits.pattern === 'hinge')) return picked
  return picked.map((entry) => {
    if (!BENT_OVER_ROWS.has(entry.exercise.id)) return entry
    const usedIds = new Set(picked.map((other) => other.exercise.id))
    const usedPatterns = new Set(picked.filter((other) => other !== entry).map((other) => other.traits.pattern))
    const supported = pool.filter(
      (candidate) => candidate.traits.family === entry.traits.family && !BENT_OVER_ROWS.has(candidate.exercise.id) && !usedIds.has(candidate.exercise.id) && !usedPatterns.has(candidate.traits.pattern),
    )
    const scores = new Map(supported.map((candidate) => [candidate.exercise.id, baseScore(candidate, input)]))
    const [best] = [...supported].sort(byScore(scores))
    return best ? { ...best, forTarget: entry.forTarget } : entry
  })
}

interface PickState {
  picked: Picked[]
  countByTarget: Map<GuidedTarget, number>
}

/** The best exercise for the next place of an area, or undefined when nothing new fits. */
function pickFor(target: GuidedTarget, pool: Candidate[], state: PickState, input: GuidedPlanInput): Candidate | undefined {
  const usedIds = new Set(state.picked.map((entry) => entry.exercise.id))
  const usedPatterns = new Set(state.picked.map((entry) => entry.traits.pattern))
  const usedFamilies = new Set(state.picked.map((entry) => entry.traits.family))
  const maxFloorBack = hasWeights(input.equipment) ? MAX_FLOOR_BACK.withWeights : MAX_FLOOR_BACK.without
  const hasFloorBack = state.picked.filter((entry) => FLOOR_BACK_IDS.has(entry.exercise.id)).length >= maxFloorBack
  const hasBarBasics = state.picked.filter((entry) => BAR_BASICS_IDS.has(entry.exercise.id)).length >= MAX_BAR_BASICS
  const isFree = (candidate: Candidate) =>
    !usedIds.has(candidate.exercise.id) &&
    !usedPatterns.has(candidate.traits.pattern) &&
    !(hasFloorBack && FLOOR_BACK_IDS.has(candidate.exercise.id)) &&
    !(hasBarBasics && BAR_BASICS_IDS.has(candidate.exercise.id))
  const direct = pool.filter((candidate) => candidate.traits.target === target && isFree(candidate))
  const scores = new Map<string, number>()
  const score = (candidate: Candidate) => baseScore(candidate, input) + (usedFamilies.has(candidate.traits.family) ? SCORE.usedFamily : 0)
  const best = (candidates: Candidate[]) => {
    for (const candidate of candidates) scores.set(candidate.exercise.id, score(candidate))
    return [...candidates].sort(byScore(scores))[0]
  }

  const tiers = PATTERN_ORDER[target]
  const place = state.countByTarget.get(target) ?? 0
  const tierOrder = tiers.map((_, index) => (Math.min(place, tiers.length - 1) + index) % tiers.length)
  for (const tierIndex of tierOrder) {
    const fitting = direct.filter((candidate) => tiers[tierIndex].includes(candidate.traits.pattern))
    if (fitting.length > 0) return best(fitting)
  }
  if (direct.length > 0) return best(direct)
  const standIns = pool.filter((candidate) => STAND_INS[target]?.includes(candidate.exercise.id) && isFree(candidate))
  if (place === 0 && standIns.length > 0) return best(standIns)
  // Nothing trains this area directly with the chosen kit: unless a picked lift works it already, take one that does as a helping muscle.
  if (place > 0 || isCovered(target, state.picked)) return undefined
  const helping = pool.filter((candidate) => candidate.traits.kind === 'compound' && candidate.traits.secondaryTargets.includes(target) && isFree(candidate))
  return helping.length > 0 ? best(helping) : undefined
}

function isCovered(target: GuidedTarget, picked: Picked[]): boolean {
  return picked.some((entry) => entry.forTarget === target || entry.traits.target === target || entry.traits.secondaryTargets.includes(target))
}

function addPick(state: PickState, target: GuidedTarget, candidate: Candidate): void {
  state.picked.push({ ...candidate, forTarget: target })
  state.countByTarget.set(target, (state.countByTarget.get(target) ?? 0) + 1)
}

/** The most exercises an area can get: the number of places it has in the coach order. */
function maxPlaces(target: GuidedTarget): number {
  return SLOT_ORDER.filter((slot) => slot === target).length
}

function hasRoom(target: GuidedTarget, state: PickState, chosen: ReadonlySet<GuidedTarget>): boolean {
  const held = state.countByTarget.get(target) ?? 0
  if (chosen.size > 1 && SMALL_TARGETS.has(target) && held >= MAX_SHARED_SMALL_TARGET) return false
  return held < maxPlaces(target)
}

function leansPush(picked: Picked[]): boolean {
  const count = (side: ExerciseTraits['side']) => picked.filter((entry) => entry.traits.side === side).length
  return count('push') > count('pull')
}

/** Rule 4, last part: the next pull a plan can take, looking at the chosen areas in coach order. */
function pickPull(pullPool: Candidate[], state: PickState, input: GuidedPlanInput, chosen: ReadonlySet<GuidedTarget>): Picked | undefined {
  for (const target of new Set(SLOT_ORDER)) {
    if (!chosen.has(target) || !hasRoom(target, state, chosen)) continue
    const candidate = pickFor(target, pullPool, state, input)
    if (candidate) return { ...candidate, forTarget: target }
  }
  return undefined
}

function pickExercises(input: GuidedPlanInput, pool: Candidate[], count: number): Picked[] {
  const chosen = new Set(input.targets)
  const keepsSidesEven = input.targets.some((target) => PUSH_TARGETS.has(target)) && input.targets.some((target) => PULL_TARGETS.has(target))
  const pullPool = keepsSidesEven ? pool.filter((candidate) => candidate.traits.side === 'pull') : []
  const state: PickState = { picked: [], countByTarget: new Map() }
  // Rule 3: every chosen area gets its main lift, unless a lift already picked works it.
  for (const target of new Set(SLOT_ORDER)) {
    if (state.picked.length >= count) break
    if (!chosen.has(target) || (HELPED_TARGETS.has(target) && isCovered(target, state.picked))) continue
    const candidate = pickFor(target, pool, state, input)
    if (candidate) addPick(state, target, candidate)
  }
  // Rule 4: fill what is left in coach order.
  const placesUsed = new Map<GuidedTarget, number>()
  for (const target of SLOT_ORDER) {
    if (state.picked.length >= count) break
    if (!chosen.has(target)) continue
    const place = placesUsed.get(target) ?? 0
    placesUsed.set(target, place + 1)
    if (place < (state.countByTarget.get(target) ?? 0)) continue
    if (chosen.size > 1 && SMALL_TARGETS.has(target) && (state.countByTarget.get(target) ?? 0) >= MAX_SHARED_SMALL_TARGET) continue
    const candidate = pickFor(target, pool, state, input)
    // A push that would tip the plan further gives its place to a pull. Its area comes round again in the coach order.
    const pull = candidate?.traits.side === 'push' && leansPush(state.picked) ? pickPull(pullPool, state, input, chosen) : undefined
    if (pull) addPick(state, pull.forTarget, pull)
    else if (candidate) addPick(state, target, candidate)
  }
  return state.picked
}

function repRange(exercise: Exercise, traits: ExerciseTraits, level: GuidedLevel): RepRange {
  const barBasics = BAR_BASICS_REPS[exercise.id]
  if (barBasics) return barBasics
  if (traits.kind === 'core') return REPS.core[level]
  if (traits.pattern === 'calf') return REPS.calf[level]
  if (traits.kind === 'isolation') return REPS.isolation[level]
  if (HARD_BODYWEIGHT_IDS.has(exercise.id)) return REPS.hardBodyweight[level]
  if (EASY_BODYWEIGHT_IDS.has(exercise.id)) return EASY_BODYWEIGHT_REPS
  if (exercise.setType === 'bodyweight_reps') return REPS.bodyweightCompound[level]
  return traits.isHeavy ? REPS.heavy[level] : REPS.compound[level]
}

function restFor(exercise: Exercise, traits: ExerciseTraits, level: GuidedLevel): number {
  if (traits.kind !== 'compound') return REST_SEC[traits.kind][level]
  if (exercise.setType === 'bodyweight_reps' && !HARD_BODYWEIGHT_IDS.has(exercise.id)) return REST_SEC.bodyweight[level]
  return traits.isHeavy ? REST_SEC.heavy[level] : REST_SEC.compound[level]
}

/** Sets, reps and rest for one exercise at a level. Also used when the person adds or swaps an exercise by hand. */
export function buildPlanItem(exercise: Exercise, level: GuidedLevel): PlanItem {
  const traits = traitsOf(exercise)
  const kind = traits?.kind ?? 'isolation'
  const item: PlanItem = {
    exerciseId: exercise.id,
    target: traits?.target,
    kind,
    sets: exercise.setType === 'distance_time' ? 1 : SETS[kind][level],
    warmupSets: 0,
    restSec: traits ? restFor(exercise, traits, level) : REST_SEC.isolation[level],
  }
  if (exercise.setType === 'time') return { ...item, durationSec: (HANG_IDS.has(exercise.id) ? HANG_HOLD_SEC : HOLD_SEC)[level] }
  if (exercise.setType === 'distance_time' || exercise.setType === 'weight_distance') return item
  const [repsLow, repsHigh] = traits ? repRange(exercise, traits, level) : REPS.isolation[level]
  return { ...item, repsLow, repsHigh }
}

function itemSeconds(item: PlanItem): number {
  const perSet = (item.durationSec ?? WORK_SEC_PER_SET) + item.restSec
  return item.sets * perSet + item.warmupSets * WARMUP_SET_SEC + SETUP_SEC_PER_EXERCISE
}

/** How long a plan takes, rounded to five minutes. */
export function estimateMinutes(items: readonly PlanItem[]): number {
  const minutes = items.reduce((total, item) => total + itemSeconds(item), 0) / 60
  return Math.max(ESTIMATE_STEP_MIN, Math.round(minutes / ESTIMATE_STEP_MIN) * ESTIMATE_STEP_MIN)
}

function totalSeconds(items: readonly PlanItem[]): number {
  return items.reduce((total, item) => total + itemSeconds(item), 0)
}

/** Isolation work is grouped by area, big muscles first, so a muscle is finished before the next one starts. */
const ISOLATION_ORDER: readonly GuidedTarget[] = ['legs', 'glutes', 'back', 'chest', 'shoulders', 'biceps', 'triceps', 'core']

/** Rule 8: heavy compounds, other compounds, isolation by area, core. Inside a group the pick order stays. */
function inTrainingOrder(picked: Picked[]): Picked[] {
  const rank = (entry: Picked) => {
    if (entry.traits.kind === 'compound') return entry.traits.isHeavy ? 0 : 1
    return entry.traits.kind === 'isolation' ? 10 + ISOLATION_ORDER.indexOf(entry.forTarget) : 100
  }
  return picked.map((entry, index) => ({ entry, index })).sort((first, second) => rank(first.entry) - rank(second.entry) || first.index - second.index).map(({ entry }) => entry)
}

/** How many exercises a full plan keeps, whatever the level: below this, rests get shorter before an exercise goes. */
const KEPT_EXERCISES: Readonly<Record<GuidedMinutes, number>> = { 30: 4, 45: 5, 60: 6 }
/** The rest a lift gets when time is short. */
const SHORT_REST_SEC = { heavy: 120, compound: 90, isolation: 45, core: 30 }
const SHORT_ON_TIME_COMPOUND_SETS = 2

/** `budgetSec` is the time left for lifting once the general warm-up is taken off. */
function isOverTime(items: readonly PlanItem[], budgetSec: number): boolean {
  return totalSeconds(items) > budgetSec * TIME_SLACK
}

/** Takes one set at a time off the last exercise that still has more than its floor, until the plan fits or none has. */
function trimSets(items: PlanItem[], budgetSec: number, floor: (item: PlanItem) => number): PlanItem[] {
  const trimmed = items.map((item) => ({ ...item }))
  while (isOverTime(trimmed, budgetSec)) {
    const trimmable = [...trimmed].reverse().find((item) => item.sets > floor(item))
    if (!trimmable) break
    trimmable.sets -= 1
  }
  return trimmed
}

/** Drops the exercises picked last, one at a time, while the plan is too long and `canDrop` allows it. */
function dropExercises(items: PlanItem[], picked: Picked[], budgetSec: number, canDrop: (remaining: Picked[]) => boolean): PlanItem[] {
  let kept = items
  for (const entry of [...picked].reverse()) {
    if (!isOverTime(kept, budgetSec) || kept.length <= 1) break
    const remaining = picked.filter((other) => other !== entry && kept.some((item) => item.exerciseId === other.exercise.id))
    if (canDrop(remaining)) kept = kept.filter((item) => item.exerciseId !== entry.exercise.id)
  }
  return kept
}

function shortRest(item: PlanItem, entry: Picked | undefined): number {
  const short = item.kind === 'compound' ? (entry?.traits.isHeavy ? SHORT_REST_SEC.heavy : SHORT_REST_SEC.compound) : SHORT_REST_SEC[item.kind]
  return Math.min(item.restSec, short)
}

/**
 * Rule 10: make the plan fit the time, giving up the least important thing first. Sets come off from the end, then
 * extra exercises that no chosen area depends on, then rest gets shorter, then compound lifts go down to 2 sets,
 * and only then does an exercise go that leaves an area without one.
 */
function fitToTime(items: PlanItem[], picked: Picked[], targets: readonly GuidedTarget[], level: GuidedLevel, minutes: GuidedMinutes, budgetSec: number): PlanItem[] {
  const byExercise = new Map(picked.map((entry) => [entry.exercise.id, entry]))
  const keepsCoverage = (remaining: Picked[]) => remaining.length >= KEPT_EXERCISES[minutes] && targets.every((target) => !isCovered(target, picked) || isCovered(target, remaining))
  let fitted = trimSets(items, budgetSec, (item) => MIN_SETS[item.kind][level])
  fitted = dropExercises(fitted, picked, budgetSec, keepsCoverage)
  if (!isOverTime(fitted, budgetSec)) return fitted
  fitted = fitted.map((item) => ({ ...item, restSec: shortRest(item, byExercise.get(item.exerciseId)) }))
  fitted = trimSets(fitted, budgetSec, (item) => (item.kind === 'compound' ? SHORT_ON_TIME_COMPOUND_SETS : MIN_SETS[item.kind][level]))
  return dropExercises(fitted, picked, budgetSec, () => true)
}

/** A short plan (one small area, a long session) gets one more set per exercise while the time allows. */
function spendSpareTime(items: PlanItem[], wantedCount: number, level: GuidedLevel, budgetSec: number): PlanItem[] {
  if (items.length >= wantedCount) return items
  const longer = items.map((item) => (item.durationSec === undefined && item.sets < MAX_SETS[level] ? { ...item, sets: item.sets + 1 } : item))
  return totalSeconds(longer) <= budgetSec ? longer : items
}

/** A lift with a load on it, where a lighter first set is a real rehearsal. Push-ups and pull-ups have none to take off. */
function isLoadedCompound(exercise: Exercise, traits: ExerciseTraits | undefined): boolean {
  return traits?.kind === 'compound' && exercise.setType === 'weight_reps'
}

/** Rule 9, last part: ramp-up sets on the first heavy lift, or for a beginner one light set on the first loaded compound. */
function withWarmupSets(items: PlanItem[], picked: Picked[], level: GuidedLevel): PlanItem[] {
  const firstHeavy = picked.find((entry) => entry.traits.isHeavy)
  const first = firstHeavy ?? (level === 'beginner' ? picked.find((entry) => isLoadedCompound(entry.exercise, entry.traits)) : undefined)
  if (!first) return items
  return items.map((item) => (item.exerciseId === first.exercise.id ? { ...item, warmupSets: WARMUP_SETS[level] } : item))
}

/** Rule 12: back or biceps were asked for, and nothing in the pool is a real pull (a row, a pull-up, a pull-down). */
function pullKitTipFor(input: GuidedPlanInput, pool: Candidate[]): PullKitTip | undefined {
  if (input.equipment.includes('gym') || (!input.targets.includes('back') && !input.targets.includes('biceps'))) return undefined
  if (pool.some((candidate) => candidate.traits.kind === 'compound' && candidate.traits.target === 'back')) return undefined
  return input.equipment.includes('pullup-bar') ? 'band' : 'any'
}

/** Builds a workout for the chosen areas, level, time and equipment. Pure: the same input gives the same plan. */
export function generatePlan(input: GuidedPlanInput): GuidedPlan {
  const targets = GUIDED_TARGETS.filter((target) => input.targets.includes(target))
  const pool = buildPool(input)
  const wantedCount = EXERCISE_COUNTS[input.minutes][input.level]
  const picked = spareLowerBack(pickExercises({ ...input, targets }, pool, wantedCount), pool, input)
  const ordered = inTrainingOrder(picked)
  const drafted = withWarmupSets(ordered.map((entry) => buildPlanItem(entry.exercise, input.level)), ordered, input.level)
  const warmup = pickWarmup({ ...input, targets })
  const budgetSec = input.minutes * 60 - (warmup ? itemSeconds(warmup) : 0)
  const lifts = spendSpareTime(fitToTime(drafted, picked, targets, input.level, input.minutes, budgetSec), wantedCount, input.level, budgetSec)
  const kept = picked.filter((entry) => lifts.some((item) => item.exerciseId === entry.exercise.id))
  // A plan with nothing to lift is no plan: the warm-up only goes in front of real work.
  const items = warmup && lifts.length > 0 ? [warmup, ...lifts] : lifts
  const plan: GuidedPlan = { items, uncovered: targets.filter((target) => !isCovered(target, kept)), estimatedMinutes: estimateMinutes(items) }
  const pullKitTip = pullKitTipFor({ ...input, targets }, pool)
  return pullKitTip ? { ...plan, pullKitTip } : plan
}

function planKey(plan: GuidedPlan): string {
  return plan.items.map((item) => item.exerciseId).join('|')
}

const SHUFFLE_ATTEMPTS = 12

/** The next seed whose plan holds other exercises than the current one. Gives up when the pool has no second plan. */
export function shufflePlan(input: GuidedPlanInput, current: GuidedPlan): { plan: GuidedPlan; seed: number } {
  const currentKey = planKey(current)
  for (let attempt = 1; attempt <= SHUFFLE_ATTEMPTS; attempt += 1) {
    const seed = input.seed + attempt
    const plan = generatePlan({ ...input, seed })
    if (planKey(plan) !== currentKey) return { plan, seed }
  }
  return { plan: current, seed: input.seed }
}

/**
 * Exercises that could take the place of one row, best first: the same area, not already in the plan, no movement
 * pattern another row uses. The closest movement comes first, so a swapped bench press is still a press.
 */
export function swapOptions(input: GuidedPlanInput, items: readonly PlanItem[], index: number): Exercise[] {
  const current = items[index]
  if (current?.isWarmup) return warmupOptions(input).filter((exercise) => !items.some((item) => item.exerciseId === exercise.id))
  if (!current?.target) return []
  const byId = new Map(input.exercises.map((exercise) => [exercise.id, exercise]))
  const currentExercise = byId.get(current.exerciseId)
  const currentTraits = currentExercise ? traitsOf(currentExercise) : undefined
  const others = items.filter((_, itemIndex) => itemIndex !== index)
  const usedIds = new Set(items.map((item) => item.exerciseId))
  const usedPatterns = new Set(others.flatMap((item) => {
    const exercise = byId.get(item.exerciseId)
    return (exercise && traitsOf(exercise)?.pattern) ?? []
  }))
  const scores = new Map<string, number>()
  const candidates = buildPool(input).filter(
    ({ exercise, traits }) => traits.target === current.target && !usedIds.has(exercise.id) && !usedPatterns.has(traits.pattern),
  )
  for (const candidate of candidates) {
    const { traits } = candidate
    const closeness =
      (traits.pattern === currentTraits?.pattern ? SCORE.samePattern : 0) +
      (traits.family === currentTraits?.family ? SCORE.sameFamily : 0) +
      (traits.kind === current.kind ? SCORE.sameKind : 0)
    scores.set(candidate.exercise.id, baseScore(candidate, input) + closeness)
  }
  return candidates.sort(byScore(scores)).map((candidate) => candidate.exercise)
}

/**
 * The row that takes another row's place: sets, reps and rest for the new exercise at this level. The set count
 * the plan settled on is kept when both are the same kind of exercise, and warm-up sets only stay on a heavy lift
 * (for a beginner, on any loaded compound). The general warm-up row stays a warm-up when cardio takes its place.
 */
export function replacePlanItem(current: PlanItem, exercise: Exercise, level: GuidedLevel): PlanItem {
  if (current.isWarmup && isWarmupExercise(exercise)) return buildWarmupItem(exercise)
  const traits = traitsOf(exercise)
  const next = { ...buildPlanItem(exercise, level), target: traits?.target ?? current.target }
  const isSameKind = next.kind === current.kind && next.durationSec === undefined && current.durationSec === undefined
  const keepsWarmupSets = traits?.isHeavy || (level === 'beginner' && isLoadedCompound(exercise, traits))
  return { ...next, sets: isSameKind ? current.sets : next.sets, warmupSets: keepsWarmupSets ? current.warmupSets : 0 }
}
