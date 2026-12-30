import type { Widen } from '../../types'
import type { Messages } from '../en'

export const onboarding: Widen<Messages['onboarding']> = {
  language: {
    title: 'Używać GetStrong po polsku?',
    fromPhone: 'Wybraliśmy polski, bo taki język ma twój telefon.',
    keep: 'Zostaw polski',
    others: 'Albo wybierz inny język',
    unsupportedTitle: 'GetStrong nie ma jeszcze języka twojego telefonu',
    unsupportedBody: 'Wybierz język, którego chcesz używać.',
    choices: 'Języki',
    settingsHint: 'Możesz to zmienić w Ustawieniach.',
  },
  whatsNew: {
    title: 'Co nowego',
    gotIt: 'Rozumiem',
    seeAll: 'Zobacz wszystko',
    backToProfile: 'Profil',
    version: 'Wersja {version}',
  },
}
