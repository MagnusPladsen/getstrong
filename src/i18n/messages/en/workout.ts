export const workout = {
  title: 'Workout',
  tabs: {
    label: 'Workout views',
    start: 'Start',
    templates: 'Templates',
    history: 'History',
    current: 'Current',
  },
  start: {
    sheetTitle: 'Start workout',
    empty: 'Empty workout',
    emptyHint: 'Add exercises as you go',
    templatesTitle: 'From a template',
    allTemplates: 'All templates ({count})',
    noTemplates: 'No templates yet. Make one on the Templates tab.',
    startNamed: 'Start {name}',
    recentTitle: 'Repeat a past workout',
    repeatNamed: 'Repeat {name}',
    noWorkouts: 'No finished workouts yet. They show up here.',
  },
} as const
