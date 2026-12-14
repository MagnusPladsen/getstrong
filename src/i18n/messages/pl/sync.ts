import type { Widen } from '../../types'
import type { Messages } from '../en'

export const sync: Widen<Messages['sync']> = {
  card: {
    title: 'Synchronizuj postępy',
    body: 'Zapisz kopię treningów, XP i osiągnięć i kontynuuj na dowolnym urządzeniu.',
    hide: 'Ukryj wskazówkę o synchronizacji',
    signIn: 'Zaloguj się, żeby synchronizować',
  },
  errors: {
    unavailable: 'Logowanie nie działa w tej wersji aplikacji.',
  },
}
