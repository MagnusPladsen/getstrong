export const WATER_REMINDER_SETTING = 'waterReminders'
export const WATER_INTERVAL_MIN = 15
const WATER_INTERVAL_MS = WATER_INTERVAL_MIN * 60_000

/** How many reminders are due since the workout started (one per full interval). */
export function countDueReminders(startedAt: number, now: number): number {
  return Math.max(0, Math.floor((now - startedAt) / WATER_INTERVAL_MS))
}

export interface WaterReminderState {
  acknowledged: number
  isMuted: boolean
}

const storageKey = (sessionId: string) => `getstrong.water.${sessionId}`

export function readWaterState(sessionId: string): WaterReminderState {
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey(sessionId)) ?? 'null') as Partial<WaterReminderState> | null
    return { acknowledged: Number(stored?.acknowledged ?? 0), isMuted: stored?.isMuted === true }
  } catch {
    return { acknowledged: 0, isMuted: false }
  }
}

export function saveWaterState(sessionId: string, state: WaterReminderState): void {
  try {
    localStorage.setItem(storageKey(sessionId), JSON.stringify(state))
  } catch {
    // Without storage the reminder may show once more after a reload.
  }
}
