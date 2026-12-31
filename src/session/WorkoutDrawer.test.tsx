import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useNavigate } from 'react-router'
import App from '@/App'
import { db } from '@/db/db'
import type { Exercise } from '@/db/types'
import { touchDrag } from '@/test/touch-gestures'
import { addExerciseToSession, startSession } from './session-repo'

const bench: Exercise = {
  id: 'bench', name: 'Bench Press', group: 'chest', equipment: 'barbell', primaryMuscles: [], secondaryMuscles: [], instructions: [],
  setType: 'weight_reps', isCustom: false, archived: false,
}

beforeEach(async () => {
  await Promise.all([db.exercises.clear(), db.sessions.clear(), db.sessionExercises.clear(), db.sets.clear(), db.settings.clear()])
  await db.exercises.add(bench)
  sessionStorage.clear()
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

/** Stands in for the phone's back button. */
function TestBackButton() {
  const navigate = useNavigate()
  return <button type="button" onClick={() => void navigate(-1)}>Test back</button>
}

function renderAt(...paths: string[]) {
  return render(
    <MemoryRouter initialEntries={paths} initialIndex={paths.length - 1}>
      <App />
      <TestBackButton />
    </MemoryRouter>,
  )
}

async function startBenchWorkout() {
  const session = await startSession(db, {})
  await addExerciseToSession(db, session.id, bench.id, { sets: 2, warmupSets: 0 })
}

function drawer(): HTMLElement {
  return document.querySelector('[data-workout-drawer]') as HTMLElement
}

function stubMedia(matching: string[]) {
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: matching.some((part) => query.includes(part)), addEventListener: () => undefined, removeEventListener: () => undefined }))
}

test('should keep the workout mounted when it is minimised and opened again: a field keeps its value', async () => {
  const user = userEvent.setup()
  await startBenchWorkout()
  renderAt('/progress', '/workout')
  const field = await screen.findByRole('textbox', { name: 'Set 1 kg' })
  await user.type(field, '62.5')
  expect(field).toHaveFocus()

  await user.click(screen.getByRole('button', { name: 'Minimize workout' }))
  const bar = await screen.findByRole('link', { name: /Open workout/ })
  // Minimised: the workout is still in the page, only out of reach, and the keyboard is let go.
  expect(field).toBeInTheDocument()
  expect(field).toHaveValue('62.5')
  expect(field).not.toHaveFocus()
  expect(screen.queryByRole('textbox', { name: 'Set 1 kg' })).not.toBeInTheDocument()
  expect(drawer()).toHaveAttribute('data-workout-drawer', 'minimised')

  await user.click(bar)
  expect(await screen.findByRole('textbox', { name: 'Set 1 kg' })).toBe(field)
  expect(field).toHaveValue('62.5')
  expect(drawer()).toHaveAttribute('data-workout-drawer', 'open')
})

test('should show the page you were on under the open drawer, out of reach until the drawer is down', async () => {
  const user = userEvent.setup()
  await startBenchWorkout()
  renderAt('/exercises')
  await user.click(await screen.findByRole('link', { name: /Open workout/ }))
  await screen.findByRole('button', { name: 'Minimize workout' })
  const page = document.querySelector('[data-app-page]') as HTMLElement
  expect(await within(page).findByRole('heading', { name: 'Exercises', hidden: true })).toBeInTheDocument()
  expect(page).toHaveAttribute('inert')
  expect(screen.queryByRole('navigation', { name: 'Main' })).not.toBeInTheDocument()
  expect(document.documentElement).toHaveAttribute('data-workout-full-screen')

  await user.click(screen.getByRole('button', { name: 'Minimize workout' }))
  expect(await screen.findByRole('heading', { name: 'Exercises' })).toBeInTheDocument()
  expect(page).not.toHaveAttribute('inert')
  expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument()
  expect(document.documentElement).not.toHaveAttribute('data-workout-full-screen')
})

test('should minimise on Back instead of leaving, and open again on the centre tab', async () => {
  const user = userEvent.setup()
  await startBenchWorkout()
  renderAt('/exercises', '/workout')
  await screen.findByRole('button', { name: 'Minimize workout' })

  await user.click(screen.getByRole('button', { name: 'Test back' }))
  expect(await screen.findByRole('link', { name: /Open workout/ })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Exercises' })).toHaveAttribute('aria-current', 'page')
  expect(screen.queryByRole('button', { name: 'Finish' })).not.toBeInTheDocument()

  await user.click(screen.getByRole('link', { name: 'Resume workout' }))
  expect(await screen.findByRole('button', { name: 'Finish' })).toBeInTheDocument()
  expect(screen.queryByRole('link', { name: /Open workout/ })).not.toBeInTheDocument()
})

test('should say what the bar and the handle do', async () => {
  await startBenchWorkout()
  renderAt('/exercises')
  const bar = await screen.findByRole('link', { name: 'Open workout: Workout, 0 of 2 sets' })
  expect(within(bar).getByTestId('workout-bar-handle')).toHaveAttribute('aria-hidden', 'true')
  await userEvent.setup().click(bar)
  expect(await screen.findByRole('button', { name: 'Minimize workout' })).toBeInTheDocument()
  expect(screen.getByTestId('workout-drawer-handle')).toHaveAttribute('aria-hidden', 'true')
})

test('should open when the bar is dragged up and minimise when the toolbar is dragged down', async () => {
  await startBenchWorkout()
  renderAt('/exercises')
  const bar = await screen.findByRole('link', { name: /Open workout/ })
  touchDrag(bar, { x: 180, y: 700 }, { x: 184, y: 400 })
  const minimize = await screen.findByRole('button', { name: 'Minimize workout' })

  touchDrag(minimize, { x: 30, y: 30 }, { x: 34, y: 400 })
  expect(await screen.findByRole('link', { name: /Open workout/ })).toBeInTheDocument()
})

test('should leave the drawer open for a sideways swipe on a set and for a drag on a field', async () => {
  await startBenchWorkout()
  renderAt('/exercises', '/workout')
  const field = await screen.findByRole('textbox', { name: 'Set 1 kg' })
  touchDrag(field, { x: 180, y: 200 }, { x: 180, y: 600 })
  touchDrag(screen.getByRole('heading', { name: 'Workout' }), { x: 300, y: 120 }, { x: 40, y: 150 })
  await act(() => new Promise((resolve) => setTimeout(resolve, 50)))
  expect(drawer()).toHaveAttribute('data-workout-drawer', 'open')
  expect(screen.getByRole('button', { name: 'Finish' })).toBeInTheDocument()
})

test('should minimise for a clear pull down on the top of the workout', async () => {
  await startBenchWorkout()
  renderAt('/exercises', '/workout')
  await screen.findByRole('textbox', { name: 'Set 1 kg' })
  touchDrag(screen.getByRole('heading', { name: 'Workout' }), { x: 180, y: 120 }, { x: 186, y: 500 })
  expect(await screen.findByRole('link', { name: /Open workout/ })).toBeInTheDocument()
})

describe('motion', () => {
  let animate: ReturnType<typeof vi.fn>

  beforeEach(() => {
    // jsdom has no layout and no Web Animations: give the sheet a height to travel and record what it would animate.
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (this: HTMLElement) {
      return this.hasAttribute('data-workout-drawer') ? 800 : 60
    })
    animate = vi.fn(() => ({ finished: Promise.resolve(), cancel: () => undefined }))
    Object.defineProperty(HTMLElement.prototype, 'animate', { configurable: true, value: animate })
  })

  afterEach(() => {
    delete (HTMLElement.prototype as { animate?: unknown }).animate
  })

  function animatedProperties(): string[] {
    return [...new Set(animate.mock.calls.flatMap(([keyframes]) => (keyframes as Keyframe[]).flatMap((frame) => Object.keys(frame))))].filter((key) => key !== 'offset')
  }

  test('should slide the sheet over the tab bar and fade the rest, touching only transform and opacity', async () => {
    await startBenchWorkout()
    renderAt('/exercises')
    await userEvent.setup().click(await screen.findByRole('link', { name: /Open workout/ }))
    await screen.findByRole('button', { name: 'Minimize workout' })
    expect(animatedProperties().sort()).toEqual(['opacity', 'transform'])
    const sheetFrames = animate.mock.calls.find(([, , ], index) => animate.mock.contexts[index] === drawer())?.[0] as Keyframe[]
    expect(sheetFrames[0].transform).toBe('translate3d(0, 680.0px, 0)')
    expect(sheetFrames[sheetFrames.length - 1].transform).toBe('translate3d(0, 0.0px, 0)')
    await waitFor(() => expect(drawer()).toHaveAttribute('data-drawer-rest', 'open'))
    // At rest the open sheet has no transform, so text is sharp and nothing fixed inside it is displaced.
    expect(drawer().style.transform).toBe('')
    // The tab bar never moves and keeps its layer while the sheet travels: it only fades, after the sheet's surface is solid.
    const nav = document.querySelector('[data-tab-bar]') as HTMLElement
    const navFrames = animate.mock.calls.find(([, , ], index) => animate.mock.contexts[index] === nav)?.[0] as Keyframe[]
    expect(navFrames.map((frame) => Object.keys(frame).filter((key) => key !== 'offset')).flat()).toEqual(navFrames.map(() => 'opacity'))
    expect(navFrames[0].opacity).toBe(1)
    expect(navFrames[1].opacity).toBe(1)
    expect(navFrames[navFrames.length - 1].opacity).toBe(0)
    expect(nav.style.transform).toBe('')
    // Under the open sheet it rests one layer below, with nothing left over from the travel.
    expect(Number(nav.style.zIndex)).toBeLessThan(46)
    expect(nav.style.opacity).toBe('')
    expect(nav.style.pointerEvents).toBe('')
    // The page stays dimmed above the sheet's top edge.
    expect(screen.getByTestId('workout-drawer-scrim').style.visibility).toBe('')
    expect(Number(screen.getByTestId('workout-drawer-scrim').style.opacity)).toBeCloseTo(0.55)
  })

  test('should cross-fade without travel when reduced motion is asked for', async () => {
    stubMedia(['prefers-reduced-motion'])
    await startBenchWorkout()
    renderAt('/exercises')
    await userEvent.setup().click(await screen.findByRole('link', { name: /Open workout/ }))
    await screen.findByRole('button', { name: 'Minimize workout' })
    await waitFor(() => expect(drawer()).toHaveAttribute('data-drawer-rest', 'open'))
    expect(animate).toHaveBeenCalled()
    expect(animatedProperties()).toEqual(['opacity'])
  })
})

test('should rest the sheet below the status bar and keep the status bar inset out of the sheet', async () => {
  await startBenchWorkout()
  renderAt('/exercises', '/workout')
  const toolbar = (await screen.findByRole('button', { name: 'Minimize workout' })).closest('[data-drawer-drag-zone]') as HTMLElement
  // The sheet itself starts under the status bar...
  expect(drawer()).toHaveClass('top-[var(--gs-drawer-top)]', 'h-[calc(100dvh-var(--gs-drawer-top))]')
  // ...so nothing inside it adds the inset again: the toolbar is the sheet's top edge, with the grabber on it.
  expect(toolbar.className).not.toContain('gs-safe-top')
  expect(toolbar).toHaveClass('sticky', 'top-0', 'pt-3')
  expect(within(toolbar).getByTestId('workout-drawer-handle')).toHaveClass('top-1.5')
  const scroller = document.querySelector('[data-workout-scroller]') as HTMLElement
  expect(scroller.className).not.toContain('gs-safe-top')
  // Whatever else inside measures from the inset (the water reminder) measures from the sheet's top edge.
  expect(scroller.parentElement).toHaveClass('[--gs-safe-top:0px]', 'rounded-t-2xl')
  expect(toolbar.closest('.\\[--gs-safe-top\\:0px\\]')).toBe(scroller.parentElement)
})

test('should open the exercise picker over the drawer, outside it', async () => {
  const user = userEvent.setup()
  await startBenchWorkout()
  renderAt('/exercises', '/workout')
  await user.click(await screen.findByRole('button', { name: 'Add exercise' }))
  const picker = await screen.findByRole('dialog', { name: 'Add exercise' })
  expect(drawer().contains(picker)).toBe(false)
  expect(picker.parentElement?.parentElement).toBe(document.body)
})

test('should keep the workout as a plain page on a wide screen', async () => {
  stubMedia(['min-width: 1024px'])
  await startBenchWorkout()
  renderAt('/exercises', '/workout')
  expect(await screen.findByRole('button', { name: 'Finish' })).toBeInTheDocument()
  expect(drawer()).toBeNull()
  expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument()
  // The page still keeps room for the status bar itself.
  expect((screen.getByRole('button', { name: 'Minimize workout' }).closest('.sticky') as HTMLElement).className).toContain('pt-[calc(var(--gs-safe-top)+0.5rem)]')
  fireEvent.click(screen.getByRole('button', { name: 'Minimize workout' }))
  expect(await screen.findByRole('link', { name: /Open workout/ })).toBeInTheDocument()
  expect(drawer()).toBeNull()
})

test('should come back over the same page after a reload with the workout open', async () => {
  sessionStorage.setItem('gs-workout-underlay', JSON.stringify({ pathname: '/exercises', search: '' }))
  await startBenchWorkout()
  renderAt('/workout')
  await screen.findByRole('button', { name: 'Minimize workout' })
  const page = document.querySelector('[data-app-page]') as HTMLElement
  expect(await within(page).findByRole('heading', { name: 'Exercises', hidden: true })).toBeInTheDocument()
})
