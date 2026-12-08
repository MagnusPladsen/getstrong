import type { BodyMeasurement } from '@/db/types'

export const MEASUREMENT_LABELS: Record<BodyMeasurement, string> = {
  neck: 'Neck',
  chest: 'Chest',
  waist: 'Waist',
  hips: 'Hips',
  arm: 'Arm',
  thigh: 'Thigh',
}
