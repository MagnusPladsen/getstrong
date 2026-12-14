import type { Widen } from '../../types'
import type { Messages } from '../en'

export const community: Widen<Messages['community']> = {
  popular: 'Populær',
  popularWithOthers: 'Populært hos andre',
  popularHint: 'Det folk på GetStrong trente mest denne måneden',
  people: { one: '{count} person', other: '{count} personer' },
}
