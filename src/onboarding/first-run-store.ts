import { useSyncExternalStore } from 'react'
import type { GetStrongDb } from '@/db/db'
import { isRelease, latestRelease, unseenWhatsNew, WHATS_NEW, type WhatsNewItem } from '@/home/whats-new'
import { hasChosenLocale } from '@/i18n/locale-store'

/** Set once the person has answered (or closed) the language question, or picked a language in Settings. */
export const LANGUAGE_CONFIRMED_KEY = 'gs-language-confirmed'
/** The newest release this device has been shown: its date, with '.2' and up for a later release of the same day. */
export const WHATS_NEW_SEEN_KEY = 'gs-whats-new-seen'
/** Automated browsers and tests skip both sheets unless this is set, so tours are not blocked by them. */
export const FORCE_FIRST_RUN_KEY = 'gs-force-first-run'

export interface FirstRunState {
  /** True while the language question still has to be answered. */
  isLanguageQuestionOpen: boolean
  /** Entries to announce after an update. Empty when there is nothing to show, or it is not known yet. */
  unseen: readonly WhatsNewItem[]
}

const IDLE: FirstRunState = { isLanguageQuestionOpen: false, unseen: [] }

let state: FirstRunState = IDLE
let hasStarted = false
const listeners = new Set<() => void>()

function setState(next: FirstRunState): void {
  state = next
  listeners.forEach((listener) => listener())
}

function readItem(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function saveItem(key: string, value: string): void {
  try {
    localStorage.setItem(key, value)
  } catch {
    // Storage can be blocked (private mode): the sheets may then show again on the next launch.
  }
}

/** True in a browser driven by a script and in unit tests, where a sheet on launch would only be in the way. */
function isAutomatedRun(): boolean {
  if (readItem(FORCE_FIRST_RUN_KEY) !== null) return false
  return import.meta.env.MODE === 'test' || (typeof navigator !== 'undefined' && navigator.webdriver === true)
}

function readSeenRelease(): string | undefined {
  const stored = readItem(WHATS_NEW_SEEN_KEY)
  return stored !== null && isRelease(stored) ? stored : undefined
}

/**
 * Works out, once per launch, whether to ask about the language and what to announce.
 * - Language: asked when it has never been confirmed. Someone who picked one in Settings has answered already.
 * - What's new: a brand-new install (first launch, no workouts) gets the newest release marked as seen without a sheet.
 *   Anyone else sees what was released after the release this device last saw, or the latest day's when it has none yet.
 * The result lives outside React, because switching language re-mounts the whole app.
 */
export async function startFirstRun(db: GetStrongDb, items: readonly WhatsNewItem[] = WHATS_NEW): Promise<void> {
  if (hasStarted) return
  hasStarted = true
  if (isAutomatedRun()) return

  const wasLanguageConfirmed = readItem(LANGUAGE_CONFIRMED_KEY) !== null
  const hasPickedInSettings = hasChosenLocale()
  if (!wasLanguageConfirmed && hasPickedInSettings) saveItem(LANGUAGE_CONFIRMED_KEY, '1')
  if (!wasLanguageConfirmed && !hasPickedInSettings) setState({ ...state, isLanguageQuestionOpen: true })

  const latest = latestRelease(items)
  if (latest === undefined) return
  const seenRelease = readSeenRelease()
  if (seenRelease === undefined && !wasLanguageConfirmed) {
    let workoutCount: number
    try {
      workoutCount = await db.sessions.count()
    } catch {
      // Without the database there is no telling a new install from an old one. Stay quiet and ask again next launch.
      return
    }
    if (workoutCount === 0) return saveItem(WHATS_NEW_SEEN_KEY, latest)
  }
  setState({ ...state, unseen: unseenWhatsNew(seenRelease, items) })
}

/** Records the answer to the language question and closes it. */
export function confirmLanguage(): void {
  saveItem(LANGUAGE_CONFIRMED_KEY, '1')
  if (state.isLanguageQuestionOpen) setState({ ...state, isLanguageQuestionOpen: false })
}

/** Marks every release up to the newest as seen, so the sheet stays away until the next one. */
export function markWhatsNewSeen(items: readonly WhatsNewItem[] = WHATS_NEW): void {
  const latest = latestRelease(items)
  if (latest !== undefined) saveItem(WHATS_NEW_SEEN_KEY, latest)
  if (state.unseen.length > 0) setState({ ...state, unseen: [] })
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function getState(): FirstRunState {
  return state
}

/** What the first-run sheets should show right now. */
export function useFirstRun(): FirstRunState {
  return useSyncExternalStore(subscribe, getState, getState)
}

/** Test helper: forget this launch, so the next `startFirstRun` reads storage again. */
export function resetFirstRunForTests(): void {
  hasStarted = false
  setState(IDLE)
}
