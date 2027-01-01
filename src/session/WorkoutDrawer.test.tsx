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

test('should carry the rest countdown on the sheet, so it goes down and comes back up with it', async () => {
  const user = userEvent.setup()
  await startBenchWorkout()
  renderAt('/progress', '/workout')
  await user.click(await screen.findByRole('button', { name: 'Mark set 1 done' }))
  const banner = await screen.findByRole('region', { name: 'Rest timer' })
  expect(drawer().contains(banner)).toBe(true)
  expect(screen.getAllByRole('region', { name: 'Rest timer' })).toHaveLength(1)
  expect(document.documentElement.style.getPropertyValue('--gs-rest-banner-height')).not.toBe('')
  await user.click(screen.getByRole('button', { name: 'Minimize workout' }))
  expect(await screen.findByRole('link', { name: /Open workout.*resting/ })).toBeInTheDocument()
  // Still the same element on the sheet, now below the screen: out of reach, and the page keeps no room for it.
  expect(drawer().contains(banner)).toBe(true)
  expect(banner.isConnected).toBe(true)
  expect(banner.closest('[inert]')).not.toBeNull()
  expect(screen.queryByRole('region', { name: 'Rest timer' })).not.toBeInTheDocument()
  expect(document.documentElement.style.getPropertyValue('--gs-rest-banner-height')).toBe('')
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

  /** The keyframes the drawer gave one element. */
  function framesFor(element: Element | null): Keyframe[] {
    return animate.mock.calls.find((_call, index) => animate.mock.contexts[index] === element)?.[0] as Keyframe[]
  }

  function frameAt(frames: Keyframe[], progress: number): Keyframe {
    return frames.find((frame) => Math.abs(Number(frame.offset) - progress) < 1e-9) as Keyframe
  }

  /** Where a box ends up under the drawer's `translate3d(x, y, 0) scale(s)` about the middle of its left edge. */
  function moved(box: Box, fontSizePx: number, transform: unknown) {
    const [x, y, , scale] = [...String(transform).matchAll(/-?\d+(?:\.\d+)?/g)].slice(1).map(Number)
    return { left: box.left + x, centreY: box.top + box.height / 2 + y, fontSizePx: fontSizePx * scale }
  }

  interface Box {
    left: number
    top: number
    width: number
    height: number
  }

  // Real places at 390 px wide, measured from the sheet's top left corner.
  const PLACES: Record<string, { box: Box; fontSizePx: number }> = {
    'bar clock': { box: { left: 294.2, top: 21, width: 38.8, height: 28 }, fontSizePx: 18 },
    'toolbar clock': { box: { left: 169.1, top: 23, width: 51.8, height: 24 }, fontSizePx: 24 },
    'bar sets': { box: { left: 41, top: 39, width: 60.3, height: 16 }, fontSizePx: 12 },
    'toolbar sets': { box: { left: 164.8, top: 47, width: 60.3, height: 15 }, fontSizePx: 12 },
  }

  function placeKey(element: Element): string | undefined {
    const part = element.getAttribute('data-handoff')
    if (part !== 'clock' && part !== 'sets') return undefined
    return `${element.closest('[data-drawer-bar]') ? 'bar' : 'toolbar'} ${part}`
  }

  /** jsdom lays nothing out: put the shared parts where a phone puts them. */
  function stubPlaces() {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      const key = placeKey(this)
      const { left, top, width, height } = key ? PLACES[key].box : { left: 0, top: 0, width: 0, height: 0 }
      return { left, top, width, height, right: left + width, bottom: top + height, x: left, y: top, toJSON: () => ({}) }
    })
    const realComputedStyle = window.getComputedStyle.bind(window)
    vi.spyOn(window, 'getComputedStyle').mockImplementation((element, pseudo) => {
      const style = realComputedStyle(element, pseudo)
      const key = placeKey(element)
      return key ? Object.assign(Object.create(style) as CSSStyleDeclaration, { fontSize: `${PLACES[key].fontSizePx}px` }) : style
    })
  }

  function part(container: string, name: string): HTMLElement {
    return document.querySelector(`${container} [data-handoff="${name}"]`) as HTMLElement
  }

  test('should carry the clock and the set count from their place in the bar onto their twins in the toolbar', async () => {
    stubPlaces()
    await startBenchWorkout()
    renderAt('/exercises')
    await userEvent.setup().click(await screen.findByRole('link', { name: /Open workout/ }))
    await screen.findByRole('button', { name: 'Minimize workout' })
    for (const name of ['clock', 'sets']) {
      const frames = framesFor(part('[data-drawer-bar]', name))
      const inBar = PLACES[`bar ${name}`]
      const inToolbar = PLACES[`toolbar ${name}`]
      // Minimised: exactly where the bar has it.
      const atBar = moved(inBar.box, inBar.fontSizePx, frameAt(frames, 0).transform)
      expect(atBar.left).toBeCloseTo(inBar.box.left)
      expect(atBar.centreY).toBeCloseTo(inBar.box.top + inBar.box.height / 2)
      expect(atBar.fontSizePx).toBeCloseTo(inBar.fontSizePx)
      // At the end of the hand-off, and from there on: exactly on the toolbar's.
      for (const progress of [0.28, 1]) {
        const atToolbar = moved(inBar.box, inBar.fontSizePx, frameAt(frames, progress).transform)
        expect(atToolbar.left).toBeCloseTo(inToolbar.box.left)
        expect(atToolbar.centreY).toBeCloseTo(inToolbar.box.top + inToolbar.box.height / 2)
        expect(atToolbar.fontSizePx).toBeCloseTo(inToolbar.fontSizePx, 1)
      }
      // The toolbar's own stays hidden until the bar's lies on top of it.
      const twinFrames = framesFor(part('[data-drawer-drag-zone]', name))
      expect(frameAt(twinFrames, 0.28).opacity).toBe('0.000')
      expect(frameAt(twinFrames, 0.32).opacity).toBe('1.000')
    }
    // The bar lets go only after that, and Finish comes last.
    const barFrames = framesFor(document.querySelector('[data-drawer-bar]'))
    expect(frameAt(barFrames, 0.32).opacity).toBe('1.000')
    expect(frameAt(barFrames, 0.38).opacity).toBe('0.000')
    expect(frameAt(framesFor(part('[data-drawer-drag-zone]', 'finish')), 0.38).opacity).toBe('0.000')
    // At rest every part is back in its stylesheet look.
    await waitFor(() => expect(drawer()).toHaveAttribute('data-drawer-rest', 'open'))
    const styled = [...document.querySelectorAll<HTMLElement>('[data-handoff]')].filter((element) => element.style.opacity !== '' || element.style.transform !== '')
    expect(styled).toEqual([])
  })

  test('should slide the sheet over the tab bar and fade the rest, touching only transform and opacity', async () => {
    await startBenchWorkout()
    renderAt('/exercises')
    await userEvent.setup().click(await screen.findByRole('link', { name: /Open workout/ }))
    await screen.findByRole('button', { name: 'Minimize workout' })
    expect(animatedProperties().sort()).toEqual(['opacity', 'transform'])
    const sheetFrames = framesFor(drawer())
    expect(sheetFrames[0].transform).toBe('translate3d(0, 680.0px, 0)')
    expect(sheetFrames[sheetFrames.length - 1].transform).toBe('translate3d(0, 0.0px, 0)')
    await waitFor(() => expect(drawer()).toHaveAttribute('data-drawer-rest', 'open'))
    // At rest the open sheet has no transform, so text is sharp and nothing fixed inside it is displaced.
    expect(drawer().style.transform).toBe('')
    // The tab bar keeps its layer while the sheet travels and slides out under the screen edge: in place when minimised, gone when open.
    const nav = document.querySelector('[data-tab-bar]') as HTMLElement
    const navFrames = framesFor(nav)
    expect(navFrames.map((frame) => Object.keys(frame).filter((key) => key !== 'offset')).flat()).toEqual(navFrames.map(() => 'transform'))
    expect(navFrames[0].transform).toBe('translate3d(0, 0.0px, 0)')
    expect(navFrames[1].transform).toBe('translate3d(0, 0.0px, 0)')
    expect(Number(/, ([\d.]+)px/.exec(String(navFrames[navFrames.length - 1].transform))?.[1])).toBeGreaterThan(60)
    expect(nav.style.transform).toBe('')
    // Under the open sheet it rests one layer below, with nothing left over from the travel.
    expect(Number(nav.style.zIndex)).toBeLessThan(46)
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
    // Only the sheet as a whole fades: no part of the bar or the toolbar moves or fades on its own.
    expect(animate.mock.contexts.every((element) => element === drawer())).toBe(true)
    expect(document.querySelector('[data-handoff][style]')).toBeNull()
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
