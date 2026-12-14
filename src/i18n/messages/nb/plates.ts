import type { Widen } from '../../types'
import type { Messages } from '../en'

export const plates: Widen<Messages['plates']> = {
  title: 'Skiver',
  close: 'Lukk',
  less: 'Mindre vekt',
  more: 'Mer vekt',
  emptyBar: 'Bare stanga',
  eachSide: 'Hver side: {plates} {unit}',
  closest: 'Nærmest du kommer: {weight} {unit}',
  bar: 'Stang',
}
