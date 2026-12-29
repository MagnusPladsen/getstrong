export const common = {
  back: 'Back',
  cancel: 'Cancel',
  delete: 'Delete',
  undo: 'Undo',
  refreshing: 'Refreshing',
  reload: 'Reload',
  pageError: {
    title: 'This page didn’t load',
    message: 'Your workouts are safe on this device. Reload to get the latest version of the app.',
  },
  week: {
    thisWeek: 'This week',
    lastWeek: 'Last week',
    previous: 'Previous week',
    next: 'Next week',
  },
  streak: {
    weeks: { one: '{count}-week streak', other: '{count}-week streak' },
    none: 'No streak yet',
  },
  duration: {
    minutes: '{count} min',
    hours: '{count} h',
  },
  errors: {
    generic: 'Something went wrong, so your last change may not be saved. Try again.',
    storageFull: 'Your device is out of storage, so changes couldn’t be saved. Free up some space and try again.',
  },
} as const
