import type { Widen } from '../../types'
import type { Messages } from '../en'

export const importer: Widen<Messages['importer']> = {
  errors: {
    notStrong: 'Dette ser ikke ut som en eksport fra Strong. Velg CSV-fila fra Strong › Settings › Export data.',
    notHevy: 'Dette ser ikke ut som en eksport fra Hevy. Velg CSV-fila fra Hevy › Settings › Export & import data.',
    unreadableDate: 'Klarte ikke å lese datoen «{date}» i fila fra {app}.',
  },
}
