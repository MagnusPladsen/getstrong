export const PROFILE_SHARE_TEXT = 'See my GetStrong profile'

export interface PreviewProfile {
  username: string
  level: number
  rank: string
  workouts: number
  weekStreak: number
  records: number
}

export interface PreviewMeta {
  title: string
  description: string
  imageUrl: string
  pageUrl: string
}

interface SupabaseSettings {
  url: string
  publishableKey: string
}

const USERNAME_PATTERN = /^[a-z0-9_]{3,20}$/

export function readSupabaseSettings(env: Record<string, string | undefined>): SupabaseSettings | undefined {
  const url = env.VITE_SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL
  const publishableKey = env.VITE_SUPABASE_ANON_KEY || env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  return url && publishableKey ? { url, publishableKey } : undefined
}

export function normalizeUsername(raw: string | null): string | undefined {
  const username = (raw ?? '').trim().toLowerCase()
  return USERNAME_PATTERN.test(username) ? username : undefined
}

function toCount(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.round(value)) : 0
}

/** Reads a public profile with the publishable key; private or missing profiles come back undefined. */
export async function fetchPreviewProfile(username: string, settings: SupabaseSettings, fetchFn: typeof fetch = fetch): Promise<PreviewProfile | undefined> {
  const response = await fetchFn(`${settings.url}/rest/v1/rpc/get_public_profile`, {
    method: 'POST',
    headers: { apikey: settings.publishableKey, Authorization: `Bearer ${settings.publishableKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ p_username: username }),
  })
  if (!response.ok) return undefined
  const rows = (await response.json()) as { username?: unknown; snapshot?: Record<string, unknown> | null }[]
  const row = rows[0]
  if (!row || typeof row.username !== 'string' || !row.snapshot) return undefined
  const { snapshot } = row
  return {
    username: row.username,
    level: Math.max(1, toCount(snapshot.level)),
    rank: typeof snapshot.rank === 'string' ? snapshot.rank : '',
    workouts: toCount(snapshot.workouts),
    weekStreak: toCount(snapshot.weekStreak),
    records: toCount(snapshot.records),
  }
}

function plural(count: number, word: string): string {
  return `${count.toLocaleString('en-US')} ${word}${count === 1 ? '' : 's'}`
}

export function describeProfile(profile: PreviewProfile): string {
  const parts = [`Level ${profile.level}${profile.rank ? ` · ${profile.rank}` : ''}`, plural(profile.workouts, 'workout')]
  if (profile.weekStreak > 0) parts.push(`${profile.weekStreak}-week streak`)
  return parts.join(', ')
}

export function buildPreviewMeta(origin: string, username: string, profile: PreviewProfile | undefined): PreviewMeta {
  const pageUrl = `${origin}/u/${username}`
  if (!profile) {
    return { title: 'GetStrong', description: 'Free workout tracker that works offline.', imageUrl: `${origin}/pwa-512x512.png`, pageUrl }
  }
  return {
    title: `@${profile.username} on GetStrong`,
    description: `${PROFILE_SHARE_TEXT}. ${describeProfile(profile)}.`,
    imageUrl: `${origin}/api/profile-image?username=${encodeURIComponent(profile.username)}`,
    pageUrl,
  }
}

function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

/** Puts the profile's title, description and card image into the app's index.html for link previews. */
export function injectPreviewMeta(html: string, meta: PreviewMeta): string {
  const title = escapeHtml(meta.title)
  const description = escapeHtml(meta.description)
  const tags = [
    `<meta property="og:type" content="profile" />`,
    `<meta property="og:site_name" content="GetStrong" />`,
    `<meta property="og:title" content="${title}" />`,
    `<meta property="og:description" content="${description}" />`,
    `<meta property="og:url" content="${escapeHtml(meta.pageUrl)}" />`,
    `<meta property="og:image" content="${escapeHtml(meta.imageUrl)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
  ].join('\n    ')
  return html
    .replace(/<title>[^<]*<\/title>/, `<title>${title}</title>`)
    .replace(/<meta name="description" content="[^"]*" \/>/, `<meta name="description" content="${description}" />`)
    .replace('</head>', `    ${tags}\n  </head>`)
}
