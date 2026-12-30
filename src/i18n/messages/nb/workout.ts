import type { Widen } from '../../types'
import type { Messages } from '../en'

export const workout: Widen<Messages['workout']> = {
  title: 'Trening',
  tabs: {
    label: 'Treningsvisninger',
    start: 'Start',
    templates: 'Maler',
    history: 'Historikk',
    current: 'Pågår',
  },
  start: {
    sheetTitle: 'Start økt',
    empty: 'Tom økt',
    emptyHint: 'Legg til øvelser underveis',
    templatesTitle: 'Fra en mal',
    allTemplates: 'Alle maler ({count})',
    noTemplates: 'Ingen maler ennå. Lag en under Maler.',
    startNamed: 'Start {name}',
    recentTitle: 'Gjenta en tidligere økt',
    repeatNamed: 'Gjenta {name}',
    noWorkouts: 'Ingen fullførte økter ennå. De dukker opp her.',
  },
}
