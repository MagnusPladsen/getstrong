import type { Widen } from '../../types'
import type { Messages } from '../en'

export const workout: Widen<Messages['workout']> = {
  title: 'Trening',
  tabs: {
    label: 'Widoki treningu',
    start: 'Start',
    templates: 'Szablony',
    history: 'Historia',
  },
  start: {
    empty: 'Zacznij pusty trening',
    recentTitle: 'Ostatnie treningi',
    repeat: 'Powtórz',
    repeatNamed: 'Powtórz: {name}',
    templatesTitle: 'Szablony',
    allTemplates: 'Wszystkie szablony ({count})',
    noTemplates: 'Brak szablonów. Utwórz pierwszy w zakładce Szablony.',
  },
}
