import { describeTargets, listTargets, matchingPreset, planName } from './presets'

describe('presets', () => {
  it('should recognise a quick pick from its areas, in any order', () => {
    expect(matchingPreset(new Set(['triceps', 'chest', 'shoulders']))).toBe('push')
    expect(matchingPreset(new Set(['chest', 'triceps']))).toBeUndefined()
  })

  it('should write the areas out as running text', () => {
    expect(listTargets(['chest', 'shoulders', 'triceps'])).toBe('chest, shoulders and triceps')
  })

  it('should name a workout after its quick pick or its areas', () => {
    expect(planName(new Set(['legs', 'glutes']))).toBe('Lower body')
    expect(planName(new Set(['triceps', 'chest']))).toBe('Chest and triceps')
    expect(planName(new Set(['chest', 'back', 'legs', 'core']))).toBe('Mixed workout')
    expect(describeTargets(new Set(['chest', 'back', 'legs', 'core']))).toBe('Chest, back, legs and core')
  })
})
