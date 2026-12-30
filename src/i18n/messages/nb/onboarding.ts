import type { Widen } from '../../types'
import type { Messages } from '../en'

export const onboarding: Widen<Messages['onboarding']> = {
  language: {
    title: 'Vil du bruke GetStrong på norsk?',
    fromPhone: 'Vi valgte norsk fordi telefonen din bruker det.',
    keep: 'Behold norsk',
    others: 'Eller velg et annet språk',
    unsupportedTitle: 'GetStrong finnes ikke på språket til telefonen din ennå',
    unsupportedBody: 'Velg språket du vil bruke.',
    choices: 'Språk',
    settingsHint: 'Du kan endre dette i Innstillinger.',
  },
  whatsNew: {
    title: 'Hva er nytt',
    gotIt: 'Skjønner',
    seeAll: 'Se alt',
    backToProfile: 'Profil',
    version: 'Versjon {version}',
  },
}
