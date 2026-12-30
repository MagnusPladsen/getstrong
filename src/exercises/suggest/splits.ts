import type { Muscle, MuscleGroup } from '@/db/types'
import type { Described, Side } from './describe'

/** The kind of session, read from what is already in it. */
export type Split = 'push' | 'pull' | 'legs' | 'upper' | 'full' | 'arms' | 'core' | 'unknown'

/** What a reason names: a muscle or a muscle group the app already has a label for. */
export type MuscleLabel = Muscle | MuscleGroup

/** One thing a coach would put in a session of this kind. */
export interface Slot {
  id: string
  /** Movement patterns that fill it, the most usual first. */
  patterns: readonly string[]
  label: MuscleLabel
  side: Side
  /** Well-known exercises for this slot, the one most people think of first. Level and equipment are checked elsewhere. */
  preferred: readonly string[]
  /** A big lift that belongs early in a session. */
  isHeavy?: boolean
  /** Something to end a session with. */
  isFinisher?: boolean
}

const PRESS: Slot = {
  id: 'press',
  patterns: ['press-flat', 'pushup', 'pushup-knee', 'pushup-incline', 'pushup-wide', 'press-decline'],
  label: 'chest',
  side: 'push',
  preferred: ['Barbell_Bench_Press_-_Medium_Grip', 'Machine_Bench_Press', 'Dumbbell_Bench_Press', 'Pushups', 'gs_Knee_Push_Up'],
  isHeavy: true,
}
const INCLINE: Slot = {
  id: 'incline',
  patterns: ['press-incline', 'pushup-decline'],
  label: 'chest',
  side: 'push',
  preferred: ['Incline_Dumbbell_Press', 'Barbell_Incline_Bench_Press_-_Medium_Grip', 'Incline_Cable_Chest_Press'],
}
const FLY: Slot = { id: 'fly', patterns: ['fly'], label: 'chest', side: 'push', preferred: ['Cable_Crossover', 'Butterfly', 'Dumbbell_Flyes'] }
const OHP: Slot = {
  id: 'ohp',
  patterns: ['ohp'],
  label: 'shoulders',
  side: 'push',
  preferred: ['Dumbbell_Shoulder_Press', 'Standing_Military_Press', 'Machine_Shoulder_Military_Press', 'gs_Pike_Push_Up', 'gs_Band_Shoulder_Press'],
  isHeavy: true,
}
const LATERAL: Slot = { id: 'lateral', patterns: ['lateral-raise'], label: 'shoulders', side: 'push', preferred: ['Side_Lateral_Raise', 'gs_Machine_Lateral_Raise'] }
const REAR: Slot = {
  id: 'rear',
  patterns: ['rear-delt', 'prone-raise'],
  label: 'shoulders',
  side: 'pull',
  preferred: ['Face_Pull', 'Reverse_Machine_Flyes', 'Reverse_Flyes', 'gs_Band_Pull_Apart', 'gs_Reverse_Snow_Angel'],
}
const TRICEPS: Slot = {
  id: 'triceps',
  patterns: ['pushdown', 'triceps-overhead', 'triceps-lying', 'triceps-kickback'],
  label: 'triceps',
  side: 'push',
  preferred: ['Triceps_Pushdown_-_Rope_Attachment', 'Triceps_Pushdown', 'Standing_Dumbbell_Triceps_Extension', 'gs_Band_Triceps_Extension'],
}
const TRICEPS_SECOND: Slot = {
  id: 'triceps-second',
  patterns: ['triceps-press', 'triceps-overhead', 'triceps-lying', 'pushdown'],
  label: 'triceps',
  side: 'push',
  preferred: ['Dips_-_Triceps_Version', 'Cable_Rope_Overhead_Triceps_Extension', 'Bench_Dips', 'EZ-Bar_Skullcrusher', 'Standing_Dumbbell_Triceps_Extension'],
}
const VERTICAL_PULL: Slot = {
  id: 'vertical-pull',
  patterns: ['pulldown', 'pullup', 'chinup', 'prone-pull'],
  label: 'back',
  side: 'pull',
  preferred: ['Wide-Grip_Lat_Pulldown', 'Pullups', 'gs_Assisted_Pull_Up_Machine', 'gs_Superman_Pull'],
  isHeavy: true,
}
const ROW: Slot = {
  id: 'row',
  patterns: ['row-machine', 'row-free', 'row-body'],
  label: 'back',
  side: 'pull',
  preferred: ['Seated_Cable_Rows', 'Bent_Over_Barbell_Row', 'One-Arm_Dumbbell_Row', 'gs_Band_Row', 'Inverted_Row'],
  isHeavy: true,
}
const BACK_SECOND: Slot = {
  id: 'back-second',
  patterns: ['pulldown', 'row-machine', 'row-free', 'pullup', 'chinup', 'row-body'],
  label: 'back',
  side: 'pull',
  preferred: ['Wide-Grip_Lat_Pulldown', 'Seated_Cable_Rows', 'One-Arm_Dumbbell_Row', 'V-Bar_Pulldown'],
}
const BACK_EXTRA: Slot = {
  id: 'back-extra',
  patterns: ['pulldown-straight', 'back-extension', 'shrug'],
  label: 'back',
  side: 'pull',
  preferred: ['Straight-Arm_Pulldown', 'Hyperextensions_Back_Extensions', 'Superman'],
}
const CURL: Slot = {
  id: 'curl',
  patterns: ['curl', 'curl-supported'],
  label: 'biceps',
  side: 'pull',
  preferred: ['Dumbbell_Bicep_Curl', 'Barbell_Curl', 'Machine_Bicep_Curl', 'gs_Band_Curl'],
}
const HAMMER: Slot = { id: 'hammer', patterns: ['curl-hammer'], label: 'biceps', side: 'pull', preferred: ['Hammer_Curls', 'Cable_Hammer_Curls_-_Rope_Attachment'] }
const CURL_SECOND: Slot = {
  id: 'curl-second',
  patterns: ['curl-supported', 'curl'],
  label: 'biceps',
  side: 'pull',
  preferred: ['Incline_Dumbbell_Curl', 'Preacher_Curl', 'Concentration_Curls'],
}
const KNEE: Slot = {
  id: 'knee',
  patterns: ['squat', 'leg-press'],
  label: 'quadriceps',
  side: 'legs',
  preferred: ['Barbell_Squat', 'Leg_Press', 'Goblet_Squat', 'Bodyweight_Squat'],
  isHeavy: true,
}
const KNEE_SECOND: Slot = {
  id: 'knee-second',
  patterns: ['leg-press', 'lunge', 'squat'],
  label: 'quadriceps',
  side: 'legs',
  preferred: ['Leg_Press', 'Dumbbell_Lunges', 'gs_Bulgarian_Split_Squat', 'gs_Bodyweight_Lunge', 'Goblet_Squat'],
}
const HINGE: Slot = {
  id: 'hinge',
  patterns: ['hinge'],
  label: 'hamstrings',
  side: 'legs',
  preferred: ['Romanian_Deadlift', 'Stiff-Legged_Dumbbell_Deadlift', 'Barbell_Deadlift'],
  isHeavy: true,
}
const LEG_CURL: Slot = { id: 'leg-curl', patterns: ['leg-curl'], label: 'hamstrings', side: 'legs', preferred: ['Seated_Leg_Curl', 'Lying_Leg_Curls'] }
const LEG_EXTENSION: Slot = { id: 'leg-extension', patterns: ['leg-extension', 'wall-sit'], label: 'quadriceps', side: 'legs', preferred: ['Leg_Extensions', 'gs_Wall_Sit'] }
const CALF: Slot = {
  id: 'calf',
  patterns: ['calf'],
  label: 'calves',
  side: 'legs',
  preferred: ['Standing_Calf_Raises', 'Seated_Calf_Raise', 'gs_Bodyweight_Calf_Raise'],
  isFinisher: true,
}
const HIP: Slot = {
  id: 'hip',
  patterns: ['hip-thrust', 'hip-thrust-single', 'glute-kickback', 'abduction'],
  label: 'glutes',
  side: 'legs',
  preferred: ['Barbell_Hip_Thrust', 'gs_Glute_Bridge', 'One-Legged_Cable_Kickback', 'Thigh_Abductor'],
}
const PLANK: Slot = {
  id: 'plank',
  patterns: ['plank', 'dead-bug', 'hollow', 'side-plank'],
  label: 'core',
  side: 'core',
  preferred: ['Plank', 'Dead_Bug', 'Side_Bridge'],
  isFinisher: true,
}
const CRUNCH: Slot = {
  id: 'crunch',
  patterns: ['crunch', 'bicycle-crunch', 'oblique-crunch'],
  label: 'core',
  side: 'core',
  preferred: ['Crunches', 'Cable_Crunch', 'Ab_Crunch_Machine'],
  isFinisher: true,
}
const LEG_RAISE: Slot = {
  id: 'leg-raise',
  patterns: ['leg-raise', 'flutter-kick'],
  label: 'core',
  side: 'core',
  preferred: ['Hanging_Leg_Raise', 'gs_Lying_Leg_Raise', 'Reverse_Crunch'],
  isFinisher: true,
}
const ROTATION: Slot = { id: 'rotation', patterns: ['rotation', 'anti-rotation', 'climber'], label: 'core', side: 'core', preferred: ['Russian_Twist', 'Pallof_Press', 'Mountain_Climbers'] }
const LOWER_BACK: Slot = { id: 'lower-back', patterns: ['back-extension', 'bird-dog'], label: 'lower_back', side: 'core', preferred: ['Superman', 'Hyperextensions_Back_Extensions', 'gs_Bird_Dog'] }

/**
 * What goes into each kind of session, in the order a coach would programme it: the big lifts first,
 * then the second angle, then the small muscles, core last.
 */
export const SPLIT_SLOTS: Readonly<Record<Split, readonly Slot[]>> = {
  push: [PRESS, OHP, INCLINE, TRICEPS, LATERAL, FLY, TRICEPS_SECOND, REAR, PLANK, CRUNCH],
  pull: [VERTICAL_PULL, ROW, REAR, CURL, BACK_SECOND, HAMMER, BACK_EXTRA, PLANK, CRUNCH],
  legs: [KNEE, HINGE, KNEE_SECOND, LEG_CURL, LEG_EXTENSION, CALF, HIP, PLANK, LEG_RAISE],
  upper: [PRESS, ROW, OHP, VERTICAL_PULL, CURL, TRICEPS, LATERAL, REAR, INCLINE, PLANK, FLY, HAMMER, BACK_EXTRA],
  full: [KNEE, PRESS, ROW, HINGE, OHP, VERTICAL_PULL, PLANK, CURL, TRICEPS, CALF, LEG_CURL, LATERAL, REAR, LEG_EXTENSION, CRUNCH],
  arms: [CURL, TRICEPS, HAMMER, TRICEPS_SECOND, CURL_SECOND, LATERAL, REAR],
  core: [PLANK, CRUNCH, LEG_RAISE, ROTATION, LOWER_BACK],
  // Nothing to go on: the same staples as a first full-body session.
  unknown: [KNEE, PRESS, ROW, OHP, PLANK, VERTICAL_PULL, HINGE, CURL, TRICEPS],
}

/** Every slot, for the test that checks the preferred ids against the library. */
export const ALL_SLOTS: readonly Slot[] = [...new Set(Object.values(SPLIT_SLOTS).flat())]

/** The kind of session the exercises make up. Cardio and exercises with no known muscles are passed over. */
export function inferSplit(lifts: readonly Described[]): Split {
  const sides = new Set(lifts.map((lift) => lift.side))
  const areas = new Set(lifts.flatMap((lift) => lift.area ?? []))
  const hasPush = sides.has('push')
  const hasPull = sides.has('pull')
  const hasLegs = sides.has('legs')
  if (!hasPush && !hasPull && !hasLegs) return sides.has('core') ? 'core' : 'unknown'
  // A deadlift with back work and no other leg exercise is a pull day.
  const isLegsOnlyHinge = hasLegs && lifts.every((lift) => lift.side !== 'legs' || lift.pattern === 'hinge')
  if (hasLegs && !(isLegsOnlyHinge && hasPull && !hasPush)) return hasPush || hasPull ? 'full' : 'legs'
  const isArmsOnly = [...areas].every((area) => area === 'biceps' || area === 'triceps' || area === 'core')
  if (isArmsOnly) return 'arms'
  if (hasPush && hasPull) return 'upper'
  return hasPush ? 'push' : 'pull'
}

type Hint = Exclude<Split, 'unknown'>

/** Words in a workout or template name that say what it trains, in English, Norwegian and Polish. Whole words, or the start of one where marked. */
const HINT_WORDS: readonly { split: Hint; words: readonly string[]; prefixes?: readonly string[] }[] = [
  { split: 'full', words: ['fullbody', 'helkropp', 'helkropps', 'fbw', 'full', 'whole', 'total', 'hele', 'cale', 'calego', 'ogolny'] },
  { split: 'upper', words: ['upper', 'overkropp', 'overkroppen', 'gora', 'gory'] },
  { split: 'legs', words: ['lower', 'underkropp', 'underkroppen', 'bein', 'ben', 'nogi', 'nog', 'dol', 'squat'], prefixes: ['leg', 'bein', 'glute', 'rumpe', 'posladk'] },
  { split: 'push', words: ['chest', 'bryst', 'klatka', 'klata'], prefixes: ['push', 'press', 'should', 'skuld', 'bark'] },
  { split: 'pull', words: ['back', 'rygg', 'plecy'], prefixes: ['pull', 'trekk'] },
  { split: 'arms', words: ['arm', 'arms', 'armer', 'rece', 'ramiona', 'biceps', 'triceps'] },
  { split: 'core', words: ['core', 'abs', 'mage', 'kjerne', 'brzuch'] },
]

function plainWords(name: string): string[] {
  const plain = name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l').replace(/ø/g, 'o').replace(/æ/g, 'ae')
  return plain.split(/[^a-z]+/).filter(Boolean)
}

/** The kind of session a name promises ("Upper", "Bein", "Push day"), or undefined when it says nothing. */
export function splitFromName(name: string | undefined): Hint | undefined {
  if (!name) return undefined
  const words = plainWords(name)
  const found = new Set<Hint>()
  for (const { split, words: wanted, prefixes = [] } of HINT_WORDS) {
    if (words.some((word) => wanted.includes(word) || prefixes.some((prefix) => word.startsWith(prefix)))) found.add(split)
  }
  if (found.has('full')) return 'full'
  const hasUpperPart = found.has('upper') || found.has('push') || found.has('pull') || found.has('arms')
  if (found.has('legs')) return hasUpperPart ? 'full' : 'legs'
  if (found.has('upper') || (found.has('push') && found.has('pull'))) return 'upper'
  if (found.has('push')) return 'push'
  if (found.has('pull')) return 'pull'
  if (found.has('arms')) return 'arms'
  return found.has('core') ? 'core' : undefined
}

/** Kinds of session that are a part of a bigger one: a push day is part of an upper day, which is part of a full-body day. */
const PART_OF: Readonly<Record<Split, readonly Split[]>> = {
  push: ['upper', 'full'],
  pull: ['upper', 'full'],
  arms: ['upper', 'full', 'push', 'pull'],
  upper: ['full'],
  legs: ['full'],
  core: ['push', 'pull', 'legs', 'upper', 'full', 'arms'],
  full: [],
  unknown: ['push', 'pull', 'legs', 'upper', 'full', 'arms', 'core'],
}

/** The name decides while the exercises still fit inside what it promises; after that the exercises do. */
export function resolveSplit(lifts: readonly Described[], name: string | undefined): Split {
  const inferred = inferSplit(lifts)
  const hinted = splitFromName(name)
  if (!hinted || hinted === inferred) return inferred
  return PART_OF[inferred].includes(hinted) ? hinted : inferred
}
