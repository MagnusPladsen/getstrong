import type { Widen } from '../../types'
import type { Messages } from '../en'

export const workout: Widen<Messages['workout']> = {
  title: 'Trening',
  tabs: {
    label: 'Treningsvisninger',
    start: 'Start',
    templates: 'Maler',
    history: 'Historikk',
  },
  start: {
    empty: 'Start tom økt',
    recentTitle: 'Siste økter',
    repeat: 'Gjenta',
    repeatNamed: 'Gjenta {name}',
    templatesTitle: 'Maler',
    allTemplates: 'Alle maler ({count})',
    noTemplates: 'Ingen maler ennå. Lag en under Maler.',
  },
}
