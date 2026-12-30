import type { Widen } from '../../types'
import type { Messages } from '../en'

export const workout: Widen<Messages['workout']> = {
  title: 'Trening',
  tabs: {
    label: 'Widoki treningu',
    start: 'Start',
    templates: 'Szablony',
    history: 'Historia',
    current: 'Trwa',
  },
  start: {
    sheetTitle: 'Zacznij trening',
    empty: 'Pusty trening',
    emptyHint: 'Dodawaj ćwiczenia w trakcie',
    templatesTitle: 'Z szablonu',
    allTemplates: 'Wszystkie szablony ({count})',
    noTemplates: 'Brak szablonów. Utwórz pierwszy w zakładce Szablony.',
    startNamed: 'Zacznij: {name}',
    recentTitle: 'Powtórz trening',
    repeatNamed: 'Powtórz: {name}',
    noWorkouts: 'Nie masz jeszcze ukończonych treningów. Pojawią się tutaj.',
  },
}
