import type { Widen } from '../../types'
import type { Messages } from '../en'

export const community: Widen<Messages['community']> = {
  popular: 'Popularny',
  popularWithOthers: 'Popularne u innych',
  popularHint: 'Co ludzie na GetStrong trenowali najczęściej w tym miesiącu',
  people: { one: '{count} osoba', few: '{count} osoby', many: '{count} osób', other: '{count} osoby' },
}
