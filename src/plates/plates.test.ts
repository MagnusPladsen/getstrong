import { calculatePlates, PLATES } from './plates'

describe('calculatePlates', () => {
  it('should load the heaviest plates first when the weight splits evenly', () => {
    expect(calculatePlates(100, 20, PLATES.kg).perSide).toEqual([25, 15])
  })

  it('should use small plates for odd increments', () => {
    expect(calculatePlates(62.5, 20, PLATES.kg).perSide).toEqual([20, 1.25])
  })

  it('should report the remainder when the weight cannot be made exactly', () => {
    expect(calculatePlates(61, 20, PLATES.kg).remainder).toBe(1)
  })

  it('should load nothing when the target is the bar', () => {
    expect(calculatePlates(20, 20, PLATES.kg).perSide).toEqual([])
  })

  it('should report a negative remainder when the target is below the bar', () => {
    expect(calculatePlates(15, 20, PLATES.kg).remainder).toBe(-5)
  })

  it('should work in pounds', () => {
    expect(calculatePlates(225, 45, PLATES.lb).perSide).toEqual([45, 45])
  })
})
