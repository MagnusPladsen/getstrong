import type { Exercise, Muscle } from '@/db/types'

/** The muscle areas a person can ask Start with help to train. Arms are split, because "chest and triceps" is a common pairing. */
export const GUIDED_TARGETS = ['chest', 'back', 'shoulders', 'biceps', 'triceps', 'legs', 'glutes', 'core'] as const
export type GuidedTarget = (typeof GUIDED_TARGETS)[number]

export type GuidedLevel = 'beginner' | 'intermediate' | 'advanced'
export type GuidedEquipment = 'gym' | 'dumbbells' | 'bodyweight'
export type ExerciseKind = 'compound' | 'isolation' | 'core'
export type MovementSide = 'push' | 'pull' | 'none'

/** The muscles each area lights up on the body diagram. */
export const TARGET_MUSCLES: Readonly<Record<GuidedTarget, Muscle[]>> = {
  chest: ['chest'],
  back: ['lats', 'middle_back', 'lower_back', 'traps'],
  shoulders: ['shoulders'],
  biceps: ['biceps'],
  triceps: ['triceps'],
  legs: ['quadriceps', 'hamstrings', 'calves', 'adductors'],
  glutes: ['glutes'],
  core: ['abdominals'],
}

const MUSCLE_TARGET: Readonly<Partial<Record<Muscle, GuidedTarget>>> = {
  abdominals: 'core',
  abductors: 'glutes',
  adductors: 'legs',
  biceps: 'biceps',
  calves: 'legs',
  chest: 'chest',
  glutes: 'glutes',
  hamstrings: 'legs',
  lats: 'back',
  lower_back: 'back',
  middle_back: 'back',
  quadriceps: 'legs',
  shoulders: 'shoulders',
  traps: 'back',
  triceps: 'triceps',
}

/** The area a muscle belongs to, if Start with help offers it (forearms and neck are not offered). */
export function targetOfMuscle(muscle: Muscle): GuidedTarget | undefined {
  return MUSCLE_TARGET[muscle]
}

interface PatternInfo {
  kind: ExerciseKind
  /** Patterns of one family are close cousins (two kinds of row): a plan avoids a second one while another family is free. */
  family?: string
}

/**
 * Movement patterns. Two exercises with the same pattern are near-identical (barbell and dumbbell bench press),
 * so a plan never holds two of them.
 */
const PATTERNS = {
  'press-flat': { kind: 'compound', family: 'press' },
  'press-incline': { kind: 'compound', family: 'press-incline' },
  'press-decline': { kind: 'compound', family: 'press' },
  pushup: { kind: 'compound', family: 'press' },
  'pushup-incline': { kind: 'compound', family: 'press' },
  'pushup-decline': { kind: 'compound', family: 'press-incline' },
  fly: { kind: 'isolation' },
  pullover: { kind: 'isolation' },
  'row-free': { kind: 'compound', family: 'row' },
  'row-machine': { kind: 'compound', family: 'row' },
  'row-body': { kind: 'compound', family: 'row' },
  pulldown: { kind: 'compound', family: 'vertical-pull' },
  pullup: { kind: 'compound', family: 'vertical-pull' },
  'pulldown-straight': { kind: 'isolation' },
  shrug: { kind: 'isolation' },
  'back-extension': { kind: 'isolation' },
  ohp: { kind: 'compound' },
  'lateral-raise': { kind: 'isolation' },
  'front-raise': { kind: 'isolation' },
  'rear-delt': { kind: 'isolation' },
  'upright-row': { kind: 'compound' },
  curl: { kind: 'isolation' },
  'curl-hammer': { kind: 'isolation' },
  'curl-supported': { kind: 'isolation' },
  pushdown: { kind: 'isolation' },
  'triceps-overhead': { kind: 'isolation' },
  'triceps-lying': { kind: 'isolation' },
  'triceps-press': { kind: 'compound' },
  'triceps-kickback': { kind: 'isolation' },
  squat: { kind: 'compound', family: 'knee' },
  'leg-press': { kind: 'compound', family: 'knee' },
  lunge: { kind: 'compound' },
  hinge: { kind: 'compound' },
  'leg-curl': { kind: 'isolation' },
  'leg-extension': { kind: 'isolation' },
  calf: { kind: 'isolation' },
  adduction: { kind: 'isolation' },
  abduction: { kind: 'isolation' },
  'hip-thrust': { kind: 'compound' },
  'glute-kickback': { kind: 'isolation' },
  'flutter-kick': { kind: 'isolation' },
  crunch: { kind: 'core' },
  'oblique-crunch': { kind: 'core' },
  'leg-raise': { kind: 'core' },
  plank: { kind: 'core' },
  'side-plank': { kind: 'core' },
  rotation: { kind: 'core' },
  'anti-rotation': { kind: 'core' },
  'dead-bug': { kind: 'core' },
  rollout: { kind: 'core' },
  'bicycle-crunch': { kind: 'core' },
  climber: { kind: 'core' },
} satisfies Record<string, PatternInfo>

export type Pattern = keyof typeof PATTERNS

/** The movement pattern of every built-in exercise that Start with help may suggest. Cardio, carries and wrist work are left out. */
const BUILT_IN_PATTERNS: Readonly<Record<string, Pattern>> = {
  Ab_Crunch_Machine: 'crunch',
  Ab_Roller: 'rollout',
  Air_Bike: 'bicycle-crunch',
  Arnold_Dumbbell_Press: 'ohp',
  'Barbell_Bench_Press_-_Medium_Grip': 'press-flat',
  Barbell_Curl: 'curl',
  Barbell_Deadlift: 'hinge',
  Barbell_Glute_Bridge: 'hip-thrust',
  Barbell_Hip_Thrust: 'hip-thrust',
  'Barbell_Incline_Bench_Press_-_Medium_Grip': 'press-incline',
  Barbell_Lunge: 'lunge',
  Barbell_Shrug: 'shrug',
  Barbell_Squat: 'squat',
  Bench_Dips: 'triceps-press',
  Bent_Over_Barbell_Row: 'row-free',
  'Bent_Over_Two-Dumbbell_Row': 'row-free',
  Bodyweight_Squat: 'squat',
  Box_Squat: 'squat',
  Butterfly: 'fly',
  Cable_Crossover: 'fly',
  Cable_Crunch: 'crunch',
  'Cable_Hammer_Curls_-_Rope_Attachment': 'curl-hammer',
  Cable_Rear_Delt_Fly: 'rear-delt',
  Cable_Rope_Overhead_Triceps_Extension: 'triceps-overhead',
  Cable_Russian_Twists: 'rotation',
  Cable_Seated_Lateral_Raise: 'lateral-raise',
  Calf_Press_On_The_Leg_Press_Machine: 'calf',
  'Chin-Up': 'pullup',
  'Close-Grip_Barbell_Bench_Press': 'triceps-press',
  Concentration_Curls: 'curl-supported',
  Crunches: 'crunch',
  Dead_Bug: 'dead-bug',
  Decline_Barbell_Bench_Press: 'press-decline',
  Decline_Crunch: 'crunch',
  Decline_Dumbbell_Bench_Press: 'press-decline',
  'Decline_Push-Up': 'pushup-decline',
  'Dips_-_Triceps_Version': 'triceps-press',
  Dumbbell_Bench_Press: 'press-flat',
  Dumbbell_Bicep_Curl: 'curl',
  Dumbbell_Flyes: 'fly',
  Dumbbell_Lunges: 'lunge',
  Dumbbell_Shoulder_Press: 'ohp',
  Dumbbell_Shrug: 'shrug',
  Dumbbell_Step_Ups: 'lunge',
  'EZ-Bar_Curl': 'curl',
  'EZ-Bar_Skullcrusher': 'triceps-lying',
  Face_Pull: 'rear-delt',
  Flat_Bench_Lying_Leg_Raise: 'leg-raise',
  Flutter_Kicks: 'flutter-kick',
  Front_Barbell_Squat: 'squat',
  Front_Dumbbell_Raise: 'front-raise',
  Glute_Kickback: 'glute-kickback',
  Goblet_Squat: 'squat',
  Good_Morning: 'hinge',
  gs_Assisted_Pull_Up_Machine: 'pulldown',
  gs_Bulgarian_Split_Squat: 'lunge',
  gs_Machine_Lateral_Raise: 'lateral-raise',
  Hack_Squat: 'squat',
  Hammer_Curls: 'curl-hammer',
  Hanging_Leg_Raise: 'leg-raise',
  Hyperextensions_Back_Extensions: 'back-extension',
  Incline_Cable_Chest_Press: 'press-incline',
  Incline_Dumbbell_Curl: 'curl-supported',
  Incline_Dumbbell_Flyes: 'fly',
  Incline_Dumbbell_Press: 'press-incline',
  'Incline_Push-Up': 'pushup-incline',
  Inverted_Row: 'row-body',
  Knee_Hip_Raise_On_Parallel_Bars: 'leg-raise',
  Leg_Extensions: 'leg-extension',
  Leg_Press: 'leg-press',
  Leverage_High_Row: 'row-machine',
  Leverage_Iso_Row: 'row-machine',
  Low_Cable_Crossover: 'fly',
  Lying_Leg_Curls: 'leg-curl',
  Lying_Triceps_Press: 'triceps-lying',
  Machine_Bench_Press: 'press-flat',
  Machine_Bicep_Curl: 'curl',
  Machine_Shoulder_Military_Press: 'ohp',
  Machine_Triceps_Extension: 'pushdown',
  Mountain_Climbers: 'climber',
  Oblique_Crunches: 'oblique-crunch',
  'One-Arm_Dumbbell_Row': 'row-free',
  'One-Arm_Kettlebell_Swings': 'hinge',
  'One-Legged_Cable_Kickback': 'glute-kickback',
  Pallof_Press: 'anti-rotation',
  Plank: 'plank',
  Preacher_Curl: 'curl-supported',
  Pullups: 'pullup',
  Push_Press: 'ohp',
  'Push-Up_Wide': 'pushup',
  Pushups: 'pushup',
  Rack_Pulls: 'hinge',
  Reverse_Barbell_Curl: 'curl-hammer',
  Reverse_Crunch: 'leg-raise',
  Reverse_Flyes: 'rear-delt',
  'Reverse_Grip_Bent-Over_Rows': 'row-free',
  Reverse_Grip_Triceps_Pushdown: 'pushdown',
  Reverse_Machine_Flyes: 'rear-delt',
  Romanian_Deadlift: 'hinge',
  Russian_Twist: 'rotation',
  Seated_Barbell_Military_Press: 'ohp',
  Seated_Cable_Rows: 'row-machine',
  Seated_Calf_Raise: 'calf',
  Seated_Leg_Curl: 'leg-curl',
  Side_Bridge: 'side-plank',
  Side_Lateral_Raise: 'lateral-raise',
  'Sit-Up': 'crunch',
  Smith_Machine_Bench_Press: 'press-flat',
  Smith_Machine_Overhead_Shoulder_Press: 'ohp',
  Smith_Machine_Squat: 'squat',
  Split_Squat_with_Dumbbells: 'lunge',
  Standing_Biceps_Cable_Curl: 'curl',
  Standing_Cable_Wood_Chop: 'rotation',
  Standing_Calf_Raises: 'calf',
  Standing_Dumbbell_Calf_Raise: 'calf',
  Standing_Dumbbell_Triceps_Extension: 'triceps-overhead',
  Standing_Dumbbell_Upright_Row: 'upright-row',
  Standing_Military_Press: 'ohp',
  'Stiff-Legged_Barbell_Deadlift': 'hinge',
  'Stiff-Legged_Dumbbell_Deadlift': 'hinge',
  'Straight-Arm_Dumbbell_Pullover': 'pullover',
  'Straight-Arm_Pulldown': 'pulldown-straight',
  Sumo_Deadlift: 'hinge',
  Superman: 'back-extension',
  'T-Bar_Row_with_Handle': 'row-free',
  Thigh_Abductor: 'abduction',
  Thigh_Adductor: 'adduction',
  Trap_Bar_Deadlift: 'hinge',
  Tricep_Dumbbell_Kickback: 'triceps-kickback',
  Triceps_Pushdown: 'pushdown',
  'Triceps_Pushdown_-_Rope_Attachment': 'pushdown',
  Underhand_Cable_Pulldowns: 'pulldown',
  Upright_Barbell_Row: 'upright-row',
  'V-Bar_Pulldown': 'pulldown',
  'Wide-Grip_Lat_Pulldown': 'pulldown',
  Zottman_Curl: 'curl-hammer',
}

/** Built-in exercises Start with help never suggests: cardio, carries, jumps and wrist curls. */
export const NOT_SUGGESTED: ReadonlySet<string> = new Set([
  'Bicycling',
  'Bicycling_Stationary',
  'Burpees',
  'Elliptical_Trainer',
  'Farmers_Walk',
  'Jumping_Jacks',
  'Palms-Down_Wrist_Curl_Over_A_Bench',
  'Palms-Up_Barbell_Wrist_Curl_Over_A_Bench',
  'Rope_Jumping',
  'Rowing_Stationary',
  'Running_Treadmill',
  'Stairmaster',
  'Walking_Treadmill',
])

/** Lifts that take some practice: free barbell lifts, pull-ups, dips, split squats. Not for a beginner's plan. */
const INTERMEDIATE_LIFTS: ReadonlySet<string> = new Set([
  'Arnold_Dumbbell_Press',
  'Barbell_Bench_Press_-_Medium_Grip',
  'Barbell_Deadlift',
  'Barbell_Glute_Bridge',
  'Barbell_Hip_Thrust',
  'Barbell_Incline_Bench_Press_-_Medium_Grip',
  'Barbell_Lunge',
  'Barbell_Squat',
  'Bent_Over_Barbell_Row',
  'Bent_Over_Two-Dumbbell_Row',
  'Cable_Russian_Twists',
  'Chin-Up',
  'Close-Grip_Barbell_Bench_Press',
  'Decline_Barbell_Bench_Press',
  'Decline_Dumbbell_Bench_Press',
  'Decline_Push-Up',
  'Dips_-_Triceps_Version',
  'EZ-Bar_Skullcrusher',
  'gs_Bulgarian_Split_Squat',
  'Hanging_Leg_Raise',
  'Knee_Hip_Raise_On_Parallel_Bars',
  'Lying_Triceps_Press',
  'Pullups',
  'Reverse_Barbell_Curl',
  'Reverse_Grip_Bent-Over_Rows',
  'Romanian_Deadlift',
  'Seated_Barbell_Military_Press',
  'Standing_Dumbbell_Upright_Row',
  'Standing_Military_Press',
  'Stiff-Legged_Barbell_Deadlift',
  'Straight-Arm_Dumbbell_Pullover',
  'T-Bar_Row_with_Handle',
  'Trap_Bar_Deadlift',
  'Upright_Barbell_Row',
  'Zottman_Curl',
])

/** Technical lifts that only an advanced plan may hold. */
const ADVANCED_LIFTS: ReadonlySet<string> = new Set([
  'Ab_Roller',
  'Box_Squat',
  'Front_Barbell_Squat',
  'Good_Morning',
  'One-Arm_Kettlebell_Swings',
  'Push_Press',
  'Rack_Pulls',
  'Sumo_Deadlift',
])

/**
 * The lifts most gyms and most programmes are built on. A plan leans towards them, so it looks familiar
 * and the odd variations (reverse-grip rows, Zottman curls) show up through Swap and Shuffle instead.
 */
const STAPLES: ReadonlySet<string> = new Set([
  'Barbell_Squat', 'Leg_Press', 'Goblet_Squat', 'Bodyweight_Squat', 'Romanian_Deadlift', 'Stiff-Legged_Dumbbell_Deadlift', 'Barbell_Deadlift',
  'Dumbbell_Lunges', 'gs_Bulgarian_Split_Squat', 'Lying_Leg_Curls', 'Seated_Leg_Curl', 'Leg_Extensions', 'Standing_Calf_Raises',
  'Barbell_Hip_Thrust', 'One-Legged_Cable_Kickback', 'Thigh_Abductor', 'Glute_Kickback',
  'Barbell_Bench_Press_-_Medium_Grip', 'Dumbbell_Bench_Press', 'Machine_Bench_Press', 'Pushups', 'Barbell_Incline_Bench_Press_-_Medium_Grip',
  'Incline_Dumbbell_Press', 'Incline_Push-Up', 'Cable_Crossover', 'Butterfly', 'Dumbbell_Flyes',
  'Bent_Over_Barbell_Row', 'One-Arm_Dumbbell_Row', 'Seated_Cable_Rows', 'Inverted_Row', 'Wide-Grip_Lat_Pulldown', 'Pullups',
  'gs_Assisted_Pull_Up_Machine', 'Hyperextensions_Back_Extensions', 'Superman', 'Straight-Arm_Pulldown',
  'Standing_Military_Press', 'Dumbbell_Shoulder_Press', 'Machine_Shoulder_Military_Press', 'Side_Lateral_Raise', 'gs_Machine_Lateral_Raise',
  'Face_Pull', 'Reverse_Flyes', 'Reverse_Machine_Flyes',
  'Barbell_Curl', 'Dumbbell_Bicep_Curl', 'Machine_Bicep_Curl', 'Hammer_Curls', 'Incline_Dumbbell_Curl', 'Preacher_Curl',
  'Triceps_Pushdown_-_Rope_Attachment', 'Triceps_Pushdown', 'Cable_Rope_Overhead_Triceps_Extension', 'Standing_Dumbbell_Triceps_Extension',
  'EZ-Bar_Skullcrusher', 'Bench_Dips', 'Dips_-_Triceps_Version',
  'Plank', 'Crunches', 'Dead_Bug', 'Ab_Crunch_Machine', 'Cable_Crunch', 'Hanging_Leg_Raise', 'Reverse_Crunch', 'Russian_Twist', 'Side_Bridge',
])

/** Built-in exercises whose stored equipment does not say what you really need. */
const EQUIPMENT_NEEDED: Readonly<Record<string, GuidedEquipment>> = {
  'Decline_Push-Up': 'bodyweight',
  Inverted_Row: 'bodyweight',
  Mountain_Climbers: 'bodyweight',
  Decline_Crunch: 'gym',
}

/** Where the generator counts an exercise when its first primary muscle would put it somewhere unhelpful. */
const TARGET_OVERRIDES: Readonly<Record<string, GuidedTarget>> = {
  Mountain_Climbers: 'core',
}

/** Helping muscles the stored data leaves out. */
const EXTRA_SECONDARY_TARGETS: Readonly<Record<string, GuidedTarget[]>> = {
  Inverted_Row: ['biceps'],
  Leverage_High_Row: ['biceps'],
}

const PUSH_TARGETS: ReadonlySet<GuidedTarget> = new Set(['chest', 'shoulders', 'triceps'])
const PULL_TARGETS: ReadonlySet<GuidedTarget> = new Set(['back', 'biceps'])
const HEAVY_PATTERNS: ReadonlySet<string> = new Set(['squat', 'hinge', 'press-flat', 'press-incline', 'leg-press'])
const HEAVY_EQUIPMENT: ReadonlySet<string> = new Set(['barbell', 'other'])
/** A custom exercise with at least this many helping muscles is treated as a compound lift. */
const CUSTOM_COMPOUND_SECONDARY_COUNT = 2

export interface ExerciseTraits {
  /** The chosen area this exercise is picked for. */
  target: GuidedTarget
  /** Other areas it works as helping muscles. */
  secondaryTargets: GuidedTarget[]
  pattern: string
  family: string
  kind: ExerciseKind
  side: MovementSide
  /** 1 fits a beginner, 2 needs some practice, 3 is a technical lift. */
  level: 1 | 2 | 3
  needs: GuidedEquipment
  /** Big barbell or plate-loaded lifts: fewer reps, longer rest, a warm-up set first. */
  isHeavy: boolean
  /** One of the common lifts a plan leans towards. A custom exercise counts: the person chose to have it. */
  isStaple: boolean
}

function needsOf(exercise: Exercise): GuidedEquipment {
  const override = EQUIPMENT_NEEDED[exercise.id]
  if (override) return override
  const equipment = exercise.equipment.trim().toLowerCase()
  if (equipment === 'body only' || equipment === 'bodyweight' || equipment === 'none') return 'bodyweight'
  if (equipment === 'dumbbell' || equipment === 'dumbbells' || equipment === 'kettlebells' || equipment === 'kettlebell') return 'dumbbells'
  return 'gym'
}

function levelOf(exerciseId: string): 1 | 2 | 3 {
  if (ADVANCED_LIFTS.has(exerciseId)) return 3
  return INTERMEDIATE_LIFTS.has(exerciseId) ? 2 : 1
}

function sideOf(target: GuidedTarget, pattern: string): MovementSide {
  if (pattern === 'rear-delt') return 'pull'
  if (PUSH_TARGETS.has(target)) return 'push'
  return PULL_TARGETS.has(target) ? 'pull' : 'none'
}

function targetFromGroup(exercise: Exercise): GuidedTarget | undefined {
  const { group } = exercise
  if (group === 'chest' || group === 'back' || group === 'shoulders' || group === 'legs' || group === 'core') return group
  return undefined
}

function secondaryTargetsOf(exercise: Exercise, target: GuidedTarget): GuidedTarget[] {
  const others = [...exercise.primaryMuscles.slice(1), ...exercise.secondaryMuscles].flatMap((muscle) => targetOfMuscle(muscle) ?? [])
  return [...new Set([...others, ...(EXTRA_SECONDARY_TARGETS[exercise.id] ?? [])])].filter((other) => other !== target)
}

function customKind(exercise: Exercise): ExerciseKind {
  if (exercise.group === 'core') return 'core'
  return exercise.secondaryMuscles.length >= CUSTOM_COMPOUND_SECONDARY_COUNT ? 'compound' : 'isolation'
}

/**
 * What the generator needs to know about an exercise, or undefined when it should never be suggested
 * (cardio, distance work, or nothing that says which muscle it trains).
 * Built-in exercises read the tables above. A custom exercise is described by its own muscles, group and equipment:
 * it counts as simple (the person made it, so they know it) and as its own movement pattern.
 */
export function traitsOf(exercise: Exercise): ExerciseTraits | undefined {
  if (exercise.group === 'cardio' || NOT_SUGGESTED.has(exercise.id)) return undefined
  if (exercise.setType === 'distance_time' || exercise.setType === 'weight_distance') return undefined
  const builtInPattern = exercise.isCustom ? undefined : BUILT_IN_PATTERNS[exercise.id]
  const firstMuscle = exercise.primaryMuscles[0]
  const target = TARGET_OVERRIDES[exercise.id] ?? (firstMuscle ? targetOfMuscle(firstMuscle) : undefined) ?? targetFromGroup(exercise)
  if (!target) return undefined
  const pattern = builtInPattern ?? `own:${exercise.id}`
  const info: PatternInfo | undefined = builtInPattern ? PATTERNS[builtInPattern] : undefined
  const kind = info?.kind ?? customKind(exercise)
  return {
    target,
    secondaryTargets: secondaryTargetsOf(exercise, target),
    pattern,
    family: info?.family ?? pattern,
    kind,
    side: sideOf(target, pattern),
    level: builtInPattern ? levelOf(exercise.id) : 1,
    needs: needsOf(exercise),
    isStaple: exercise.isCustom || STAPLES.has(exercise.id),
    isHeavy: kind === 'compound' && HEAVY_PATTERNS.has(pattern) && (HEAVY_EQUIPMENT.has(exercise.equipment) || pattern === 'leg-press'),
  }
}

/** True for a built-in exercise that has a pattern or is deliberately left out. Used by the test that guards the tables. */
export function isKnownBuiltIn(exerciseId: string): boolean {
  return exerciseId in BUILT_IN_PATTERNS || NOT_SUGGESTED.has(exerciseId)
}
