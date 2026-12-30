import type { Exercise, Muscle } from '@/db/types'
import { describeExercise, type Described } from './describe'
import type { HistorySummary, PastSession } from './history-summary'
import { inferSplit, resolveSplit, SPLIT_SLOTS, type MuscleLabel, type Slot, type Split } from './splits'

/**
 * SUGGESTED EXERCISES: THE RULES
 *
 * The picker shows 3 to 5 exercises above its list. This file decides which, from what is already in the
 * workout or template, the person's finished workouts, their favourites, and what is normally trained together.
 * It is a pure function: the same input gives the same list.
 *
 * Who may be suggested
 *  - Never an archived exercise, never one that is already there.
 *  - An exercise the person has trained before is always allowed.
 *  - One they have never trained must fit their level and their kit. The level is the one stored by Start with
 *    help, or the hardest level they have trained, whichever is higher; with neither it is level 1 (beginner).
 *    The kit is the one stored by Start with help, unless this workout already uses something outside it.
 *
 * 1. Their own history (weighs most, up to 125 points)
 *  - Every finished workout gets a weight: newer counts more (half as much every 20 workouts back), a workout
 *    from the same template counts 2.5 times, one with the same name 2 times, and the weight is scaled by how
 *    much of today's workout it shares (a same-template or same-name workout counts at least half).
 *  - Together: the weighted share of those workouts that held the exercise, times 100, scaled down a little
 *    when few workouts stand behind it. It needs two workouts, or one from the same template or name,
 *    and a share of at least a fifth.
 *  - Next: the weighted share of workouts where it came right after the last exercise here, times 25
 *    (the second and third after it count a half and a quarter).
 *  - Cardio is only suggested this way when it usually comes next.
 *  - While the workout has fewer than three lifts, a big (compound) lift gets 15 points more.
 *  - The same movement as something already there (a second flat bench press) keeps 30% of its points.
 *
 * 2. Training logic (up to 60 points)
 *  - The kind of session is read from the exercises: push, pull, legs, upper, full body, arms or core. A name
 *    ("Upper", "Bein", "Push day") decides while the exercises still fit inside it.
 *  - Each kind has an ordered list of slots (`SPLIT_SLOTS`): big lifts, second angle, small muscles, core.
 *    Exercises already there fill slots in order. The first open slot scores 1, each later one 0.12 less.
 *  - After three lifts, when the last one was a small one, open big-lift slots count three quarters.
 *    Core and calves count half until the workout has five lifts; from then on they are "a good way to finish".
 *  - Inside a slot the better candidate wins: trained before, a staple, the well-known pick for the slot,
 *    a favourite, popular with others, has a how-to drawing.
 *  - A candidate with the same movement as something already there gets no logic points.
 *
 * 3. An empty workout
 *  - With history: cardio that opens most of their workouts, then the first three lifts of the routine that
 *    is due (of the routines done at least twice in the last 30 workouts, the one trained longest ago), then
 *    the first lift of their other routines, then the rest of the due routine. Training logic only fills up.
 *  - With a name that says what it trains, or a template: the slots of that kind of session.
 *  - With nothing to go on: squat or leg press, a press, a row, a shoulder press, a plank.
 *
 * Choosing the list
 *  - Sort by points; ties keep the library's order. One exercise per movement and its close cousins
 *    (a pull-up or a pulldown, not both). Picks that come from training
 *    logic alone: one per slot, one finisher, at most two per muscle area and kind.
 *  - When a muscle of this kind of session is still missing after that, the last place goes to it.
 *  - Fewer than three: the limits are dropped, then exercises the person does often, then staples.
 *
 * Replace
 *  - Only alternatives for the exercise being replaced: the same movement (60 points), a close cousin (54),
 *    the same area and kind (33), the same area (18), never one that counts as another kind of training
 *    (a deadlift for a pulldown), a little more for the same first muscle. A loaded lift
 *    swapped for a bodyweight one the person has never trained (or back) counts 60% of that. Plus up to 12 for having trained it, 8 for a
 *    staple, and small bonuses for favourites and drawings. At most two per kind of equipment.
 */

export type SuggestContext = { kind: 'workout' | 'template' } | { kind: 'replace'; exerciseId: string }

export type SuggestReason =
  | { key: 'usuallyWith' | 'usuallyAfter' | 'lastTime' | 'startOf' | 'oftenIn'; name: string }
  | { key: 'missing' | 'another' | 'staple' | 'sameMuscle'; muscle: MuscleLabel }
  | { key: 'sameMoveWith' | 'closeWith'; equipment: string }
  | { key: 'balancePress' | 'balancePull' | 'usualStart' | 'goodStart' | 'oftenDo' | 'finisher' | 'sameMove' | 'close' | 'alsoCardio' }

export interface Suggestion {
  exercise: Exercise
  reason: SuggestReason
  score: number
}

/** What Start with help has stored about the person. Both are optional. */
export interface SuggestFit {
  level?: 1 | 2 | 3
  /** The kit at hand; left out when everything is (a gym). */
  kit?: ReadonlySet<string>
}

export interface SuggestInput {
  context: SuggestContext
  /** What is in the workout or template now, in order. */
  currentIds: readonly string[]
  library: readonly Exercise[]
  history: HistorySummary
  favoriteIds?: ReadonlySet<string>
  /** The workout's or template's name, when it is more than the generic one. */
  name?: string
  templateId?: string
  fit?: SuggestFit
  /** Community rank per exercise id, 1 = most popular. */
  popularRanks?: ReadonlyMap<string, number>
  hasFigure?: (exerciseId: string) => boolean
  limit?: number
}

export const SUGGESTION_LIMIT = 5
const MIN_SUGGESTIONS = 3

const RECENCY_HALF_LIFE = 20
const SAME_TEMPLATE_WEIGHT = 2.5
const SAME_NAME_WEIGHT = 2
/** A workout of the same routine counts at least this much, even when it shares nothing with today's yet. */
const SAME_ROUTINE_FLOOR = 0.5
/** Keeps a single matching workout from reading as "always". */
const EVIDENCE_PRIOR = 0.5
const TOGETHER_POINTS = 100
const NEXT_POINTS = 25
const MIN_TOGETHER_SHARE = 0.2
const MIN_SUPPORT = 2
const NEXT_WEIGHTS = [1, 0.5, 0.25]
const USUALLY_AFTER_SHARE = 0.6
const CARDIO_NEXT_SHARE = 0.3
const DUPLICATE_HISTORY_FACTOR = 0.3
/** Early in a session a big lift goes before the small ones. */
const EARLY_COMPOUND_POINTS = 15
/** From here on the reason shown is the habit, not the training logic. */
const HABIT_POINTS = 40

const LOGIC_POINTS = 60
const SLOT_STEP = 0.12
const MIN_SLOT_SCORE = 0.3
const LATE_HEAVY_FACTOR = 0.75
const LATE_SESSION_LIFTS = 3
const FINISHER_AFTER_LIFTS = 5
const EARLY_FINISHER_FACTOR = 0.5
const FAMILIAR_SESSIONS = 4
/** Only the first open slots can claim the reserved "still missing" place. */
const GAP_SLOT_REACH = 4

const ROUTINE_WINDOW = 30
const DUE_ROUTINE_LIFTS = 3
const DUE_POINTS = 100
const DUE_STEP = 8
const OTHER_START_POINTS = 60
const OTHER_START_STEP = 5
const DUE_LATER_POINTS = 50
const DUE_LATER_MIN_SHARE = 0.4
const CARDIO_START_SHARE = 0.6
const CARDIO_START_POINTS = 200

const MAX_PER_AREA_AND_KIND = 2

const REPLACE_SAME_MOVE = 1
const REPLACE_CLOSE = 0.9
/** Swapping a loaded lift for a bodyweight one (or the other way round) changes the session more. */
const REPLACE_OTHER_SET_TYPE_FACTOR = 0.6
const REPLACE_STAPLE_POINTS = 8
const REPLACE_SAME_KIND = 0.55
const REPLACE_SAME_AREA = 0.3
const REPLACE_SAME_MUSCLE_BONUS = 0.1
const REPLACE_FAMILIAR_POINTS = 12
const MAX_PER_EQUIPMENT = 2

const LEG_MUSCLES: ReadonlySet<MuscleLabel> = new Set<Muscle>(['quadriceps', 'hamstrings', 'calves', 'glutes', 'lower_back'])
/** Muscles that squats, deadlifts and lunges train well enough as helpers: not "missing" once one of those is there. */
const HELPED_MUSCLES: ReadonlySet<MuscleLabel> = new Set<Muscle>(['glutes', 'lower_back'])

interface World {
  input: SuggestInput
  described: Map<string, Described>
  libraryOrder: Map<string, number>
  current: Described[]
  currentIds: Set<string>
  /** Current exercises that train a muscle (no cardio). */
  lifts: Described[]
  /** Finished workouts that held each exercise. */
  usage: Map<string, number>
  levelCap: number
  kit: ReadonlySet<string> | undefined
}

interface Candidate {
  described: Described
  history: number
  logic: number
  historyReason?: SuggestReason
  logicReason?: SuggestReason
  slotId?: string
  /** Fills a muscle the session still lacks. */
  gapLabel?: MuscleLabel
  /** The history reason is shown whatever the points say. */
  isHabit?: boolean
  isFinisher?: boolean
}

function fitsKit(described: Described, kit: ReadonlySet<string> | undefined): boolean {
  return !kit || described.needs.every((need) => kit.has(need))
}

function buildWorld(input: SuggestInput): World {
  const described = new Map(input.library.map((exercise) => [exercise.id, describeExercise(exercise)]))
  const libraryOrder = new Map(input.library.map((exercise, index) => [exercise.id, index]))
  const current = input.currentIds.flatMap((id) => described.get(id) ?? [])
  const usage = new Map<string, number>()
  for (const session of input.history.sessions) for (const id of session.exerciseIds) usage.set(id, (usage.get(id) ?? 0) + 1)
  const trainedLevels = [...usage.keys()].map((id) => described.get(id)?.level ?? 1)
  const levelCap = Math.max(1, input.fit?.level ?? 1, ...trainedLevels)
  const storedKit = input.fit?.kit
  const kit = current.every((entry) => fitsKit(entry, storedKit)) ? storedKit : undefined
  return {
    input,
    described,
    libraryOrder,
    current,
    currentIds: new Set(input.currentIds),
    lifts: current.filter((entry) => entry.area !== undefined),
    usage,
    levelCap,
    kit,
  }
}

function isFamiliar(world: World, described: Described): boolean {
  return (world.usage.get(described.exercise.id) ?? 0) > 0
}

/** True when the exercise may be shown at all: see "Who may be suggested". */
function maySuggest(world: World, described: Described): boolean {
  if (described.exercise.archived || world.currentIds.has(described.exercise.id)) return false
  if (isFamiliar(world, described)) return true
  if (described.level > world.levelCap || !fitsKit(described, world.kit)) return false
  return !(described.isBeginnerOnly && world.levelCap > 1)
}

function isDuplicateMove(world: World, described: Described): boolean {
  return world.current.some((entry) => entry.pattern === described.pattern)
}

/** 0 to 1: how good a pick the exercise is, apart from where it is used. */
function quality(world: World, described: Described, slot?: Slot): number {
  const { favoriteIds, popularRanks, hasFigure } = world.input
  const id = described.exercise.id
  const familiar = Math.min(1, (world.usage.get(id) ?? 0) / FAMILIAR_SESSIONS)
  const preferredIndex = slot ? slot.preferred.indexOf(id) : -1
  const preferred = preferredIndex === -1 || !slot ? 0 : 1 - preferredIndex / (slot.preferred.length + 1)
  const patternIndex = slot ? slot.patterns.indexOf(described.pattern) : -1
  const pattern = patternIndex === -1 || !slot ? 0 : 1 - patternIndex / slot.patterns.length
  const rank = popularRanks?.get(id)
  const popular = rank === undefined ? 0 : 1 / (1 + (rank - 1) / 10)
  return (
    0.34 * familiar +
    0.2 * (described.isStaple ? 1 : 0) +
    0.2 * preferred +
    0.08 * (favoriteIds?.has(id) ? 1 : 0) +
    0.07 * popular +
    0.06 * pattern +
    0.05 * (hasFigure?.(id) ? 1 : 0)
  )
}

interface Routine {
  templateId?: string
  name?: string
}

function sameRoutineWeight(session: PastSession, routine: Routine): number {
  if (routine.templateId && session.templateId === routine.templateId) return SAME_TEMPLATE_WEIGHT
  if (routine.name && session.name.toLowerCase() === routine.name.toLowerCase()) return SAME_NAME_WEIGHT
  return 1
}

interface Tally {
  together: number
  next: number
  support: number
  routineSupport: number
  lastRoutineName?: string
  partners: Map<string, number>
}

function emptyTally(): Tally {
  return { together: 0, next: 0, support: 0, routineSupport: 0, partners: new Map() }
}

/** Rule 1: what the person did in earlier workouts that looked like this one. */
function scoreHistory(world: World): Map<string, Candidate> {
  const { input, currentIds } = world
  const anchors = new Set((world.lifts.length > 0 ? world.lifts : world.current).map((entry) => entry.exercise.id))
  const last = world.lifts.at(-1) ?? world.current.at(-1)
  const tallies = new Map<string, Tally>()
  const tallyOf = (id: string) => tallies.get(id) ?? tallies.set(id, emptyTally()).get(id)!
  let weightTotal = 0
  let nextTotal = 0
  let hasSeenRoutine = false

  input.history.sessions.forEach((session, index) => {
    const recency = 0.5 ** (index / RECENCY_HALF_LIFE)
    const routine = sameRoutineWeight(session, input)
    const isSameRoutine = routine > 1
    const shared = session.exerciseIds.filter((id) => anchors.has(id))
    const overlap = anchors.size > 0 ? shared.length / anchors.size : 0
    const weight = recency * routine * Math.max(overlap, isSameRoutine ? SAME_ROUTINE_FLOOR : 0)
    if (weight > 0) {
      weightTotal += weight
      for (const id of session.exerciseIds) {
        if (currentIds.has(id)) continue
        const tally = tallyOf(id)
        tally.together += weight
        tally.support += 1
        if (isSameRoutine) tally.routineSupport += 1
        if (isSameRoutine && !hasSeenRoutine && session.name) tally.lastRoutineName = session.name
        for (const partner of shared) tally.partners.set(partner, (tally.partners.get(partner) ?? 0) + weight)
      }
      if (isSameRoutine) hasSeenRoutine = true
    }
    const lastIndex = last ? session.exerciseIds.indexOf(last.exercise.id) : -1
    if (lastIndex === -1) return
    const nextWeight = recency * routine
    nextTotal += nextWeight
    session.exerciseIds
      .slice(lastIndex + 1)
      .filter((id) => !currentIds.has(id))
      .slice(0, NEXT_WEIGHTS.length)
      .forEach((id, place) => (tallyOf(id).next += nextWeight * NEXT_WEIGHTS[place]))
  })

  const candidates = new Map<string, Candidate>()
  for (const [id, tally] of tallies) {
    const described = world.described.get(id)
    if (!described || !maySuggest(world, described)) continue
    const trust = tally.support / (tally.support + EVIDENCE_PRIOR)
    const togetherShare = (tally.together / weightTotal) * trust
    const nextShare = nextTotal > 0 ? (tally.next / nextTotal) * trust : 0
    const hasSupport = tally.support >= MIN_SUPPORT || tally.routineSupport >= 1
    if (!hasSupport || togetherShare < MIN_TOGETHER_SHARE) continue
    if (described.kind === 'cardio' && world.current.length > 0 && nextShare < CARDIO_NEXT_SHARE) continue
    const isEarlyBigLift = described.kind === 'compound' && world.lifts.length < LATE_SESSION_LIFTS
    const points = TOGETHER_POINTS * togetherShare + NEXT_POINTS * nextShare + (isEarlyBigLift ? EARLY_COMPOUND_POINTS : 0)
    const history = isDuplicateMove(world, described) ? points * DUPLICATE_HISTORY_FACTOR : points
    candidates.set(id, { described, history, logic: 0, historyReason: historyReason(world, tally, nextShare, last) })
  }
  return candidates
}

function historyReason(world: World, tally: Tally, nextShare: number, last: Described | undefined): SuggestReason | undefined {
  if (last && nextShare >= USUALLY_AFTER_SHARE && tally.support >= MIN_SUPPORT) return { key: 'usuallyAfter', name: last.exercise.name }
  if (tally.lastRoutineName) return { key: 'lastTime', name: tally.lastRoutineName }
  const partnerId = [...tally.partners.entries()].sort((first, second) => second[1] - first[1])[0]?.[0]
  const partner = partnerId ? world.described.get(partnerId) : undefined
  return partner ? { key: 'usuallyWith', name: partner.exercise.name } : undefined
}

function routineKey(world: World, session: PastSession): string {
  if (session.templateId) return `template:${session.templateId}`
  if (session.name) return `name:${session.name.toLowerCase()}`
  return `split:${inferSplit(liftsOf(world, session))}`
}

function liftsOf(world: World, session: PastSession): Described[] {
  return session.exerciseIds.flatMap((id) => world.described.get(id) ?? []).filter((entry) => entry.area !== undefined)
}

/**
 * Rule 3, with history: how the person usually starts. Only for a workout with no lifts and no routine to go by.
 * Best first: cardio that opens most workouts, the first lifts of the routine that is due, the first lift of
 * the other routines, then the rest of the due routine.
 */
function scoreUsualStart(world: World): Map<string, Candidate> {
  const candidates = new Map<string, Candidate>()
  const recent = world.input.history.sessions.slice(0, ROUTINE_WINDOW)
  const add = (described: Described | undefined, history: number, historyReason: SuggestReason) => {
    if (!described || !maySuggest(world, described) || candidates.has(described.exercise.id)) return
    candidates.set(described.exercise.id, { described, history, logic: 0, historyReason, isHabit: true })
  }

  const firstCardio = new Map<string, number>()
  for (const session of recent) {
    const first = world.described.get(session.exerciseIds[0])
    if (first?.kind === 'cardio') firstCardio.set(first.exercise.id, (firstCardio.get(first.exercise.id) ?? 0) + 1)
  }
  for (const [id, count] of firstCardio) {
    if (world.current.length === 0 && count / recent.length >= CARDIO_START_SHARE) add(world.described.get(id), CARDIO_START_POINTS, { key: 'usualStart' })
  }

  const routines = new Map<string, { sessions: PastSession[]; latestIndex: number }>()
  recent.forEach((session, index) => {
    const key = routineKey(world, session)
    const known = routines.get(key)
    if (known) known.sessions.push(session)
    else routines.set(key, { sessions: [session], latestIndex: index })
  })
  const regular = [...routines.values()].filter((routine) => routine.sessions.length >= MIN_SUPPORT).sort((first, second) => second.latestIndex - first.latestIndex)
  const [due, ...others] = regular
  if (!due) return candidates
  const latest = due.sessions[0]
  liftsOf(world, latest)
    .slice(0, DUE_ROUTINE_LIFTS)
    .forEach((lift, place) => {
      const reason: SuggestReason = !latest.name ? { key: 'usualStart' } : { key: place === 0 ? 'startOf' : 'lastTime', name: latest.name }
      add(lift, DUE_POINTS - DUE_STEP * place, reason)
    })
  others
    .sort((first, second) => second.sessions.length - first.sessions.length || first.latestIndex - second.latestIndex)
    .forEach((routine, place) => {
      const firstLift = liftsOf(world, routine.sessions[0])[0]
      const reason: SuggestReason = routine.sessions[0].name ? { key: 'startOf', name: routine.sessions[0].name } : { key: 'usualStart' }
      add(firstLift, OTHER_START_POINTS - OTHER_START_STEP * place, reason)
    })
  const held = new Map<string, number>()
  for (const session of due.sessions) for (const id of session.exerciseIds) held.set(id, (held.get(id) ?? 0) + 1)
  for (const [id, count] of held) {
    const described = world.described.get(id)
    const share = count / due.sessions.length
    if (!described?.area || share < DUE_LATER_MIN_SHARE) continue
    const reason: SuggestReason = !latest.name ? { key: 'oftenDo' } : { key: latest.exerciseIds.includes(id) ? 'lastTime' : 'oftenIn', name: latest.name }
    add(described, DUE_LATER_POINTS * share, reason)
  }
  return candidates
}

/** True when a current exercise trains what the label names: leg muscles by primary muscle, the rest by area. */
function covers(described: Described, label: MuscleLabel): boolean {
  if (LEG_MUSCLES.has(label)) {
    const { primaryMuscles, secondaryMuscles } = described.exercise
    const trained: readonly string[] = HELPED_MUSCLES.has(label) ? [...primaryMuscles, ...secondaryMuscles] : primaryMuscles
    return trained.includes(label)
  }
  return described.area === label
}

interface OpenSlot {
  slot: Slot
  score: number
  reason: SuggestReason
  isGap: boolean
}

function slotReason(world: World, split: Split, slot: Slot, namedLabels: Set<MuscleLabel>): { reason: SuggestReason; isGap: boolean } {
  const { lifts } = world
  if (lifts.length === 0) return { reason: { key: 'staple', muscle: slot.label }, isGap: false }
  if (slot.isFinisher && lifts.length >= FINISHER_AFTER_LIFTS) return { reason: { key: 'finisher' }, isGap: false }
  const isMixed = split === 'upper' || split === 'full'
  const hasPush = lifts.some((lift) => lift.side === 'push')
  const hasPull = lifts.some((lift) => lift.side === 'pull')
  if (isMixed && slot.isHeavy && slot.side === 'pull' && hasPush && !hasPull) return { reason: { key: 'balancePress' }, isGap: true }
  if (isMixed && slot.isHeavy && slot.side === 'push' && hasPull && !hasPush) return { reason: { key: 'balancePull' }, isGap: true }
  // Rear delts on a pressing day are there for the shoulders' sake.
  if (slot.id === 'rear' && hasPush && !hasPull) return { reason: { key: 'balancePress' }, isGap: false }
  const isTrainedDirectly = lifts.some((lift) => (LEG_MUSCLES.has(slot.label) ? lift.exercise.primaryMuscles.some((muscle) => muscle === slot.label) : lift.area === slot.label))
  if (isTrainedDirectly) return { reason: { key: 'another', muscle: slot.label }, isGap: false }
  if (lifts.some((lift) => covers(lift, slot.label))) return { reason: { key: 'staple', muscle: slot.label }, isGap: false }
  // The first slot of a missing muscle says so; a later one for the same muscle is just a usual choice.
  if (namedLabels.has(slot.label)) return { reason: { key: 'staple', muscle: slot.label }, isGap: false }
  namedLabels.add(slot.label)
  return { reason: { key: 'missing', muscle: slot.label }, isGap: !slot.isFinisher }
}

/** The slots of this kind of session that nothing fills yet, in order, each with its score and its reason. */
function openSlots(world: World, split: Split): OpenSlot[] {
  const unused = [...world.lifts]
  const open = SPLIT_SLOTS[split].filter((slot) => {
    const fillerIndex = unused.findIndex((lift) => slot.patterns.includes(lift.pattern))
    if (fillerIndex === -1) return true
    unused.splice(fillerIndex, 1)
    return false
  })
  const lastLift = world.lifts.at(-1)
  const isLate = world.lifts.length >= LATE_SESSION_LIFTS && lastLift !== undefined && lastLift.kind !== 'compound'
  const namedLabels = new Set<MuscleLabel>()
  return open.map((slot, place) => {
    const base = Math.max(MIN_SLOT_SCORE, 1 - SLOT_STEP * place)
    const isEarlyFinisher = slot.isFinisher === true && world.lifts.length > 0 && world.lifts.length < FINISHER_AFTER_LIFTS
    const factor = isLate && slot.isHeavy ? LATE_HEAVY_FACTOR : isEarlyFinisher ? EARLY_FINISHER_FACTOR : 1
    return { slot, score: base * factor, ...slotReason(world, split, slot, namedLabels) }
  })
}

/** Rule 2: what a session of this kind still lacks. */
function scoreLogic(world: World, split: Split): Map<string, Candidate> {
  const candidates = new Map<string, Candidate>()
  const open = openSlots(world, split)
  for (const described of world.described.values()) {
    if (!maySuggest(world, described) || isDuplicateMove(world, described)) continue
    const place = open.findIndex(({ slot }) => slot.patterns.includes(described.pattern))
    if (place === -1) continue
    const { slot, score, reason, isGap } = open[place]
    const logic = LOGIC_POINTS * score * (0.5 + 0.5 * quality(world, described, slot))
    const isStarter = world.lifts.length === 0 && place === 0
    const logicReason: SuggestReason = isStarter ? { key: isFamiliar(world, described) ? 'oftenDo' : 'goodStart' } : reason
    candidates.set(described.exercise.id, { described, history: 0, logic, logicReason, slotId: slot.id, gapLabel: isGap && place < GAP_SLOT_REACH ? slot.label : undefined, isFinisher: reason.key === 'finisher' })
  }
  return candidates
}

function total(candidate: Candidate): number {
  return candidate.history + candidate.logic
}

function byPoints(world: World) {
  return (first: Candidate, second: Candidate) =>
    total(second) - total(first) ||
    (world.libraryOrder.get(first.described.exercise.id) ?? 0) - (world.libraryOrder.get(second.described.exercise.id) ?? 0)
}

function toSuggestion(candidate: Candidate): Suggestion {
  const fallback: SuggestReason = candidate.described.area ? { key: 'staple', muscle: candidate.described.area } : { key: 'oftenDo' }
  const isHabit = candidate.isHabit || candidate.history >= HABIT_POINTS || candidate.history >= candidate.logic
  const reason = (isHabit ? candidate.historyReason : undefined) ?? candidate.logicReason ?? candidate.historyReason ?? fallback
  return { exercise: candidate.described.exercise, reason, score: Math.round(total(candidate) * 100) / 100 }
}

function mergeCandidates(...sources: Map<string, Candidate>[]): Candidate[] {
  const merged = new Map<string, Candidate>()
  for (const source of sources) {
    for (const [id, candidate] of source) {
      const known = merged.get(id)
      if (!known) merged.set(id, { ...candidate })
      else merged.set(id, { ...known, ...candidate, history: Math.max(known.history, candidate.history), logic: Math.max(known.logic, candidate.logic), historyReason: known.historyReason ?? candidate.historyReason })
    }
  }
  return [...merged.values()]
}

/** "Choosing the list": the best candidates, spread over movements, slots and muscle areas. */
function choose(ranked: Candidate[], limit: number): Candidate[] {
  const picked: Candidate[] = []
  // Two pull-ups, or a pull-up and a pulldown: one of a movement and of its close cousins is enough.
  const isSameMove = (candidate: Candidate) =>
    picked.some((other) => other.described.pattern === candidate.described.pattern || other.described.family === candidate.described.family)
  for (const candidate of ranked) {
    if (picked.length >= limit) break
    if (isSameMove(candidate)) continue
    const isLogicOnly = candidate.history === 0
    const { area, kind } = candidate.described
    if (isLogicOnly && candidate.slotId && picked.some((other) => other.slotId === candidate.slotId)) continue
    if (isLogicOnly && candidate.isFinisher && picked.some((other) => other.isFinisher)) continue
    const isCalf = candidate.described.pattern === 'calf'
    const hasEnoughAlike = picked.filter((other) => other.described.area === area && other.described.kind === kind && (other.described.pattern === 'calf') === isCalf).length >= MAX_PER_AREA_AND_KIND
    if (isLogicOnly && hasEnoughAlike) continue
    picked.push(candidate)
  }

  const isCovered = (label: MuscleLabel) => picked.some((other) => other.gapLabel === label || covers(other.described, label))
  const gap = ranked.find((candidate) => candidate.gapLabel !== undefined && !isCovered(candidate.gapLabel) && !isSameMove(candidate))
  if (gap) {
    if (picked.length >= limit) picked.pop()
    picked.push({ ...gap, history: 0 })
  }

  // Too few: drop the limits, a second finisher last of all.
  const fewest = Math.min(limit, MIN_SUGGESTIONS)
  const hasFinisher = () => picked.some((other) => other.isFinisher)
  for (const isSecondFinisherFine of [false, true]) {
    for (const candidate of ranked) {
      if (picked.length >= fewest) break
      if (picked.includes(candidate) || isSameMove(candidate)) continue
      if (candidate.isFinisher && hasFinisher() && !isSecondFinisherFine) continue
      if (candidate.slotId && picked.some((other) => other.slotId === candidate.slotId) && !isSecondFinisherFine) continue
      picked.push(candidate)
    }
  }
  return picked
}

/** Last resort, so the section is never empty while the library has something to offer: what the person does most, then staples. */
function fillers(world: World, taken: Candidate[], count: number): Candidate[] {
  const takenIds = new Set(taken.map((candidate) => candidate.described.exercise.id))
  const pool = [...world.described.values()].filter((described) => !takenIds.has(described.exercise.id) && maySuggest(world, described) && described.area !== undefined)
  return pool
    .map((described): Candidate => {
      const isKnown = isFamiliar(world, described)
      const logicReason: SuggestReason = isKnown ? { key: 'oftenDo' } : { key: 'staple', muscle: described.area! }
      return { described, history: 0, logic: 10 * quality(world, described), logicReason }
    })
    .sort(byPoints(world))
    .filter((candidate, index, all) => all.findIndex((other) => other.described.pattern === candidate.described.pattern) === index)
    .slice(0, count)
}

function suggestForAdding(world: World, limit: number): Suggestion[] {
  const { input } = world
  const split = resolveSplit(world.lifts, input.name)
  const history = scoreHistory(world)
  const isTemplate = input.context.kind === 'template'
  const logic = scoreLogic(world, split)
  const isBlankStart = world.lifts.length === 0 && history.size === 0 && !isTemplate
  const usualStart = isBlankStart ? [...scoreUsualStart(world).values()].sort(byPoints(world)) : []
  // How the person starts goes before anything the training logic adds, in its own order.
  const afterStart = mergeCandidates(history, logic).filter((candidate) => !usualStart.some((start) => start.described === candidate.described))
  const ranked = [...usualStart, ...afterStart.sort(byPoints(world))]
  const picked = choose(ranked, limit)
  const missing = Math.min(limit, MIN_SUGGESTIONS) - picked.length
  const all = missing > 0 ? [...picked, ...fillers(world, picked, missing)] : picked
  return all.map(toSuggestion)
}

function replaceCloseness(target: Described, candidate: Described): number {
  if (!target.area) return candidate.exercise.group === target.exercise.group ? REPLACE_SAME_KIND : 0
  if (candidate.pattern === target.pattern) return REPLACE_SAME_MOVE
  if (candidate.family === target.family) return REPLACE_CLOSE
  // A deadlift is stored under the back, but it is no stand-in for a row or a pulldown.
  if (candidate.area !== target.area || candidate.side !== target.side) return 0
  const sameMuscle = candidate.exercise.primaryMuscles[0] === target.exercise.primaryMuscles[0] ? REPLACE_SAME_MUSCLE_BONUS : 0
  return (candidate.kind === target.kind ? REPLACE_SAME_KIND : REPLACE_SAME_AREA) + sameMuscle
}

function replaceReason(target: Described, candidate: Described): SuggestReason {
  const hasOtherKit = candidate.exercise.equipment !== target.exercise.equipment && candidate.exercise.equipment.trim() !== ''
  if (!target.area) return target.kind === 'cardio' ? { key: 'alsoCardio' } : { key: 'sameMuscle', muscle: target.exercise.group }
  if (candidate.pattern === target.pattern) return hasOtherKit ? { key: 'sameMoveWith', equipment: candidate.exercise.equipment } : { key: 'sameMove' }
  if (candidate.family === target.family) return hasOtherKit ? { key: 'closeWith', equipment: candidate.exercise.equipment } : { key: 'close' }
  return { key: 'sameMuscle', muscle: target.area }
}

function suggestReplacements(world: World, exerciseId: string, limit: number): Suggestion[] {
  const target = world.described.get(exerciseId)
  if (!target) return []
  const { favoriteIds } = world.input
  const scored = [...world.described.values()]
    .filter((described) => described.exercise.id !== exerciseId && maySuggest(world, described))
    .flatMap((described) => {
      const closeness = replaceCloseness(target, described)
      if (closeness === 0) return []
      const familiar = Math.min(1, (world.usage.get(described.exercise.id) ?? 0) / FAMILIAR_SESSIONS)
      const sameLoad = described.exercise.setType === target.exercise.setType || familiar > 0 ? 1 : REPLACE_OTHER_SET_TYPE_FACTOR
      const bonus = 10 * quality(world, described) + (favoriteIds?.has(described.exercise.id) ? 2 : 0) + (described.isStaple ? REPLACE_STAPLE_POINTS : 0)
      const score = LOGIC_POINTS * closeness * sameLoad + REPLACE_FAMILIAR_POINTS * familiar + bonus
      return [{ described, score }]
    })
    .sort((first, second) => second.score - first.score || (world.libraryOrder.get(first.described.exercise.id) ?? 0) - (world.libraryOrder.get(second.described.exercise.id) ?? 0))
  const picked: typeof scored = []
  for (const entry of scored) {
    if (picked.length >= limit) break
    const equipment = entry.described.exercise.equipment
    if (picked.filter((other) => other.described.exercise.equipment === equipment).length >= MAX_PER_EQUIPMENT) continue
    picked.push(entry)
  }
  for (const entry of scored) {
    if (picked.length >= Math.min(limit, MIN_SUGGESTIONS)) break
    if (!picked.includes(entry)) picked.push(entry)
  }
  return picked.map(({ described, score }) => ({ exercise: described.exercise, reason: replaceReason(target, described), score: Math.round(score * 100) / 100 }))
}

/** The exercises to offer at the top of the picker, best first. See the rules at the top of this file. */
export function suggestExercises(input: SuggestInput): Suggestion[] {
  const world = buildWorld(input)
  const limit = input.limit ?? SUGGESTION_LIMIT
  if (input.context.kind === 'replace') return suggestReplacements(world, input.context.exerciseId, limit)
  return suggestForAdding(world, limit)
}
