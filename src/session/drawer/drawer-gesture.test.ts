import { BAR_ATTRIBUTE, CONTENT_PULL_ZONE_PX, DRAG_ZONE_ATTRIBUTE, decideClaim, swipeDirection, zoneForTouch } from './drawer-gesture'

function buildSheet() {
  document.body.innerHTML = `
    <div id="sheet">
      <div id="scroller">
        <div ${DRAG_ZONE_ATTRIBUTE}><button id="chevron">Minimise</button></div>
        <h1 id="title">Leg day</h1>
        <div id="row">Set 1 <input id="field" /></div>
      </div>
      <div ${BAR_ATTRIBUTE}><a id="bar" href="/workout">Open workout</a></div>
    </div>`
  const byId = (id: string) => document.getElementById(id) as HTMLElement
  return { scroller: byId('scroller'), byId }
}

describe('zoneForTouch', () => {
  test('should let the toolbar and its buttons drag the open drawer', () => {
    const { scroller, byId } = buildSheet()
    expect(zoneForTouch({ target: byId('chevron'), offsetFromSheetTop: 30, scroller, isOpen: true })).toBe('header')
  })

  test('should let the bar drag the minimised drawer and nothing else', () => {
    const { scroller, byId } = buildSheet()
    expect(zoneForTouch({ target: byId('bar'), offsetFromSheetTop: 20, scroller, isOpen: false })).toBe('bar')
    expect(zoneForTouch({ target: byId('title'), offsetFromSheetTop: 100, scroller, isOpen: false })).toBe('none')
  })

  test('should take a pull on the content only near the top of a list that is at its top', () => {
    const { scroller, byId } = buildSheet()
    expect(zoneForTouch({ target: byId('title'), offsetFromSheetTop: 120, scroller, isOpen: true })).toBe('content')
    expect(zoneForTouch({ target: byId('row'), offsetFromSheetTop: CONTENT_PULL_ZONE_PX + 1, scroller, isOpen: true })).toBe('none')
    scroller.scrollTop = 40
    expect(zoneForTouch({ target: byId('title'), offsetFromSheetTop: 120, scroller, isOpen: true })).toBe('none')
  })

  test('should leave a field to itself', () => {
    const { scroller, byId } = buildSheet()
    expect(zoneForTouch({ target: byId('field'), offsetFromSheetTop: 150, scroller, isOpen: true })).toBe('none')
  })
})

describe('decideClaim', () => {
  test('should wait while the finger has barely moved', () => {
    expect(decideClaim('header', 2, 3)).toBe('wait')
  })

  test('should give the header and the bar any vertical drag', () => {
    expect(decideClaim('header', 3, 20)).toBe('claim')
    expect(decideClaim('header', 3, -20)).toBe('claim')
    expect(decideClaim('bar', -4, -30)).toBe('claim')
    expect(decideClaim('header', 30, 5)).toBe('release')
  })

  test('should take the content only for a clear pull down, so a set can still be swiped sideways', () => {
    expect(decideClaim('content', 2, 24)).toBe('claim')
    expect(decideClaim('content', 20, 24)).toBe('release')
    expect(decideClaim('content', -40, 6)).toBe('release')
    expect(decideClaim('content', 0, -24)).toBe('release')
  })

  test('should never claim outside a zone', () => {
    expect(decideClaim('none', 0, 80)).toBe('release')
  })
})

test('swipeDirection should need a clear vertical swipe', () => {
  expect(swipeDirection(5, 80)).toBe('down')
  expect(swipeDirection(5, -80)).toBe('up')
  expect(swipeDirection(5, 20)).toBeUndefined()
  expect(swipeDirection(90, 60)).toBeUndefined()
})
