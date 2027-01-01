import {
  ARROW_TURN_DEG,
  BAR_RELEASE,
  CONTENT_FADE,
  FACE_FADE,
  FINISH_FADE,
  FLICK_PX_PER_MS,
  SCRIM_MAX_OPACITY,
  SHARED_MOVE,
  TAB_BAR_SLIDE,
  TOOLBAR_SHARED_FADE,
  barArrowPose,
  barOpacity,
  contentOpacity,
  faceOpacity,
  finishOpacity,
  keyframeStops,
  progressForDrag,
  releaseVelocity,
  rubberBand,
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
} from './drawer-motion'

const TRAVEL = 700

describe('settleTarget', () => {
  test('should snap to the nearer state when the finger leaves slowly', () => {
    expect(settleTarget(0.51, 0)).toBe('open')
    expect(settleTarget(0.49, 0)).toBe('minimised')
    expect(settleTarget(0.8, FLICK_PX_PER_MS - 0.05)).toBe('open')
    expect(settleTarget(0.2, -(FLICK_PX_PER_MS - 0.05))).toBe('minimised')
  })

  test('should follow a flick whatever the position', () => {
    expect(settleTarget(0.95, FLICK_PX_PER_MS)).toBe('minimised')
    expect(settleTarget(0.05, -FLICK_PX_PER_MS)).toBe('open')
  })
})

describe('progressForDrag', () => {
  test('should follow the finger one to one between the ends', () => {
    expect(progressForDrag(1, 350, TRAVEL)).toBeCloseTo(0.5)
    expect(progressForDrag(0, -175, TRAVEL)).toBeCloseTo(0.25)
  })

  test('should resist past both ends and never run away', () => {
    const pastOpen = progressForDrag(1, -200, TRAVEL)
    expect(pastOpen).toBeGreaterThan(1)
    expect((pastOpen - 1) * TRAVEL).toBeLessThan(60)
    const pastMinimised = progressForDrag(0, 2000, TRAVEL)
    expect(pastMinimised).toBeLessThan(0)
    expect(-pastMinimised * TRAVEL).toBeLessThan(56)
  })

  test('should stay put when there is nowhere to travel', () => {
    expect(progressForDrag(1, 300, 0)).toBe(1)
  })
})

test('rubberBand should give less and less for more pull', () => {
  expect(rubberBand(0)).toBe(0)
  expect(rubberBand(-10)).toBe(0)
  const first = rubberBand(50)
  const second = rubberBand(100) - first
  expect(first).toBeGreaterThan(second)
  expect(rubberBand(100_000)).toBeLessThan(56)
})

describe('releaseVelocity', () => {
  test('should read the speed from the last stretch only', () => {
    const samples = [
      { y: 0, time: 0 },
      { y: 300, time: 400 },
      { y: 320, time: 450 },
      { y: 340, time: 500 },
    ]
    expect(releaseVelocity(samples)).toBeCloseTo(0.4)
  })

  test('should be zero for a finger that stopped before lifting', () => {
    expect(releaseVelocity([{ y: 0, time: 0 }, { y: 300, time: 100 }, { y: 300, time: 400 }, { y: 300, time: 450 }])).toBe(0)
  })

  test('should be negative for an upward flick and cope with moves in the same instant', () => {
    expect(releaseVelocity([{ y: 500, time: 10 }, { y: 380, time: 10 }])).toBeLessThan(-FLICK_PX_PER_MS)
    expect(releaseVelocity([])).toBe(0)
  })
})

describe('settleFor', () => {
  test('should take no time when the sheet is already there', () => {
    expect(settleFor(1, 1, 0, TRAVEL).durationMs).toBe(0)
  })

  test('should be calm for a tap and quicker for a short remaining way', () => {
    const full = settleFor(0, 1, 0, TRAVEL)
    const short = settleFor(0.8, 1, 0, TRAVEL)
    expect(full.durationMs).toBeGreaterThan(short.durationMs)
    expect(full.durationMs).toBeLessThanOrEqual(450)
    expect(full.easing).toMatch(/^cubic-bezier/)
  })

  test('should be faster after a flick, within its limits, and start at the finger speed', () => {
    const tap = settleFor(1, 0, 0, TRAVEL)
    const flick = settleFor(1, 0, 3, TRAVEL)
    expect(flick.durationMs).toBeLessThan(tap.durationMs)
    expect(flick.durationMs).toBeGreaterThanOrEqual(200)
    // The curve starts with slope y1 / x1 = speed * duration / distance.
    const [x1, y1] = flick.easing.replace('cubic-bezier(', '').split(',').map(Number)
    expect(y1 / x1).toBeCloseTo((3 * flick.durationMs) / TRAVEL, 1)
  })

  test('should ignore a speed that points away from the target', () => {
    expect(settleFor(0.6, 1, 2, TRAVEL)).toEqual(settleFor(0.6, 1, 0, TRAVEL))
  })
})

test('should move the sheet by the travel and dim the page with progress', () => {
  expect(sheetOffsetPx(0, TRAVEL)).toBe(TRAVEL)
  expect(sheetOffsetPx(1, TRAVEL)).toBe(0)
  expect(scrimOpacity(0)).toBe(0)
  expect(scrimOpacity(0.5)).toBeCloseTo(SCRIM_MAX_OPACITY / 2)
  expect(scrimOpacity(1.2)).toBe(SCRIM_MAX_OPACITY)
})

test('should be the plain bar when minimised and the plain workout when open', () => {
  for (const opacity of [faceOpacity, surfaceOpacity, barOpacity]) {
    expect(opacity(0)).toBe(1)
    expect(opacity(1)).toBe(0)
  }
  for (const opacity of [contentOpacity, toolbarSharedOpacity, toolbarLoneOpacity, toolbarGrabberOpacity, finishOpacity]) {
    expect(opacity(0)).toBe(0)
    expect(opacity(1)).toBe(1)
  }
  expect(barArrowPose(0)).toEqual({ opacity: 1, turnDeg: 0 })
  expect(toolbarArrowPose(1)).toEqual({ opacity: 1, turnDeg: 0 })
  expect(sharedMoveShare(0)).toBe(0)
  expect(sharedMoveShare(1)).toBe(1)
})

test('should not show the workout under the bar before the bar has lost its name', () => {
  // The workout starts with the same name the bar shows.
  expect(CONTENT_FADE[0]).toBeGreaterThanOrEqual(FACE_FADE[1])
  expect(contentOpacity(FACE_FADE[1])).toBe(0)
})

test('should hand the clock and set count over where they lie on top of each other', () => {
  // Hidden in the toolbar while the bar's are on their way.
  expect(toolbarSharedOpacity(SHARED_MOVE[1] - 0.01)).toBe(0)
  expect(sharedMoveShare(SHARED_MOVE[1])).toBe(1)
  // Then the toolbar's appear under the bar's, which are still solid, and only then the bar lets go.
  expect(barOpacity(TOOLBAR_SHARED_FADE[1])).toBe(1)
  expect(toolbarSharedOpacity(TOOLBAR_SHARED_FADE[1])).toBe(1)
  expect(barOpacity(BAR_RELEASE[1])).toBe(0)
})

test('should keep one grabber: the toolbar one comes as the bar one goes', () => {
  for (const progress of [0, 0.2, 0.33, 0.35, 0.37, 0.5, 1]) expect(barOpacity(progress) + toolbarGrabberOpacity(progress)).toBeCloseTo(1)
})

test('should turn the two arrows as one: they meet pointing sideways, never both showing', () => {
  expect(barArrowPose(0.14).opacity).toBe(0)
  expect(barArrowPose(0.14).turnDeg).toBe(ARROW_TURN_DEG)
  expect(toolbarArrowPose(0.14).opacity).toBe(0)
  expect(toolbarArrowPose(0.14).turnDeg).toBe(-ARROW_TURN_DEG)
  for (const progress of [0.05, 0.1, 0.2, 0.25]) expect(Math.min(barArrowPose(progress).opacity, toolbarArrowPose(progress).opacity)).toBe(0)
})

test('should bring Finish last when opening, so it goes first when minimising', () => {
  expect(FINISH_FADE[0]).toBeGreaterThanOrEqual(BAR_RELEASE[1])
  expect(finishOpacity(FINISH_FADE[0])).toBe(0)
  expect(finishOpacity(FINISH_FADE[1])).toBe(1)
})

test('should have the tab bar in place before the bar lands on it, and out of the way of the open sheet', () => {
  expect(tabBarHiddenShare(0)).toBe(0)
  // Pulled a little below its resting place (the rubber band): still untouched.
  expect(tabBarHiddenShare(-0.05)).toBe(0)
  expect(tabBarHiddenShare(TAB_BAR_SLIDE[0])).toBe(0)
  expect(TAB_BAR_SLIDE[0]).toBeGreaterThan(0)
  expect(tabBarHiddenShare(TAB_BAR_SLIDE[1])).toBe(1)
  expect(tabBarHiddenShare(1)).toBe(1)
})

describe('shiftBetween', () => {
  const inBar = { left: 294, centreY: 35, fontSizePx: 18 }
  const inToolbar = { left: 169, centreY: 34, fontSizePx: 24 }

  test('should map the part in the bar onto its twin in the toolbar', () => {
    const shift = shiftBetween(inBar, inToolbar)
    // Scaled about the middle of the left edge, so the left edge and the middle line are simply moved.
    expect(inBar.left + shift.x).toBe(inToolbar.left)
    expect(inBar.centreY + shift.y).toBe(inToolbar.centreY)
    expect(inBar.fontSizePx * shift.scale).toBeCloseTo(inToolbar.fontSizePx)
  })

  test('should leave the part alone at the start and be all there at the end', () => {
    const shift = shiftBetween(inBar, inToolbar)
    const atStart = shiftAt(shift, 0)
    expect([atStart.x, atStart.y, atStart.scale].map(Math.abs)).toEqual([0, 0, 1])
    expect(shiftAt(shift, 1)).toEqual(shift)
    expect(shiftAt(shift, 0.5).x).toBeCloseTo(shift.x / 2)
  })

  test('should not scale when a size is unknown', () => {
    expect(shiftBetween({ ...inBar, fontSizePx: NaN }, inToolbar).scale).toBe(1)
    expect(shiftBetween({ ...inBar, fontSizePx: 0 }, inToolbar).scale).toBe(1)
  })
})

test('keyframeStops should include every bend between the two ends, in travel order', () => {
  expect(keyframeStops(0, 1)).toEqual([0, 1])
  expect(keyframeStops(0, 1, [CONTENT_FADE])).toEqual([0, ...CONTENT_FADE, 1])
  expect(keyframeStops(1, 0, [CONTENT_FADE, FACE_FADE])).toEqual([1, CONTENT_FADE[1], CONTENT_FADE[0], FACE_FADE[1], 0])
  expect(keyframeStops(0.7, 1, [CONTENT_FADE])).toEqual([0.7, 1])
  // Pulled past the resting place: the bends on the way back are still there.
  expect(keyframeStops(0.05, -0.02, [TAB_BAR_SLIDE, [0, 1]])).toEqual([0.05, 0.04, 0, -0.02])
})
