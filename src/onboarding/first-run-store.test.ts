import { renderHook } from '@testing-library/react'
import { db } from '@/db/db'
import type { WhatsNewItem } from '@/home/whats-new'
import { startSession } from '@/session/session-repo'
import { FORCE_FIRST_RUN_KEY, LANGUAGE_CONFIRMED_KEY, WHATS_NEW_SEEN_KEY, confirmLanguage, markWhatsNewSeen, resetFirstRunForTests, startFirstRun, useFirstRun } from './first-run-store'

function item(id: string, since: string): WhatsNewItem {
  return { id, since, textKey: 'home.whatsNew.items.sync', to: '/' }
}

const ITEMS = [item('new-1', '2026-12-29'), item('new-2', '2026-12-29'), item('mid', '2026-12-14'), item('old', '2026-12-10')]

function currentState() {
  return renderHook(() => useFirstRun()).result.current
}

async function addWorkout() {
  await startSession(db, { now: 1 })
}

beforeEach(async () => {
  localStorage.clear()
  localStorage.setItem(FORCE_FIRST_RUN_KEY, '1')
  resetFirstRunForTests()
  await Promise.all([db.sessions.clear(), db.sessionExercises.clear(), db.sets.clear()])
})

describe('language question', () => {
  it('should ask on the first launch when no language was confirmed', async () => {
    await startFirstRun(db, ITEMS)
    expect(currentState().isLanguageQuestionOpen).toBe(true)
  })

  it('should not ask again once the language was confirmed', async () => {
    localStorage.setItem(LANGUAGE_CONFIRMED_KEY, '1')
    await startFirstRun(db, ITEMS)
    expect(currentState().isLanguageQuestionOpen).toBe(false)
  })

  it('should confirm silently when a language was already picked in Settings', async () => {
    localStorage.setItem('gs-language', 'nb')
    await startFirstRun(db, ITEMS)
    expect(currentState().isLanguageQuestionOpen).toBe(false)
    expect(localStorage.getItem(LANGUAGE_CONFIRMED_KEY)).toBe('1')
  })

  it('should close and remember the answer when confirmed', async () => {
    await startFirstRun(db, ITEMS)
    confirmLanguage()
    expect(currentState().isLanguageQuestionOpen).toBe(false)
    expect(localStorage.getItem(LANGUAGE_CONFIRMED_KEY)).toBe('1')
  })
})

describe('what’s new after an update', () => {
  it('should stay quiet on a brand-new install and mark the latest release as seen', async () => {
    await startFirstRun(db, ITEMS)
    expect(currentState().unseen).toEqual([])
    expect(localStorage.getItem(WHATS_NEW_SEEN_KEY)).toBe('2026-12-29')
  })

  it('should show an existing user without a seen date only the latest release', async () => {
    await addWorkout()
    await startFirstRun(db, ITEMS)
    expect(currentState().unseen.map((entry) => entry.id)).toEqual(['new-1', 'new-2'])
  })

  it('should not mark anything as seen before the existing user has closed the list', async () => {
    await addWorkout()
    await startFirstRun(db, ITEMS)
    expect(localStorage.getItem(WHATS_NEW_SEEN_KEY)).toBeNull()
  })

  it('should show everything released after the seen date', async () => {
    localStorage.setItem(LANGUAGE_CONFIRMED_KEY, '1')
    localStorage.setItem(WHATS_NEW_SEEN_KEY, '2026-12-10')
    await startFirstRun(db, ITEMS)
    expect(currentState().unseen.map((entry) => entry.id)).toEqual(['new-1', 'new-2', 'mid'])
  })

  it('should show nothing when the latest release was already seen', async () => {
    localStorage.setItem(WHATS_NEW_SEEN_KEY, '2026-12-29')
    await addWorkout()
    await startFirstRun(db, ITEMS)
    expect(currentState().unseen).toEqual([])
  })

  it('should show a later release of a day to a device that saw the first release of that day, then remember it', async () => {
    const later: WhatsNewItem = { ...item('later', '2026-12-29'), part: 2 }
    localStorage.setItem(WHATS_NEW_SEEN_KEY, '2026-12-29')
    await addWorkout()
    await startFirstRun(db, [later, ...ITEMS])
    expect(currentState().unseen.map((entry) => entry.id)).toEqual(['later'])
    markWhatsNewSeen([later, ...ITEMS])
    expect(localStorage.getItem(WHATS_NEW_SEEN_KEY)).toBe('2026-12-29.2')
    resetFirstRunForTests()
    await startFirstRun(db, [later, ...ITEMS])
    expect(currentState().unseen).toEqual([])
  })

  it('should treat a damaged seen date like a missing one', async () => {
    localStorage.setItem(WHATS_NEW_SEEN_KEY, 'yesterday')
    await addWorkout()
    await startFirstRun(db, ITEMS)
    expect(currentState().unseen.map((entry) => entry.id)).toEqual(['new-1', 'new-2'])
  })

  it('should show the list to someone who confirmed the language on an earlier launch but has no seen date', async () => {
    localStorage.setItem(LANGUAGE_CONFIRMED_KEY, '1')
    await startFirstRun(db, ITEMS)
    expect(currentState().unseen.map((entry) => entry.id)).toEqual(['new-1', 'new-2'])
  })

  it('should store the latest release and clear the list when marked as seen', async () => {
    await addWorkout()
    await startFirstRun(db, ITEMS)
    markWhatsNewSeen(ITEMS)
    expect(currentState().unseen).toEqual([])
    expect(localStorage.getItem(WHATS_NEW_SEEN_KEY)).toBe('2026-12-29')
  })

  it('should stay quiet and write nothing when the database cannot be read', async () => {
    const count = vi.spyOn(db.sessions, 'count').mockRejectedValue(new Error('blocked'))
    await startFirstRun(db, ITEMS)
    expect(currentState().unseen).toEqual([])
    expect(localStorage.getItem(WHATS_NEW_SEEN_KEY)).toBeNull()
    count.mockRestore()
  })
})

describe('automated runs', () => {
  it('should skip both sheets in tests and scripted browsers unless forced', async () => {
    localStorage.removeItem(FORCE_FIRST_RUN_KEY)
    await addWorkout()
    await startFirstRun(db, ITEMS)
    expect(currentState()).toEqual({ isLanguageQuestionOpen: false, unseen: [] })
    expect(localStorage.getItem(LANGUAGE_CONFIRMED_KEY)).toBeNull()
  })

  it('should work out the launch only once', async () => {
    await startFirstRun(db, ITEMS)
    confirmLanguage()
    localStorage.removeItem(LANGUAGE_CONFIRMED_KEY)
    await startFirstRun(db, ITEMS)
    expect(currentState().isLanguageQuestionOpen).toBe(false)
  })
})
