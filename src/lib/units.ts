export type WeightUnit = 'kg' | 'lb'

const POUNDS_PER_KG = 2.20462

export function kgToDisplay(kg: number, unit: WeightUnit): number {
  const value = unit === 'lb' ? kg * POUNDS_PER_KG : kg
  return Math.round(value * 100) / 100
}

export function displayToKg(value: number, unit: WeightUnit): number {
  return unit === 'lb' ? value / POUNDS_PER_KG : value
}

export type LengthUnit = 'cm' | 'in'

const CM_PER_INCH = 2.54

export function lengthUnitFor(unit: WeightUnit): LengthUnit {
  return unit === 'lb' ? 'in' : 'cm'
}

export function cmToDisplay(cm: number, unit: LengthUnit): number {
  const value = unit === 'in' ? cm / CM_PER_INCH : cm
  return Math.round(value * 10) / 10
}

export function displayToCm(value: number, unit: LengthUnit): number {
  return unit === 'in' ? value * CM_PER_INCH : value
}
