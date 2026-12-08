import { formatMetricValue } from './format-metric'

describe('formatMetricValue', () => {
  it('should show weights in the chosen unit', () => {
    expect(formatMetricValue('topWeight', 100, 'kg')).toBe('100 kg')
  })

  it('should round estimated 1RM to two decimals', () => {
    expect(formatMetricValue('estimatedOneRepMax', 116.666666, 'kg')).toBe('116.67 kg')
  })

  it('should show long distances in km', () => {
    expect(formatMetricValue('totalDistance', 5250, 'kg')).toBe('5.25 km')
  })

  it('should show short distances in m', () => {
    expect(formatMetricValue('totalDistance', 400, 'kg')).toBe('400 m')
  })

  it('should show reps with a label', () => {
    expect(formatMetricValue('maxReps', 12, 'kg')).toBe('12 reps')
  })
})
