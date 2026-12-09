export function toDateKey(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** Formats a timestamp for an <input type="datetime-local"> in local time. */
export function toDateTimeLocalValue(timestamp: number): string {
  const date = new Date(timestamp)
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${toDateKey(date)}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}
