export type ShareOutcome = 'shared' | 'copied' | 'cancelled' | 'failed'

/** Opens the share sheet when there is one, otherwise copies the text (and the link, when given). */
export async function shareText(title: string, text: string, url?: string): Promise<ShareOutcome> {
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share({ title, text, url })
      return 'shared'
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return 'cancelled'
    }
  }
  try {
    await navigator.clipboard.writeText(url ? `${text}: ${url}` : text)
    return 'copied'
  } catch {
    return 'failed'
  }
}
