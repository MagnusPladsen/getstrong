export interface DefaultTemplate {
  name: string
  exerciseNames: string[]
  sets: number
}

export const DEFAULT_TEMPLATES: DefaultTemplate[] = [
  {
    name: 'Push Day',
    exerciseNames: [
      'Barbell Bench Press - Medium Grip',
      'Standing Military Press',
      'Triceps Pushdown',
    ],
    sets: 3,
  },
  {
    name: 'Pull Day',
    exerciseNames: ['Wide-Grip Lat Pulldown', 'Seated Cable Rows', 'Dumbbell Bicep Curl'],
    sets: 3,
  },
  {
    name: 'Leg Day',
    exerciseNames: ['Barbell Squat', 'Leg Press', 'Barbell Deadlift'],
    sets: 3,
  },
]
