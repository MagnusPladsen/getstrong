import type { Widen } from '../../types'
import type { Messages } from '../en'

export const common: Widen<Messages['common']> = {
  back: 'Tilbake',
  cancel: 'Avbryt',
  delete: 'Slett',
  undo: 'Angre',
  refreshing: 'Oppdaterer',
  reload: 'Last inn på nytt',
  pageError: {
    title: 'Siden ble ikke lastet inn',
    message: 'Øktene dine er trygt lagret på denne enheten. Last inn på nytt for å få siste versjon av appen.',
  },
  week: {
    thisWeek: 'Denne uka',
    lastWeek: 'Forrige uke',
    previous: 'Forrige uke',
    next: 'Neste uke',
  },
  streak: {
    weeks: { one: '{count} uke på rad', other: '{count} uker på rad' },
    none: 'Ingen uker på rad ennå',
  },
  duration: {
    minutes: '{count} min',
    hours: '{count} t',
  },
  errors: {
    generic: 'Noe gikk galt, så den siste endringen er kanskje ikke lagret. Prøv igjen.',
    storageFull: 'Enheten er full, så endringene ble ikke lagret. Frigjør litt plass og prøv igjen.',
  },
}
