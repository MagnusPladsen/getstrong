import { displayToKg, kgToDisplay } from './units'

describe('kgToDisplay', () => {
  it('leaves kilograms unchanged', () => {
    expect(kgToDisplay(80, 'kg')).toBe(80)
  })

  it('converts to pounds rounded to one decimal', () => {
    expect(kgToDisplay(80, 'lb')).toBe(176.4)
  })

  it('rounds kilograms to one decimal', () => {
    expect(kgToDisplay(82.54, 'kg')).toBe(82.5)
  })
})

describe('displayToKg', () => {
  it('leaves kilograms unchanged', () => {
    expect(displayToKg(82.5, 'kg')).toBe(82.5)
  })

  it('converts pounds to kilograms without rounding', () => {
    expect(displayToKg(220.462, 'lb')).toBeCloseTo(100, 10)
  })

  it('is the inverse of kgToDisplay within display precision', () => {
    expect(kgToDisplay(displayToKg(176.4, 'lb'), 'lb')).toBe(176.4)
  })
})
