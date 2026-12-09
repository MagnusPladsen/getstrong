export interface DefaultTemplateExercise {
  name: string
  sets: number
  warmupSets: number
  durationSec?: number
}

export interface DefaultTemplate {
  name: string
  exercises: DefaultTemplateExercise[]
}

/** Default templates share one id per name on every device, so sync merges them instead of duplicating them. */
export function defaultTemplateId(name: string): string {
  return `default-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`
}

export const JOG_WARMUP_NAME = 'Treadmill Jog / Run'
export const JOG_WARMUP_SECONDS = 600
export const JOG_WARMUP_EXERCISE_ID = 'Running_Treadmill'

const JOG_WARMUP: DefaultTemplateExercise = {
  name: JOG_WARMUP_NAME,
  sets: 1,
  warmupSets: 1,
  durationSec: JOG_WARMUP_SECONDS,
}

function lift(name: string, sets = 4, warmupSets = 1): DefaultTemplateExercise {
  return { name, sets, warmupSets }
}

export const DEFAULT_TEMPLATES: DefaultTemplate[] = [
  {
    name: 'Push Day (Beginner)',
    exercises: [JOG_WARMUP, lift('Machine Bench Press'), lift('Dumbbell Shoulder Press'), lift('Triceps Pushdown')],
  },
  {
    name: 'Pull Day (Beginner)',
    exercises: [JOG_WARMUP, lift('Lat Pulldown'), lift('Seated Cable Rows'), lift('Dumbbell Bicep Curl')],
  },
  {
    name: 'Leg Day (Beginner)',
    exercises: [JOG_WARMUP, lift('Leg Press'), lift('Seated Leg Curl'), lift('Standing Calf Raises')],
  },
  {
    name: 'Core Day (Beginner)',
    exercises: [JOG_WARMUP, lift('Plank', 2, 0), lift('Crunches', 3, 0), lift('Superman', 3, 0)],
  },
  {
    name: 'Push Day (Experienced)',
    exercises: [
      JOG_WARMUP,
      lift('Wide Push-Up'),
      lift('Barbell Bench Press'),
      lift('Dips', 3),
      lift('Triceps Pushdown - Rope Attachment'),
    ],
  },
  {
    name: 'Pull Day (Experienced)',
    exercises: [
      JOG_WARMUP,
      lift('Seated Cable Rows'),
      lift('Lat Pulldown'),
      lift('Hammer Curls'),
      lift('Barbell Curl'),
    ],
  },
  {
    name: 'Leg Day (Experienced)',
    exercises: [
      JOG_WARMUP,
      lift('Bulgarian Split Squat'),
      lift('Leg Extensions'),
      lift('Seated Leg Curl'),
      lift('Standing Calf Raises'),
      lift('Standing Military Press'),
      lift('Barbell Shrug'),
    ],
  },
  {
    name: 'Core Day (Experienced)',
    exercises: [JOG_WARMUP, lift('Plank', 2, 0), lift('Bicycle Crunch'), lift('Superman', 3, 0)],
  },
]
