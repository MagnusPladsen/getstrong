import { CupSoda, FlaskConical, Package, Pill, Utensils, Zap, type LucideIcon } from 'lucide-react'
import type { FoodKind, FoodLog } from '@/db/types'

export interface FoodKindInfo {
  kind: FoodKind
  label: string
  Icon: LucideIcon
  hasProtein: boolean
  /** Prefilled protein for one typical serving; the person can change it. */
  defaultProteinG?: number
  /** Prefilled dose in grams, for supplements logged by amount. */
  defaultAmountG?: number
}

export const FOOD_KIND_INFO: Record<FoodKind, FoodKindInfo> = {
  food: { kind: 'food', label: 'Food', Icon: Utensils, hasProtein: true },
  protein_shake: { kind: 'protein_shake', label: 'Protein shake', Icon: CupSoda, hasProtein: true, defaultProteinG: 25 },
  pre_workout: { kind: 'pre_workout', label: 'Pre-workout', Icon: Zap, hasProtein: false },
  mass_gainer: { kind: 'mass_gainer', label: 'Mass gainer', Icon: Package, hasProtein: true, defaultProteinG: 50 },
  creatine: { kind: 'creatine', label: 'Creatine', Icon: FlaskConical, hasProtein: false, defaultAmountG: 5 },
  other_supplement: { kind: 'other_supplement', label: 'Other supplement', Icon: Pill, hasProtein: true },
}

export function describeFoodLog(food: FoodLog): string {
  const info = FOOD_KIND_INFO[food.kind]
  const parts = [
    food.proteinG !== undefined && `${food.proteinG} g protein`,
    food.amountG !== undefined && `${food.amountG} g`,
  ].filter((part): part is string => typeof part === 'string')
  return parts.length > 0 ? parts.join(' · ') : info.label
}

export function foodLogTitle(food: FoodLog): string {
  return food.name?.trim() || FOOD_KIND_INFO[food.kind].label
}
