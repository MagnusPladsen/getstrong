import type { Widen } from '../../types'
import type { Messages } from '../en'

export const importer: Widen<Messages['importer']> = {
  errors: {
    notStrong: 'To nie wygląda na eksport ze Stronga. Wybierz plik CSV w Strong › Settings › Export data.',
    notHevy: 'To nie wygląda na eksport z Hevy. Wybierz plik CSV w Hevy › Settings › Export & import data.',
    unreadableDate: 'Nie da się odczytać daty „{date}” w pliku z {app}.',
  },
}
