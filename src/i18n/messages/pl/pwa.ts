import type { Widen } from '../../types'
import type { Messages } from '../en'

export const pwa: Widen<Messages['pwa']> = {
  iosSteps: {
    safari: 'Otwórz tę stronę w Safari.',
    share: 'Stuknij przycisk Udostępnij.',
    add: 'Wybierz „Do ekranu początkowego”, potem stuknij Dodaj.',
  },
  androidSteps: {
    chrome: 'Otwórz tę stronę w Chrome.',
    menu: 'Stuknij menu ⋮.',
    install: 'Wybierz „Zainstaluj aplikację” albo „Dodaj do ekranu głównego”.',
  },
  update: {
    ready: 'Nowa wersja jest gotowa',
    apply: 'Aktualizuj',
    dismiss: 'Nie teraz',
  },
}
