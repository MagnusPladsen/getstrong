import { t } from '@/i18n/translate'

export function greetingFor(date: Date): string {
  const hour = date.getHours()
  if (hour < 5) return t('home.greeting.night')
  if (hour < 12) return t('home.greeting.morning')
  if (hour < 18) return t('home.greeting.afternoon')
  return t('home.greeting.evening')
}
