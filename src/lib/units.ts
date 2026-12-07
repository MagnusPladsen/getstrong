export type WeightUnit = 'kg' | 'lb'

const POUNDS_PER_KG = 2.20462

export function kgToDisplay(kg: number, unit: WeightUnit): number {
  const value = unit === 'lb' ? kg * POUNDS_PER_KG : kg
  return Math.round(value * 100) / 100
}

export function displayToKg(value: number, unit: WeightUnit): number {
  return unit === 'lb' ? value / POUNDS_PER_KG : value
}
