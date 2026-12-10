import { buildPreviewMeta, fetchPreviewProfile, injectPreviewMeta, normalizeUsername, readSupabaseSettings } from './_lib/profile-preview.js'

/** Serves /u/:username as the app page with link-preview tags, so shared profile links show a card in chats. */
export async function GET(request: Request): Promise<Response> {
  const requestUrl = new URL(request.url)
  const indexResponse = await fetch(new URL('/index.html', requestUrl.origin))
  const html = await indexResponse.text()
  const username = normalizeUsername(requestUrl.searchParams.get('username'))
  const settings = readSupabaseSettings(process.env)
  const profile = username && settings ? await fetchPreviewProfile(username, settings).catch(() => undefined) : undefined
  const meta = buildPreviewMeta(requestUrl.origin, username ?? '', profile)
  return new Response(injectPreviewMeta(html, meta), {
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=0, s-maxage=300, stale-while-revalidate=3600' },
  })
}
