import type { Widen } from '../../types'
import type { Messages } from '../en'

export const app: Widen<Messages['app']> = {
  navLabel: 'Menu główne',
  tabs: {
    home: 'Główna',
    workout: 'Trening',
    exercises: 'Ćwiczenia',
    progress: 'Postępy',
    profile: 'Profil',
  },
  notFound: {
    title: 'Nie znaleziono strony',
    backHome: 'Wróć na Główną',
  },
}
