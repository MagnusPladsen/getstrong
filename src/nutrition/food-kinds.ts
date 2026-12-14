import { CupSoda, FlaskConical, Package, Pill, Utensils, Zap, type LucideIcon } from 'lucide-react'
import type { FoodKind, FoodLog } from '@/db/types'
import { t, type TranslationKey } from '@/i18n/translate'

export interface FoodKindInfo {
  kind: FoodKind
  labelKey: TranslationKey
  Icon: LucideIcon
  hasProtein: boolean
  /** Prefilled protein for one typical serving; the person can change it. */
  defaultProteinG?: number
  /** Prefilled dose in grams, for supplements logged by amount. */
  defaultAmountG?: number
}

export const FOOD_KIND_INFO: Record<FoodKind, FoodKindInfo> = {
  food: { kind: 'food', labelKey: 'nutrition.kinds.food', Icon: Utensils, hasProtein: true },
  protein_shake: { kind: 'protein_shake', labelKey: 'nutrition.kinds.proteinShake', Icon: CupSoda, hasProtein: true, defaultProteinG: 25 },
  pre_workout: { kind: 'pre_workout', labelKey: 'nutrition.kinds.preWorkout', Icon: Zap, hasProtein: false },
  mass_gainer: { kind: 'mass_gainer', labelKey: 'nutrition.kinds.massGainer', Icon: Package, hasProtein: true, defaultProteinG: 50 },
  creatine: { kind: 'creatine', labelKey: 'nutrition.kinds.creatine', Icon: FlaskConical, hasProtein: false, defaultAmountG: 5 },
  other_supplement: { kind: 'other_supplement', labelKey: 'nutrition.kinds.otherSupplement', Icon: Pill, hasProtein: true },
}

export function foodKindLabel(kind: FoodKind): string {
  return t(FOOD_KIND_INFO[kind].labelKey)
}

export function describeFoodLog(food: FoodLog): string {
  const parts = [
    food.proteinG !== undefined && t('nutrition.gramsProtein', { grams: food.proteinG }),
    food.amountG !== undefined && t('nutrition.grams', { grams: food.amountG }),
  ].filter((part): part is string => typeof part === 'string')
  return parts.length > 0 ? parts.join(' · ') : foodKindLabel(food.kind)
}

export function foodLogTitle(food: FoodLog): string {
  return food.name?.trim() || foodKindLabel(food.kind)
}
