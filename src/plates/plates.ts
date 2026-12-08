import type { WeightUnit } from '@/lib/units'

export const PLATES: Record<WeightUnit, number[]> = {
  kg: [25, 20, 15, 10, 5, 2.5, 1.25],
  lb: [45, 35, 25, 10, 5, 2.5],
}

export const BARS: Record<WeightUnit, number[]> = {
  kg: [20, 15, 10],
  lb: [45, 35, 25],
}

export const WEIGHT_STEP: Record<WeightUnit, number> = { kg: 2.5, lb: 5 }

export interface PlateLoad {
  perSide: number[]
  loadedWeight: number
  remainder: number
}

const EPSILON = 1e-6

function roundToHundredths(value: number): number {
  return Math.round(value * 100) / 100
}

export function calculatePlates(target: number, bar: number, plates: number[]): PlateLoad {
  const perSide: number[] = []
  let leftPerSide = (target - bar) / 2
  for (const plate of plates) {
    while (leftPerSide + EPSILON >= plate) {
      perSide.push(plate)
      leftPerSide -= plate
    }
  }
  const loadedWeight = roundToHundredths(bar + 2 * perSide.reduce((sum, plate) => sum + plate, 0))
  return { perSide, loadedWeight, remainder: roundToHundredths(target - loadedWeight) }
}
