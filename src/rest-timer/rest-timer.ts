export interface RestTimerState {
  startedAt: number
  endsAt: number
  durationSec: number
}

export function startRest(durationSec: number, now: number): RestTimerState {
  return { startedAt: now, endsAt: now + durationSec * 1000, durationSec }
}

export function adjustRest(state: RestTimerState, deltaSec: number, now: number = Date.now()): RestTimerState {
  const endsAt = Math.max(now, state.endsAt + deltaSec * 1000)
  return { ...state, endsAt, durationSec: Math.round((endsAt - state.startedAt) / 1000) }
}

export function remainingSec(state: RestTimerState, now: number): number {
  return Math.max(0, Math.ceil((state.endsAt - now) / 1000))
}

export function isFinished(state: RestTimerState, now: number): boolean {
  return now >= state.endsAt
}
