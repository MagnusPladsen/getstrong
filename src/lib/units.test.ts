import { displayToKg, kgToDisplay } from './units'

describe('kgToDisplay', () => {
  it('leaves kilograms unchanged', () => {
    expect(kgToDisplay(80, 'kg')).toBe(80)
  })

  it('converts to pounds rounded to two decimals', () => {
    expect(kgToDisplay(80, 'lb')).toBe(176.37)
  })

  it('keeps two decimals for kilograms and drops trailing zeros', () => {
    expect(String(kgToDisplay(81.25, 'kg'))).toBe('81.25')
    expect(String(kgToDisplay(80, 'kg'))).toBe('80')
    expect(String(kgToDisplay(82.5, 'kg'))).toBe('82.5')
    expect(kgToDisplay(82.546, 'kg')).toBe(82.55)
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
    expect(kgToDisplay(displayToKg(176.37, 'lb'), 'lb')).toBe(176.37)
  })
})
