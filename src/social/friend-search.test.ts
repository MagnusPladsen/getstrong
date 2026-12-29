import { isSearchable, normalizeSearchQuery, parseFoundProfiles, relationTo } from './friend-search'
import type { Friend } from './social-api'

describe('normalizeSearchQuery', () => {
  it('should lower-case and trim what was typed', () => {
    expect(normalizeSearchQuery('  Anna_Lifts ')).toBe('anna_lifts')
  })

  it('should drop a leading @, with or without spaces around it', () => {
    expect([normalizeSearchQuery('@anna'), normalizeSearchQuery(' @@ Anna')]).toEqual(['anna', 'anna'])
  })

  it('should keep an @ that is not at the start', () => {
    expect(normalizeSearchQuery('an@na')).toBe('an@na')
  })

  it('should cut a very long query at 30 characters', () => {
    expect(normalizeSearchQuery('a'.repeat(80))).toHaveLength(30)
  })

  it('should leave % and _ alone, since the server treats them as plain characters', () => {
    expect(normalizeSearchQuery('100%_real')).toBe('100%_real')
  })
})

describe('isSearchable', () => {
  it('should need at least 2 characters', () => {
    expect([isSearchable(''), isSearchable('a'), isSearchable('an')]).toEqual([false, false, true])
  })

  it('should not count an @ or spaces towards the length', () => {
    expect(isSearchable(normalizeSearchQuery(' @a '))).toBe(false)
  })
})

describe('parseFoundProfiles', () => {
  it('should read usernames and levels', () => {
    expect(parseFoundProfiles([{ username: 'anna', level: 5 }, { username: 'bodil', level: null }])).toEqual([
      { username: 'anna', level: 5 },
      { username: 'bodil' },
    ])
  })

  it('should drop malformed rows and levels', () => {
    const rows = [null, 'anna', { level: 3 }, { username: '' }, { username: 'cleo', level: '7' }, { username: 'dina', level: -2 }]
    expect(parseFoundProfiles(rows)).toEqual([{ username: 'cleo' }, { username: 'dina' }])
  })

  it('should read anything that is not a list as no one', () => {
    expect([parseFoundProfiles(null), parseFoundProfiles({ username: 'anna' })]).toEqual([[], []])
  })
})

describe('relationTo', () => {
  const friends: Friend[] = [
    { id: 'f1', username: 'anna', status: 'accepted', isIncoming: false },
    { id: 'f2', username: 'bodil', status: 'pending', isIncoming: false },
    { id: 'f3', username: 'cleo', status: 'pending', isIncoming: true },
  ]

  it('should tell friends, sent requests, waiting requests and strangers apart', () => {
    expect(['anna', 'bodil', 'cleo', 'dina'].map((username) => relationTo(username, friends))).toEqual([
      { kind: 'friends' },
      { kind: 'requested' },
      { kind: 'incoming', friendshipId: 'f3' },
      { kind: 'none' },
    ])
  })
})
