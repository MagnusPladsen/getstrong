const DECIMAL_PATTERN = /^(?:\d+[.,]?\d*|[.,]\d+)$/
const DURATION_PART_PATTERN = /^\d+$/
const DURATION_SEPARATOR_PATTERN = /[:.,]/
const SECONDS_PER_MINUTE = 60
const MAX_DURATION_PARTS = 3

export function parseNumberInput(raw: string): number | undefined {
  const trimmed = raw.trim()
  if (!DECIMAL_PATTERN.test(trimmed)) return undefined
  return Number(trimmed.replace(',', '.'))
}

export function parseWholeNumberInput(raw: string): number | undefined {
  const value = parseNumberInput(raw)
  return value !== undefined && Number.isInteger(value) ? value : undefined
}

/**
 * Reads "1:30" as 90 seconds and plain digits as seconds. Phone number pads have no colon,
 * so a dot or comma works as one: "1.30" and "1,30" are 1:30 too.
 */
export function parseDuration(raw: string): number | undefined {
  const parts = raw.trim().split(DURATION_SEPARATOR_PATTERN)
  if (parts.length > MAX_DURATION_PARTS) return undefined
  if (!parts.every((part) => DURATION_PART_PATTERN.test(part))) return undefined
  const values = parts.map(Number)
  if (values.slice(1).some((value) => value >= SECONDS_PER_MINUTE)) return undefined
  return values.reduce((total, value) => total * SECONDS_PER_MINUTE + value, 0)
}

export function formatDuration(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = String(totalSeconds % 60).padStart(2, '0')
  if (hours === 0) return `${minutes}:${seconds}`
  return `${hours}:${String(minutes).padStart(2, '0')}:${seconds}`
}

export function formatElapsed(ms: number): string {
  return formatDuration(Math.max(0, Math.floor(ms / 1000)))
}
