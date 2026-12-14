import type { BodyMeasurement } from '@/db/types'
import { t } from '@/i18n/translate'

export function measurementLabel(measurement: BodyMeasurement | 'bodyFat'): string {
  return t(`journal.measurements.${measurement}`)
}
