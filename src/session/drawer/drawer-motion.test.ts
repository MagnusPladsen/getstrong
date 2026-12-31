import {
  CONTENT_FADE_END,
  CONTENT_FADE_START,
  FACE_FADE_END,
  FLICK_PX_PER_MS,
  SCRIM_MAX_OPACITY,
  backingOpacity,
  contentOpacity,
  faceOpacity,
  keyframeStops,
  progressForDrag,
  releaseVelocity,
  rubberBand,
  scrimOpacity,
  settleFor,
  settleTarget,
  sheetOffsetPx,
  tabBarOpacity,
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
    expect(full.durationMs).toBeLessThanOrEqual(400)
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

test('should swap the bar for the workout early in the travel', () => {
  expect(faceOpacity(0)).toBe(1)
  expect(contentOpacity(0)).toBe(0)
  expect(faceOpacity(FACE_FADE_END)).toBe(0)
  expect(contentOpacity(CONTENT_FADE_END)).toBe(1)
  expect(faceOpacity(1)).toBe(0)
  expect(contentOpacity(1)).toBe(1)
})

test('should make the sheet surface solid before the workout starts to show', () => {
  expect(backingOpacity(0)).toBe(0)
  expect(backingOpacity(CONTENT_FADE_START)).toBe(1)
  expect(contentOpacity(CONTENT_FADE_START)).toBe(0)
  expect(backingOpacity(1)).toBe(1)
})

test('should leave the tab bar as it is when a drag starts, and fade it only once the sheet surface is solid', () => {
  expect(tabBarOpacity(0)).toBe(1)
  // Pulled a little below its resting place (the rubber band): still untouched.
  expect(tabBarOpacity(-0.05)).toBe(1)
  expect(tabBarOpacity(CONTENT_FADE_START)).toBe(1)
  expect(backingOpacity(CONTENT_FADE_START)).toBe(1)
  expect(tabBarOpacity((CONTENT_FADE_START + FACE_FADE_END) / 2)).toBeCloseTo(0.5)
  expect(tabBarOpacity(FACE_FADE_END)).toBe(0)
  expect(tabBarOpacity(1)).toBe(0)
})

test('keyframeStops should include every bend between the two ends, in travel order', () => {
  expect(keyframeStops(0, 1)).toEqual([0, 0.06, 0.12, 0.22, 1])
  expect(keyframeStops(1, 0)).toEqual([1, 0.22, 0.12, 0.06, 0])
  expect(keyframeStops(0.5, 1)).toEqual([0.5, 1])
  expect(keyframeStops(0.1, -0.02)).toEqual([0.1, 0.06, 0, -0.02])
})
