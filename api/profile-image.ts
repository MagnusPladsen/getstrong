import { ImageResponse } from '@vercel/og'
import { profileCard } from './_lib/profile-card.js'
import { fetchPreviewProfile, normalizeUsername, readSupabaseSettings } from './_lib/profile-preview.js'

/** The link-preview image for a public profile; private or missing profiles get a 404. */
export async function GET(request: Request): Promise<Response> {
  const username = normalizeUsername(new URL(request.url).searchParams.get('username'))
  const settings = readSupabaseSettings(process.env)
  const profile = username && settings ? await fetchPreviewProfile(username, settings).catch(() => undefined) : undefined
  if (!profile) return new Response('Not found', { status: 404 })
  return new ImageResponse(profileCard(profile), {
    width: 1200,
    height: 630,
    headers: { 'Cache-Control': 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400' },
  })
}
