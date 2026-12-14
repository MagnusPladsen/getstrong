import type { Widen } from '../../types'
import type { Messages } from '../en'

export const plates: Widen<Messages['plates']> = {
  title: 'Talerze',
  close: 'Zamknij',
  less: 'Mniejszy ciężar',
  more: 'Większy ciężar',
  emptyBar: 'Pusty gryf',
  eachSide: 'Na stronę: {plates} {unit}',
  closest: 'Najbliżej da się: {weight} {unit}',
  bar: 'Gryf',
}
