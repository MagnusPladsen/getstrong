import { compareReleases, groupByRelease, isRelease, latestRelease, releaseOf, unseenWhatsNew, WHATS_NEW, type WhatsNewItem } from './whats-new'

function item(id: string, since: string, part?: number): WhatsNewItem {
  return { id, since, part, textKey: 'home.whatsNew.items.sync', to: '/' }
}

/** The 29th had a second release later in the day: 'd1' and 'd2'. */
const withLaterPart: WhatsNewItem[] = [item('d1', '2026-12-29', 2), item('d2', '2026-12-29', 2), item('c1', '2026-12-29'), item('c2', '2026-12-29'), item('b1', '2026-12-14')]
const threeReleases: WhatsNewItem[] = [item('c1', '2026-12-29'), item('c2', '2026-12-29'), item('b1', '2026-12-14'), item('a1', '2026-12-10'), item('a2', '2026-12-10')]

describe('WHATS_NEW', () => {
  it('should give every entry a release date', () => {
    expect(WHATS_NEW.every((entry) => /^\d{4}-\d{2}-\d{2}$/.test(entry.since))).toBe(true)
  })

  it('should list the entries newest first', () => {
    const releases = WHATS_NEW.map(releaseOf)
    expect(releases).toEqual([...releases].sort(compareReleases).reverse())
  })

  it('should never date an entry in the future of the newest known release day', () => {
    expect(WHATS_NEW.every((entry) => entry.since <= '2026-12-31')).toBe(true)
  })

  it('should announce the later changes of 31 December to a phone that already saw that day', () => {
    expect(unseenWhatsNew('2026-12-31').map((entry) => entry.id)).toEqual(['workout-drawer', 'start-lists', 'messages-on-top', 'picture-how-to', 'softer-figures', 'show-the-drawing'])
    expect(latestRelease()).toBe('2026-12-31.2')
    expect(unseenWhatsNew('2026-12-31.2')).toEqual([])
  })

  it('should not use an id twice', () => {
    expect(new Set(WHATS_NEW.map((entry) => entry.id)).size).toBe(WHATS_NEW.length)
  })
})

describe('groupByRelease', () => {
  it('should group entries by release date, newest release first', () => {
    expect(groupByRelease(threeReleases).map((release) => [release.since, release.items.map((entry) => entry.id)])).toEqual([
      ['2026-12-29', ['c1', 'c2']],
      ['2026-12-14', ['b1']],
      ['2026-12-10', ['a1', 'a2']],
    ])
  })

  it('should name the newest release', () => {
    expect(latestRelease(threeReleases)).toBe('2026-12-29')
  })

  it('should have no latest release for an empty list', () => {
    expect(latestRelease([])).toBeUndefined()
  })
})

describe('unseenWhatsNew', () => {
  it('should show only the latest release to a device that has never seen the list', () => {
    expect(unseenWhatsNew(undefined, threeReleases).map((entry) => entry.id)).toEqual(['c1', 'c2'])
  })

  it('should show everything released after the seen date', () => {
    expect(unseenWhatsNew('2026-12-10', threeReleases).map((entry) => entry.id)).toEqual(['c1', 'c2', 'b1'])
  })

  it('should show nothing when the latest release was seen', () => {
    expect(unseenWhatsNew('2026-12-29', threeReleases)).toEqual([])
  })
})

describe('a later release on the same day', () => {
  it('should name it by the date and its part, and the first one by the date alone', () => {
    expect(releaseOf(item('d1', '2026-12-29', 2))).toBe('2026-12-29.2')
    expect(releaseOf(item('c1', '2026-12-29'))).toBe('2026-12-29')
    expect(releaseOf(item('c1', '2026-12-29', 1))).toBe('2026-12-29')
  })

  it('should order releases by date, then by part as a number', () => {
    expect(['2026-12-29.10', '2026-12-30', '2026-12-29', '2026-12-29.2', '2026-12-14'].sort(compareReleases)).toEqual(['2026-12-14', '2026-12-29', '2026-12-29.2', '2026-12-29.10', '2026-12-30'])
  })

  it('should tell a stored release from anything else', () => {
    expect(['2026-12-29', '2026-12-29.2'].every(isRelease)).toBe(true)
    expect(['', 'yesterday', '2026-12-29.', '2026-12-29.b', '29.12.2026'].some(isRelease)).toBe(false)
  })

  it('should be the latest release', () => {
    expect(latestRelease(withLaterPart)).toBe('2026-12-29.2')
  })

  it('should be announced to a device that saw the earlier release of that day, and only it', () => {
    expect(unseenWhatsNew('2026-12-29', withLaterPart).map((entry) => entry.id)).toEqual(['d1', 'd2'])
    expect(unseenWhatsNew('2026-12-14', withLaterPart).map((entry) => entry.id)).toEqual(['d1', 'd2', 'c1', 'c2'])
    expect(unseenWhatsNew('2026-12-29.2', withLaterPart)).toEqual([])
  })

  it('should show the whole latest day to a device that has never seen the list', () => {
    expect(unseenWhatsNew(undefined, withLaterPart).map((entry) => entry.id)).toEqual(['d1', 'd2', 'c1', 'c2'])
  })

  it('should show under the one date', () => {
    expect(groupByRelease(withLaterPart).map((release) => [release.since, release.items.length])).toEqual([
      ['2026-12-29', 4],
      ['2026-12-14', 1],
    ])
  })
})
