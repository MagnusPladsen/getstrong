import { groupByRelease, latestRelease, pickWhatsNew, unseenWhatsNew, WHATS_NEW, WHATS_NEW_COUNT, type WhatsNewItem } from './whats-new'

function item(id: string, since: string): WhatsNewItem {
  return { id, since, textKey: 'home.whatsNew.items.sync', to: '/' }
}

const items: WhatsNewItem[] = Array.from({ length: WHATS_NEW_COUNT + 2 }, (_, index) => item(`n${index}`, '2026-12-29'))
const threeReleases: WhatsNewItem[] = [item('c1', '2026-12-29'), item('c2', '2026-12-29'), item('b1', '2026-12-14'), item('a1', '2026-12-10'), item('a2', '2026-12-10')]

describe('WHATS_NEW', () => {
  it('should give every entry a release date', () => {
    expect(WHATS_NEW.every((entry) => /^\d{4}-\d{2}-\d{2}$/.test(entry.since))).toBe(true)
  })

  it('should list the entries newest first', () => {
    const dates = WHATS_NEW.map((entry) => entry.since)
    expect(dates).toEqual([...dates].sort().reverse())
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

describe('pickWhatsNew', () => {
  it('should show the newest item on the first visit', () => {
    expect(pickWhatsNew(0, items)?.id).toBe('n0')
  })

  it('should rotate to the next item on each visit', () => {
    expect(pickWhatsNew(1, items)?.id).toBe('n1')
  })

  it('should wrap around within the newest items only', () => {
    expect(pickWhatsNew(WHATS_NEW_COUNT, items)?.id).toBe('n0')
  })

  it('should only rotate through the two latest releases', () => {
    const picked = new Set([0, 1, 2, 3, 4, 5].map((visit) => pickWhatsNew(visit, threeReleases)?.id))
    expect([...picked]).toEqual(['c1', 'c2', 'b1'])
  })
})
