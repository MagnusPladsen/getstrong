import { Check } from 'lucide-react'
import { useLocale } from '@/i18n/locale-store'
import { LOCALE_NAMES, LOCALES } from '@/i18n/locales'
import { chooseLanguage } from '@/onboarding/choose-language'
import { t } from '@/i18n/translate'
import { cn } from '@/lib/utils'

/** One row per language, each written in its own language. */
export function LanguagePicker() {
  const current = useLocale()
  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm text-muted-foreground">{t('settings.language.hint')}</p>
      <ul role="radiogroup" aria-label={t('settings.language.title')} className="flex flex-col">
        {LOCALES.map((locale) => (
          <li key={locale}>
            <button
              type="button"
              role="radio"
              aria-checked={locale === current}
              lang={locale}
              onClick={() => void chooseLanguage(locale)}
              className={cn('flex min-h-12 w-full items-center justify-between border-b border-border text-left', locale === current && 'font-semibold')}
            >
              {LOCALE_NAMES[locale]}
              {locale === current && <Check aria-hidden="true" className="size-5 text-primary" />}
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
