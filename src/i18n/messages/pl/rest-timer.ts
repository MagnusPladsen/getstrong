import type { Widen } from '../../types'
import type { Messages } from '../en'

export const restTimer: Widen<Messages['restTimer']> = {
  banner: { label: 'Minutnik przerwy', remaining: 'Pozostała przerwa', minus15: '−15 s', plus15: '+15 s', skip: 'Pomiń' },
  exerciseRest: { heading: 'Przerwa po każdej serii', off: 'Wył.', label: 'Przerwa po: {name}', default: 'Domyślnie ({time})', none: 'Bez minutnika przerwy' },
}
