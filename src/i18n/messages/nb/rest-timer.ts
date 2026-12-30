import type { Widen } from '../../types'
import type { Messages } from '../en'

export const restTimer: Widen<Messages['restTimer']> = {
  banner: { label: 'Pausetimer', remaining: 'Pause igjen', minus15: '−15 s', plus15: '+15 s', skip: 'Hopp over' },
  exerciseRest: { heading: 'Pause etter hvert sett', off: 'Av', label: 'Pause etter {name}', default: 'Standard ({time})', none: 'Ingen pausetimer' },
}
