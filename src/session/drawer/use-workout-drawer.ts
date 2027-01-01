import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react'
import { DRAG_ZONE_ATTRIBUTE, decideClaim, swipeDirection, zoneForTouch, type DragZone } from './drawer-gesture'
import {
  BAR_ARROW_FADE,
  BAR_RELEASE,
  CONTENT_FADE,
  FACE_FADE,
  FINISH_FADE,
  SHARED_MOVE,
  SURFACE_FADE,
  TAB_BAR_SLIDE,
  TOOLBAR_ARROW_FADE,
  TOOLBAR_SHARED_FADE,
  barArrowPose,
  barOpacity,
  clampProgress,
  contentOpacity,
  faceOpacity,
  finishOpacity,
  keyframeStops,
  progressForDrag,
  progressOf,
  releaseVelocity,
  scrimOpacity,
  settleFor,
  settleTarget,
  sharedMoveShare,
  sheetOffsetPx,
  shiftAt,
  shiftBetween,
  surfaceOpacity,
  tabBarHiddenShare,
  toolbarArrowPose,
  toolbarGrabberOpacity,
  toolbarLoneOpacity,
  toolbarSharedOpacity,
  type ArrowPose,
  type DragSample,
  type DrawerTarget,
  type PartPlace,
  type PartShift,
  type Span,
} from './drawer-motion'
import { HANDOFF_ATTRIBUTE, type HandoffPart } from './handoff-parts'

/** The tab bar the minimised drawer rests behind; `TabBar` carries this attribute. */
const TAB_BAR_SELECTOR = '[data-tab-bar]'
/**
 * Under the open sheet the tab bar sits one layer below the scrim and the sheet. While the sheet travels it keeps
 * its own layer and slides out under the screen edge instead (`tabBarHiddenShare`): a change of layer at the start
 * of a drag made the raised centre button jump behind the bar.
 */
const TAB_BAR_UNDER_SHEET_Z_INDEX = '45'
/** The centre button, its ring and its shadow reach this far above the tab bar; the bar slides down by its height plus this. */
const TAB_BAR_RAISED_PART_PX = 36
/** The scrim darkens evenly, but stops at both ends when the sheet is pulled past them. */
const FULL_TRAVEL: Span = [0, 1]
/** Shared parts scale about the middle of their left edge, which is what `shiftBetween` measures. */
const SHARED_PART_ORIGIN = '0 50%'
/** Without travel (reduced motion) the drawer fades out, changes place and fades back in. */
const FADE_MS = 120
/** A tap that ends a drag must not also follow the link under the finger. */
const CLICK_GUARD_MS = 400
const MAX_SAMPLES = 12
/** Tells CSS whether the drawer is resting (and where) or travelling. */
const REST_ATTRIBUTE = 'data-drawer-rest'

function prefersReducedMotion(): boolean {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
}

function translateY(px: number): string {
  return `translate3d(0, ${px.toFixed(1)}px, 0)`
}

function shiftTransform({ x, y, scale }: PartShift): string {
  return `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`
}

function arrowStyle({ opacity, turnDeg }: ArrowPose): PartStyle {
  return { opacity: opacity.toFixed(3), transform: `rotate(${turnDeg.toFixed(1)}deg)` }
}

function fadeStyle(opacity: number): PartStyle {
  return { opacity: opacity.toFixed(3) }
}

/** The only two properties the drawer ever changes while it moves. */
interface PartStyle {
  opacity?: string
  transform?: string
}

/** One element the drawer drives, and what it looks like at a given progress. */
interface Track {
  element: HTMLElement
  styleAt: (progress: number) => PartStyle
  /** The stretches of the travel where its look changes; outside them it stands still. None: it changes evenly all the way. */
  spans: readonly Span[]
}

function partsIn(container: HTMLElement): { element: HTMLElement; part: HandoffPart }[] {
  return [...container.querySelectorAll<HTMLElement>(`[${HANDOFF_ATTRIBUTE}]`)].map((element) => ({ element, part: element.getAttribute(HANDOFF_ATTRIBUTE) as HandoffPart }))
}

interface DrawerParts {
  /** The full-height panel that travels. */
  sheet: HTMLElement
  /** Dims the page under the drawer. */
  scrim: HTMLElement
  /** The minimised bar, on the top edge of the sheet. */
  face: HTMLElement
  /** The workout itself. */
  content: HTMLElement
  scroller: HTMLElement
}

interface DrawerCallbacks {
  /** A drag ended in the other state than the route shows: ask the app to follow. */
  onOpen: () => void
  onMinimise: () => void
}

interface ActiveTouch {
  zone: DragZone
  startX: number
  startY: number
  /** Finger position when the drag was claimed, so the sheet does not jump by the distance a tap may wobble. */
  anchorY: number
  startProgress: number
  isClaimed: boolean
  hasMoved: boolean
  samples: DragSample[]
}

/** Moves the drawer's parts. Lives outside React: a drag must never wait for a render. */
function createDrawerController(parts: DrawerParts, callbacks: () => DrawerCallbacks, initial: { target: DrawerTarget; isInstant: boolean }) {
  const { sheet, scrim, face, content, scroller } = parts
  let routeTarget = initial.target
  let progress = 0
  let travelPx = 0
  let tracks: Track[] = []
  let restAt: DrawerTarget | undefined
  let settlingTo: DrawerTarget | undefined
  let running: Animation[] = []
  let settleToken = 0
  let touch: ActiveTouch | undefined
  let frameId = 0
  let pendingProgress: number | undefined
  let clickGuardUntil = 0

  const tabBar = () => document.querySelector<HTMLElement>(TAB_BAR_SELECTOR)

  function measure() {
    const navHeight = tabBar()?.offsetHeight ?? 0
    travelPx = Math.max(0, sheet.offsetHeight - navHeight - face.offsetHeight)
  }

  function placeOf(element: HTMLElement, sheetBox: DOMRect): PartPlace {
    const box = element.getBoundingClientRect()
    return { left: box.left - sheetBox.left, centreY: box.top + box.height / 2 - sheetBox.top, fontSizePx: parseFloat(getComputedStyle(element).fontSize) }
  }

  /** The sheet, the scrim, the two layers and the tab bar: all the drawer needs when it is not moving. */
  function layerTracks(): Track[] {
    const layers: Track[] = [
      { element: sheet, spans: [], styleAt: (at) => ({ transform: translateY(sheetOffsetPx(at, travelPx)) }) },
      { element: scrim, spans: [FULL_TRAVEL], styleAt: (at) => fadeStyle(scrimOpacity(at)) },
      { element: content, spans: [CONTENT_FADE], styleAt: (at) => fadeStyle(contentOpacity(at)) },
      { element: face, spans: [BAR_RELEASE], styleAt: (at) => fadeStyle(barOpacity(at)) },
    ]
    const nav = tabBar()
    if (nav) {
      const slidePx = nav.offsetHeight + TAB_BAR_RAISED_PART_PX
      layers.push({ element: nav, spans: [TAB_BAR_SLIDE], styleAt: (at) => ({ transform: translateY(tabBarHiddenShare(at) * slidePx) }) })
    }
    return layers
  }

  /**
   * The pieces of the bar and the toolbar, found and measured as a motion starts (both are laid out, whichever is
   * hidden). A clock or set count that exists in both travels from one place to the other; everything else fades.
   */
  function partTracks(): Track[] {
    const sheetBox = sheet.getBoundingClientRect()
    const inToolbar = partsIn(content)
    const found: Track[] = []
    const twinned = new Set<HTMLElement>()
    for (const { element, part } of partsIn(face)) {
      const twin = part === 'clock' || part === 'sets' ? inToolbar.find((other) => other.part === part)?.element : undefined
      if (twin) {
        twinned.add(twin)
        const shift = shiftBetween(placeOf(element, sheetBox), placeOf(twin, sheetBox))
        element.style.transformOrigin = SHARED_PART_ORIGIN
        found.push({ element, spans: [SHARED_MOVE], styleAt: (at) => ({ transform: shiftTransform(shiftAt(shift, sharedMoveShare(at))) }) })
      } else if (part === 'arrow') found.push({ element, spans: [BAR_ARROW_FADE], styleAt: (at) => arrowStyle(barArrowPose(at)) })
      else if (part === 'surface') found.push({ element, spans: [SURFACE_FADE], styleAt: (at) => fadeStyle(surfaceOpacity(at)) })
      else found.push({ element, spans: [FACE_FADE], styleAt: (at) => fadeStyle(faceOpacity(at)) })
    }
    for (const { element, part } of inToolbar) {
      if (part === 'arrow') found.push({ element, spans: [TOOLBAR_ARROW_FADE], styleAt: (at) => arrowStyle(toolbarArrowPose(at)) })
      else if (part === 'grabber') found.push({ element, spans: [BAR_RELEASE], styleAt: (at) => fadeStyle(toolbarGrabberOpacity(at)) })
      else if (part === 'finish') found.push({ element, spans: [FINISH_FADE], styleAt: (at) => fadeStyle(finishOpacity(at)) })
      else if (twinned.has(element)) found.push({ element, spans: [TOOLBAR_SHARED_FADE], styleAt: (at) => fadeStyle(toolbarSharedOpacity(at)) })
      else found.push({ element, spans: [TOOLBAR_ARROW_FADE], styleAt: (at) => fadeStyle(toolbarLoneOpacity(at)) })
    }
    return found
  }

  /** Hands every part back to its stylesheet look. */
  function releaseParts() {
    for (const { element } of partsIn(face).concat(partsIn(content))) {
      element.style.opacity = ''
      element.style.transform = ''
      element.style.transformOrigin = ''
    }
  }

  function apply(nextProgress: number) {
    progress = nextProgress
    for (const { element, styleAt } of tracks) Object.assign(element.style, styleAt(nextProgress))
  }

  function cancelRunning() {
    settleToken += 1
    for (const animation of running) animation.cancel()
    running = []
  }

  /** Where the sheet is right now, also in the middle of a settle that runs off the main thread. */
  function currentProgress(): number {
    if (running.length === 0 || travelPx <= 0 || typeof DOMMatrixReadOnly === 'undefined') return progress
    const offset = new DOMMatrixReadOnly(getComputedStyle(sheet).transform).m42
    return 1 - offset / travelPx
  }

  /** Both the bar and the workout are painted while the sheet travels, so one can fade into the other. */
  function beginMotion() {
    restAt = undefined
    sheet.setAttribute(REST_ATTRIBUTE, 'moving')
    sheet.style.willChange = 'transform'
    // Measured with every part in its own place, before anything is moved.
    releaseParts()
    tracks = [...layerTracks(), ...partTracks()]
    face.style.visibility = ''
    content.style.visibility = ''
    scrim.style.visibility = ''
    const nav = tabBar()
    if (!nav) return
    // On its own layer, above the sheet, exactly as at rest: it slides away as the sheet rises and takes no taps meanwhile.
    nav.style.zIndex = ''
    nav.style.pointerEvents = 'none'
    // Still painted until it has left the screen, also when the route already says "open".
    nav.style.visibility = 'visible'
  }

  /** The drawer has arrived: only what shows is painted, and the open sheet has no transform (sharp text, plain fixed children). */
  function rest(target: DrawerTarget) {
    cancelRunning()
    settlingTo = undefined
    restAt = target
    releaseParts()
    tracks = layerTracks()
    apply(progressOf(target))
    sheet.setAttribute(REST_ATTRIBUTE, target)
    sheet.style.willChange = ''
    const nav = tabBar()
    if (nav) {
      nav.style.visibility = ''
      nav.style.pointerEvents = ''
      nav.style.transform = ''
    }
    if (target === 'open') {
      // The page stays dimmed above the sheet's top edge, as under a phone's own sheets.
      scrim.style.visibility = ''
      sheet.style.transform = ''
      face.style.visibility = 'hidden'
      content.style.visibility = ''
      content.style.opacity = ''
      if (nav) nav.style.zIndex = TAB_BAR_UNDER_SHEET_Z_INDEX
      return
    }
    scrim.style.visibility = 'hidden'
    content.style.visibility = 'hidden'
    face.style.visibility = ''
    face.style.opacity = ''
    if (nav) nav.style.zIndex = ''
  }

  function blurInsideContent() {
    const active = document.activeElement
    if (active instanceof HTMLElement && content.contains(active)) active.blur()
  }

  /** The bar that was tapped goes out of reach when the drawer opens: a keyboard or screen reader continues at the top of the workout. */
  function moveFocusIntoContent() {
    const active = document.activeElement
    if (!(active instanceof HTMLElement) || !face.contains(active)) return
    content.querySelector<HTMLElement>(`[${DRAG_ZONE_ATTRIBUTE}] button`)?.focus({ preventScroll: true })
  }

  function fadeSwap(target: DrawerTarget) {
    const token = (settleToken += 1)
    const fadeOut = sheet.animate([{ opacity: 1 }, { opacity: 0 }], { duration: FADE_MS, easing: 'ease-out', fill: 'forwards' })
    running = [fadeOut]
    void fadeOut.finished
      .then(() => {
        if (token !== settleToken) return
        rest(target)
        running = [sheet.animate([{ opacity: 0 }, { opacity: 1 }], { duration: FADE_MS, easing: 'ease-in' })]
      })
      .catch(() => undefined)
  }

  /** Sends the sheet to `target` from wherever it is, starting at the finger's speed. Runs on the compositor. */
  function settle(target: DrawerTarget, velocityY: number) {
    const from = currentProgress()
    const to = progressOf(target)
    cancelRunning()
    if (target === 'minimised') blurInsideContent()
    else moveFocusIntoContent()
    const canAnimate = typeof sheet.animate === 'function' && travelPx > 0
    if (!canAnimate) return rest(target)
    settlingTo = target
    if (prefersReducedMotion()) {
      if (restAt === target) return rest(target)
      return fadeSwap(target)
    }
    const { durationMs, easing } = settleFor(from, to, velocityY, travelPx)
    if (durationMs === 0) return rest(target)
    beginMotion()
    const timing: KeyframeAnimationOptions = { duration: durationMs, easing }
    running = tracks.map(({ element, styleAt, spans }) =>
      element.animate(
        keyframeStops(from, to, spans).map((stop) => ({ ...styleAt(stop), offset: (stop - from) / (to - from) })),
        timing,
      ),
    )
    // The end state is already in place under the animations, so nothing flickers when they finish.
    apply(to)
    const token = settleToken
    void running[0].finished
      .then(() => {
        if (token === settleToken) rest(target)
      })
      .catch(() => undefined)
  }

  function request(target: DrawerTarget) {
    if (target === routeTarget) return
    if (target === 'open') callbacks().onOpen()
    else callbacks().onMinimise()
  }

  function flushPending() {
    cancelAnimationFrame(frameId)
    frameId = 0
    if (pendingProgress === undefined) return
    apply(pendingProgress)
    pendingProgress = undefined
  }

  function handleTouchStart(event: TouchEvent) {
    const point = event.touches[0]
    if (!point || event.touches.length > 1) {
      if (touch?.isClaimed) finishDrag(event.timeStamp)
      touch = undefined
      return
    }
    const isOpen = restAt === 'open'
    const zone = zoneForTouch({ target: event.target, offsetFromSheetTop: point.clientY - sheet.getBoundingClientRect().top, scroller, isOpen })
    // The touch start is the first speed sample: a very fast flick may arrive as a single move.
    const samples = [{ y: point.clientY, time: event.timeStamp }]
    touch = { zone, startX: point.clientX, startY: point.clientY, anchorY: point.clientY, startProgress: progress, isClaimed: false, hasMoved: false, samples }
  }

  function handleTouchMove(event: TouchEvent) {
    const point = event.touches[0]
    if (!touch || !point || touch.zone === 'none') return
    touch.hasMoved = true
    if (!touch.isClaimed) {
      const decision = decideClaim(touch.zone, point.clientX - touch.startX, point.clientY - touch.startY)
      if (decision === 'wait') return
      if (decision === 'release') {
        touch.zone = 'none'
        return
      }
      touch.isClaimed = true
      touch.anchorY = point.clientY
      touch.startProgress = clampProgress(currentProgress())
      cancelRunning()
      settlingTo = undefined
      if (!prefersReducedMotion()) {
        measure()
        beginMotion()
        apply(touch.startProgress)
      }
    }
    if (event.cancelable) event.preventDefault()
    touch.samples.push({ y: point.clientY, time: event.timeStamp })
    if (touch.samples.length > MAX_SAMPLES) touch.samples.shift()
    if (prefersReducedMotion()) return
    pendingProgress = progressForDrag(touch.startProgress, point.clientY - touch.anchorY, travelPx)
    frameId ||= requestAnimationFrame(flushPending)
  }

  function finishDrag(time: number) {
    const ended = touch
    touch = undefined
    if (!ended?.isClaimed) return
    flushPending()
    clickGuardUntil = time + CLICK_GUARD_MS
    const last = ended.samples[ended.samples.length - 1]
    // A finger that stopped before lifting has no speed: the last move may be old.
    if (last) ended.samples.push({ y: last.y, time })
    let target: DrawerTarget
    let velocityY = 0
    if (prefersReducedMotion()) {
      const direction = last ? swipeDirection(0, last.y - ended.startY) : undefined
      target = direction === 'down' ? 'minimised' : direction === 'up' ? 'open' : routeTarget
    } else {
      velocityY = releaseVelocity(ended.samples)
      target = settleTarget(clampProgress(progress), velocityY)
    }
    settle(target, velocityY)
    request(target)
  }

  function handleTouchEnd(event: TouchEvent) {
    const ended = touch
    if (!ended) return
    if (ended.isClaimed) return finishDrag(event.timeStamp)
    touch = undefined
    // A swipe that came without a single move event still counts on the handle and the bar.
    const point = event.changedTouches[0]
    if (ended.hasMoved || !point || ended.zone === 'none' || ended.zone === 'content') return
    const direction = swipeDirection(point.clientX - ended.startX, point.clientY - ended.startY)
    if (direction === 'down' && ended.zone === 'header') request('minimised')
    if (direction === 'up' && ended.zone === 'bar') request('open')
  }

  function handleClickCapture(event: MouseEvent) {
    if (event.timeStamp > clickGuardUntil) return
    clickGuardUntil = 0
    event.preventDefault()
    event.stopPropagation()
  }

  function handleResize() {
    measure()
    if (restAt) rest(restAt)
  }

  sheet.addEventListener('touchstart', handleTouchStart, { passive: true })
  sheet.addEventListener('touchmove', handleTouchMove, { passive: false })
  sheet.addEventListener('touchend', handleTouchEnd)
  sheet.addEventListener('touchcancel', handleTouchEnd)
  sheet.addEventListener('click', handleClickCapture, true)
  window.addEventListener('resize', handleResize)
  const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(handleResize)
  observer?.observe(sheet)
  observer?.observe(face)

  measure()
  if (initial.target === 'minimised' || initial.isInstant) rest(initial.target)
  else {
    // A workout that was just started rises from where its bar will live.
    rest('minimised')
    settle('open', 0)
  }

  return {
    /** The route changed: follow it, unless a drag already sent the sheet there. */
    setRouteTarget(target: DrawerTarget) {
      routeTarget = target
      if (settlingTo === target || (settlingTo === undefined && restAt === target)) return
      if (touch?.isClaimed) return
      settle(target, 0)
    },
    destroy() {
      cancelRunning()
      cancelAnimationFrame(frameId)
      observer?.disconnect()
      window.removeEventListener('resize', handleResize)
      sheet.removeEventListener('touchstart', handleTouchStart)
      sheet.removeEventListener('touchmove', handleTouchMove)
      sheet.removeEventListener('touchend', handleTouchEnd)
      sheet.removeEventListener('touchcancel', handleTouchEnd)
      sheet.removeEventListener('click', handleClickCapture, true)
      const nav = tabBar()
      if (!nav) return
      nav.style.zIndex = ''
      nav.style.visibility = ''
      nav.style.transform = ''
      nav.style.pointerEvents = ''
    },
  }
}

interface WorkoutDrawerOptions extends DrawerCallbacks {
  isOpen: boolean
  /** True when the drawer should simply be where the route says on its first paint (an app launch or a reload). */
  isInstantOnMount: boolean
}

interface WorkoutDrawerRefs {
  sheetRef: RefObject<HTMLDivElement>
  scrimRef: RefObject<HTMLDivElement>
  faceRef: RefObject<HTMLDivElement>
  contentRef: RefObject<HTMLDivElement>
  scrollerRef: RefObject<HTMLDivElement>
}

/**
 * Drives the workout drawer: follows the route (open on the workout address, minimised elsewhere), follows the
 * finger during a drag, and settles with the finger's speed. Attach the returned refs to the drawer's parts.
 */
export function useWorkoutDrawer({ isOpen, isInstantOnMount, onOpen, onMinimise }: WorkoutDrawerOptions): WorkoutDrawerRefs {
  const sheetRef = useRef<HTMLDivElement>(null)
  const scrimRef = useRef<HTMLDivElement>(null)
  const faceRef = useRef<HTMLDivElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const scrollerRef = useRef<HTMLDivElement>(null)
  const controllerRef = useRef<ReturnType<typeof createDrawerController>>(undefined)
  const callbacksRef = useRef<DrawerCallbacks>({ onOpen, onMinimise })
  const initialRef = useRef({ target: isOpen ? ('open' as const) : ('minimised' as const), isInstant: isInstantOnMount })
  useEffect(() => {
    callbacksRef.current = { onOpen, onMinimise }
  })

  useLayoutEffect(() => {
    const [sheet, scrim, face, content, scroller] = [sheetRef.current, scrimRef.current, faceRef.current, contentRef.current, scrollerRef.current]
    if (!sheet || !scrim || !face || !content || !scroller) return
    const controller = createDrawerController({ sheet, scrim, face, content, scroller }, () => callbacksRef.current, initialRef.current)
    controllerRef.current = controller
    return () => {
      controller.destroy()
      controllerRef.current = undefined
    }
  }, [])

  useLayoutEffect(() => {
    controllerRef.current?.setRouteTarget(isOpen ? 'open' : 'minimised')
  }, [isOpen])

  return { sheetRef, scrimRef, faceRef, contentRef, scrollerRef }
}
