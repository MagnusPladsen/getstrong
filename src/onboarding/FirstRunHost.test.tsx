import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation, useNavigate } from 'react-router'
import { db } from '@/db/db'
import { latestRelease, WHATS_NEW } from '@/home/whats-new'
import { LocaleBoundary } from '@/i18n/LocaleBoundary'
import { getLocale, resetLocaleForTests } from '@/i18n/locale-store'
import { t } from '@/i18n/translate'
import { finishSession, startSession } from '@/session/session-repo'
import { FORCE_FIRST_RUN_KEY, LANGUAGE_CONFIRMED_KEY, WHATS_NEW_SEEN_KEY, resetFirstRunForTests } from './first-run-store'
import { isFirstRunBlocked } from './first-run-blocked'
import { FirstRunHost } from './FirstRunHost'

vi.mock('@/exercises/exercise-language', () => ({ applyExerciseLanguage: vi.fn(() => Promise.resolve()) }))

const LATEST = WHATS_NEW[0]!

function Where() {
  const location = useLocation()
  const navigate = useNavigate()
  return (
    <>
      <p data-testid="path">{location.pathname}</p>
      <button type="button" onClick={() => void navigate('/progress')}>Leave</button>
    </>
  )
}

function renderHost(path = '/') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <LocaleBoundary>
        <Routes>
          <Route path="*" element={<Where />} />
        </Routes>
        <FirstRunHost />
      </LocaleBoundary>
    </MemoryRouter>,
  )
}

function setPhoneLanguages(languages: string[]) {
  vi.spyOn(navigator, 'languages', 'get').mockReturnValue(languages)
}

async function addFinishedWorkout() {
  const session = await startSession(db, { now: 1 })
  await finishSession(db, session.id, 2)
}

/** Gives the launch check and the workout query time to settle, for tests that expect nothing to show. */
async function settle() {
  await waitFor(() => expect(screen.getByTestId('path')).toBeInTheDocument())
  await new Promise((resolve) => setTimeout(resolve, 60))
}

beforeEach(async () => {
  localStorage.clear()
  localStorage.setItem(FORCE_FIRST_RUN_KEY, '1')
  resetFirstRunForTests()
  resetLocaleForTests('en')
  setPhoneLanguages(['en-GB'])
  await Promise.all([db.sessions.clear(), db.sessionExercises.clear(), db.sets.clear()])
})

afterEach(() => {
  vi.restoreAllMocks()
  resetLocaleForTests('en')
})

describe('language sheet', () => {
  it('should ask a new person to keep the phone’s language or pick another', async () => {
    renderHost()
    const sheet = await screen.findByRole('dialog', { name: 'Use GetStrong in English?' })
    expect(within(sheet).getByRole('button', { name: 'Keep English' })).toBeInTheDocument()
    expect(within(sheet).getByRole('button', { name: 'Norsk (bokmål)' })).toBeInTheDocument()
    expect(within(sheet).getByRole('button', { name: 'Polski' })).toBeInTheDocument()
    expect(within(sheet).queryByRole('button', { name: 'English' })).not.toBeInTheDocument()
    expect(within(sheet).getByText('You can change this in Settings.')).toBeInTheDocument()
  })

  it('should close and confirm without storing a language when the detected one is kept', async () => {
    renderHost()
    await userEvent.click(await screen.findByRole('button', { name: 'Keep English' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(localStorage.getItem(LANGUAGE_CONFIRMED_KEY)).toBe('1')
    expect(localStorage.getItem('gs-language')).toBeNull()
  })

  it('should switch the app at once when another language is picked', async () => {
    renderHost()
    await userEvent.click(await screen.findByRole('button', { name: 'Polski' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(getLocale()).toBe('pl')
    expect(localStorage.getItem('gs-language')).toBe('pl')
    expect(localStorage.getItem(LANGUAGE_CONFIRMED_KEY)).toBe('1')
  })

  it('should count closing the sheet as keeping the detected language', async () => {
    renderHost()
    await screen.findByRole('dialog')
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(localStorage.getItem(LANGUAGE_CONFIRMED_KEY)).toBe('1')
    expect(getLocale()).toBe('en')
  })

  it('should say so and offer every language when the phone’s language is not available', async () => {
    setPhoneLanguages(['de-DE', 'en-US'])
    renderHost()
    const sheet = await screen.findByRole('dialog', { name: 'GetStrong is not in your phone’s language yet' })
    expect(within(sheet).getAllByRole('button').map((button) => button.textContent)).toEqual(['English', 'Norsk (bokmål)', 'Polski'])
  })

  it('should not ask someone who already picked a language in Settings', async () => {
    localStorage.setItem('gs-language', 'nb')
    renderHost()
    await settle()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(localStorage.getItem(LANGUAGE_CONFIRMED_KEY)).toBe('1')
  })
})

describe('what’s new sheet', () => {
  it('should not show on a brand-new install', async () => {
    renderHost()
    await userEvent.click(await screen.findByRole('button', { name: 'Keep English' }))
    await settle()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(localStorage.getItem(WHATS_NEW_SEEN_KEY)).toBe(latestRelease())
  })

  it('should show an existing person the latest release once the language is confirmed', async () => {
    localStorage.setItem(LANGUAGE_CONFIRMED_KEY, '1')
    await addFinishedWorkout()
    renderHost()
    const sheet = await screen.findByRole('dialog', { name: 'What’s new' })
    expect(within(sheet).getByText(t(LATEST.textKey))).toBeInTheDocument()
    expect(within(sheet).queryByText(t(WHATS_NEW[WHATS_NEW.length - 1]!.textKey))).not.toBeInTheDocument()
  })

  it('should mark the release as seen when Got it is tapped', async () => {
    localStorage.setItem(LANGUAGE_CONFIRMED_KEY, '1')
    await addFinishedWorkout()
    renderHost()
    await userEvent.click(await screen.findByRole('button', { name: 'Got it' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(localStorage.getItem(WHATS_NEW_SEEN_KEY)).toBe(latestRelease())
  })

  it('should go to the place a line is about and mark it seen', async () => {
    localStorage.setItem(LANGUAGE_CONFIRMED_KEY, '1')
    await addFinishedWorkout()
    renderHost()
    const sheet = await screen.findByRole('dialog', { name: 'What’s new' })
    const settingsEntry = WHATS_NEW.find((entry) => entry.since === LATEST.since && entry.to === '/settings')!
    await userEvent.click(within(sheet).getByRole('link', { name: t(settingsEntry.textKey) }))
    expect(screen.getByTestId('path')).toHaveTextContent('/settings')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(localStorage.getItem(WHATS_NEW_SEEN_KEY)).toBe(latestRelease())
  })

  it('should lead to the full list from See everything', async () => {
    localStorage.setItem(LANGUAGE_CONFIRMED_KEY, '1')
    await addFinishedWorkout()
    renderHost()
    await userEvent.click(await screen.findByRole('link', { name: 'See everything' }))
    expect(screen.getByTestId('path')).toHaveTextContent('/whats-new')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})

describe('order', () => {
  it('should ask about the language first and show what’s new only after that', async () => {
    await addFinishedWorkout()
    renderHost()
    await screen.findByRole('dialog', { name: 'Use GetStrong in English?' })
    expect(screen.getAllByRole('dialog')).toHaveLength(1)
    await userEvent.click(screen.getByRole('button', { name: 'Keep English' }))
    expect(await screen.findByRole('dialog', { name: 'What’s new' })).toBeInTheDocument()
    expect(screen.getAllByRole('dialog')).toHaveLength(1)
  })

  it('should still show what’s new after a language switch re-mounts the app', async () => {
    await addFinishedWorkout()
    renderHost()
    await userEvent.click(await screen.findByRole('button', { name: 'Norsk (bokmål)' }))
    expect(await screen.findByRole('dialog', { name: 'Hva er nytt' })).toBeInTheDocument()
    expect(screen.getAllByRole('dialog')).toHaveLength(1)
  })
})

describe('during a workout', () => {
  it('should not cover a running workout, and ask after leaving it', async () => {
    await startSession(db, { now: 1 })
    renderHost('/workout')
    await settle()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(localStorage.getItem(LANGUAGE_CONFIRMED_KEY)).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Leave' }))
    expect(await screen.findByRole('dialog', { name: 'Use GetStrong in English?' })).toBeInTheDocument()
  })

  it('should not cover the finish page', async () => {
    await addFinishedWorkout()
    renderHost('/done/some-workout')
    await settle()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('should show on the workout page when no workout is running', () => {
    expect(isFirstRunBlocked('/workout', null)).toBe(false)
  })

  it('should wait while the running workout is still being looked up', () => {
    expect(isFirstRunBlocked('/', undefined)).toBe(true)
  })
})
