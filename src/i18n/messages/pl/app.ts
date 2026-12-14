import type { Widen } from '../../types'
import type { Messages } from '../en'

export const app: Widen<Messages['app']> = {
  navLabel: 'Menu główne',
  tabs: {
    home: 'Start',
    workout: 'Trening',
    exercises: 'Ćwiczenia',
    progress: 'Postępy',
    profile: 'Profil',
  },
  notFound: {
    title: 'Nie znaleziono strony',
    backHome: 'Przejdź do ekranu Start',
  },
}
