import { buildPreviewMeta, describeProfile, fetchPreviewProfile, injectPreviewMeta, normalizeUsername, type PreviewProfile } from './profile-preview.js'

const PROFILE: PreviewProfile = { username: 'anna_lifts', level: 12, rank: 'Iron', workouts: 48, weekStreak: 5, records: 9 }
const HTML = '<html><head><meta name="description" content="Free workout tracker that works offline." /><title>GetStrong</title></head><body></body></html>'

describe('normalizeUsername', () => {
  it('should lowercase a valid username', () => {
    expect(normalizeUsername('Anna_Lifts')).toBe('anna_lifts')
  })

  it('should reject a username with characters a profile cannot have', () => {
    expect(normalizeUsername('anna"><script>')).toBeUndefined()
  })
})

describe('describeProfile', () => {
  it('should list level, rank, workouts and streak', () => {
    expect(describeProfile(PROFILE)).toBe('Level 12 · Iron, 48 workouts, 5-week streak')
  })

  it('should leave out the streak when there is none', () => {
    expect(describeProfile({ ...PROFILE, workouts: 1, weekStreak: 0 })).toBe('Level 12 · Iron, 1 workout')
  })
})

describe('buildPreviewMeta', () => {
  it('should invite people to see the profile with its card image', () => {
    const meta = buildPreviewMeta('https://getstrong.pladsen.dev', 'anna_lifts', PROFILE)
    expect(meta).toEqual({
      title: '@anna_lifts on GetStrong',
      description: 'See my GetStrong profile. Level 12 · Iron, 48 workouts, 5-week streak.',
      imageUrl: 'https://getstrong.pladsen.dev/api/profile-image?username=anna_lifts',
      pageUrl: 'https://getstrong.pladsen.dev/u/anna_lifts',
    })
  })

  it('should fall back to the app preview when the profile is private or missing', () => {
    expect(buildPreviewMeta('https://getstrong.pladsen.dev', 'ghost', undefined).title).toBe('GetStrong')
  })
})

describe('injectPreviewMeta', () => {
  it('should replace the page title', () => {
    const html = injectPreviewMeta(HTML, buildPreviewMeta('https://x.test', 'anna_lifts', PROFILE))
    expect(html).toContain('<title>@anna_lifts on GetStrong</title>')
  })

  it('should add the preview image tag', () => {
    const html = injectPreviewMeta(HTML, buildPreviewMeta('https://x.test', 'anna_lifts', PROFILE))
    expect(html).toContain('<meta property="og:image" content="https://x.test/api/profile-image?username=anna_lifts" />')
  })

  it('should escape quotes and angle brackets from profile data', () => {
    const html = injectPreviewMeta(HTML, buildPreviewMeta('https://x.test', 'anna_lifts', { ...PROFILE, rank: '"><script>' }))
    expect(html).not.toContain('<script>')
  })
})

describe('fetchPreviewProfile', () => {
  const settings = { url: 'https://db.test', publishableKey: 'sb_publishable_test' }

  it('should read the public snapshot', async () => {
    const fetchFn = vi.fn(async () => Response.json([{ username: 'anna_lifts', snapshot: { level: 12, rank: 'Iron', workouts: 48, weekStreak: 5, records: 9 } }]))
    expect(await fetchPreviewProfile('anna_lifts', settings, fetchFn)).toEqual(PROFILE)
  })

  it('should return nothing for a private or missing profile', async () => {
    const fetchFn = vi.fn(async () => Response.json([]))
    expect(await fetchPreviewProfile('ghost', settings, fetchFn)).toBeUndefined()
  })
})
