import type { Widen } from '../../types'
import type { Messages } from '../en'

export const restTimer: Widen<Messages['restTimer']> = {
  banner: { label: 'Hviletimer', remaining: 'Hvile igjen', minus15: '−15 s', plus15: '+15 s', skip: 'Hopp over' },
  exerciseRest: { off: 'Av', label: 'Hvile etter {name}', default: 'Standard ({time})', none: 'Ingen hviletimer' },
}
