import type { Widen } from '../../types'
import type { Messages } from '../en'

export const common: Widen<Messages['common']> = {
  back: 'Wstecz',
  cancel: 'Anuluj',
  delete: 'Usuń',
  undo: 'Cofnij',
  refreshing: 'Odświeżanie',
  reload: 'Odśwież',
  pageError: {
    title: 'Ta strona się nie wczytała',
    message: 'Twoje treningi są bezpieczne na tym urządzeniu. Odśwież, żeby wczytać najnowszą wersję aplikacji.',
  },
  week: {
    thisWeek: 'Ten tydzień',
    lastWeek: 'Poprzedni tydzień',
    previous: 'Poprzedni tydzień',
    next: 'Następny tydzień',
  },
  streak: {
    weeks: {
      one: '{count} tydzień z rzędu',
      few: '{count} tygodnie z rzędu',
      many: '{count} tygodni z rzędu',
      other: '{count} tygodnia z rzędu',
    },
    none: 'Jeszcze bez serii tygodni',
  },
  duration: {
    minutes: '{count} min',
    hours: '{count} godz.',
  },
  errors: {
    generic: 'Coś poszło nie tak i ostatnia zmiana mogła się nie zapisać. Spróbuj ponownie.',
    storageFull: 'Na urządzeniu skończyło się miejsce, więc zmiany się nie zapisały. Zwolnij trochę miejsca i spróbuj ponownie.',
  },
}
