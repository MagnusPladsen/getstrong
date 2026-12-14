import type { Widen } from '../../types'
import type { Messages } from '../en'

export const settings: Widen<Messages['settings']> = {
  language: {
    title: 'Język',
    hint: 'Nazwy i opisy ćwiczeń też się zmienią. Twoje własne ćwiczenia i notatki zostają bez zmian.',
  },
}
