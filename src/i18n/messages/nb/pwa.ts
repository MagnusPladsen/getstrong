import type { Widen } from '../../types'
import type { Messages } from '../en'

export const pwa: Widen<Messages['pwa']> = {
  iosSteps: {
    safari: 'Åpne denne siden i Safari.',
    share: 'Trykk på Del-knappen.',
    add: 'Velg «Legg til på Hjem-skjerm», og trykk Legg til.',
  },
  androidSteps: {
    chrome: 'Åpne denne siden i Chrome.',
    menu: 'Trykk på ⋮-menyen.',
    install: 'Velg «Installer app» eller «Legg til på startskjermen».',
  },
  update: {
    ready: 'En ny versjon er klar',
    apply: 'Oppdater',
    dismiss: 'Ikke nå',
  },
}
