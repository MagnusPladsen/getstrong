import { useId, useState } from 'react'
import { BottomSheet } from '@/components/BottomSheet'
import { getLocale } from '@/i18n/locale-store'
import { LOCALE_NAMES, LOCALES, localeForLanguage, type Locale } from '@/i18n/locales'
import { t } from '@/i18n/translate'
import { chooseLanguage } from './choose-language'
import { confirmLanguage } from './first-run-store'

const PRIMARY_BUTTON = 'min-h-12 rounded-2xl bg-primary px-4 font-bold text-primary-foreground active:opacity-80 disabled:opacity-60'
const OTHER_BUTTON = 'min-h-12 rounded-2xl border border-border bg-card px-4 font-semibold active:bg-secondary disabled:opacity-60'

/** True when the first language the phone asks for is one the app is written in. */
function isPhoneLanguageSupported(): boolean {
  const first = navigator.languages?.[0] ?? navigator.language
  return first !== undefined && localeForLanguage(first) !== undefined
}

/**
 * Asked once per device: the app started in the phone's language, keep it or pick another.
 * Closing the sheet keeps the language it is in.
 */
export function LanguageSheet() {
  const titleId = useId()
  const hintId = useId()
  const [isSwitching, setIsSwitching] = useState(false)
  const detected = getLocale()
  const isSupported = isPhoneLanguageSupported()
  const choices: readonly Locale[] = isSupported ? LOCALES.filter((locale) => locale !== detected) : LOCALES

  async function handlePick(locale: Locale) {
    setIsSwitching(true)
    // Switch first: the app re-mounts in the new language, and whatever comes after this sheet is read in it.
    if (locale !== detected) await chooseLanguage(locale)
    confirmLanguage()
  }

  return (
    <BottomSheet onClose={confirmLanguage} labelledBy={titleId} describedBy={hintId} className="gap-4">
      <div className="flex flex-col gap-1">
        <h2 id={titleId} className="text-xl font-bold text-balance">{isSupported ? t('onboarding.language.title') : t('onboarding.language.unsupportedTitle')}</h2>
        <p id={hintId} className="text-sm text-muted-foreground">{isSupported ? t('onboarding.language.fromPhone') : t('onboarding.language.unsupportedBody')}</p>
      </div>
      {isSupported && (
        <button type="button" disabled={isSwitching} onClick={confirmLanguage} className={PRIMARY_BUTTON}>
          {t('onboarding.language.keep')}
        </button>
      )}
      <div role="group" aria-label={isSupported ? t('onboarding.language.others') : t('onboarding.language.choices')} className="flex flex-col gap-2">
        {isSupported && <p aria-hidden="true" className="text-sm text-muted-foreground">{t('onboarding.language.others')}</p>}
        <div className="flex gap-2 max-[359px]:flex-col">
          {choices.map((locale) => (
            <button key={locale} type="button" lang={locale} disabled={isSwitching} onClick={() => void handlePick(locale)} className={`${OTHER_BUTTON} flex-1`}>
              {LOCALE_NAMES[locale]}
            </button>
          ))}
        </div>
      </div>
      <p className="text-center text-sm text-muted-foreground">{t('onboarding.language.settingsHint')}</p>
    </BottomSheet>
  )
}
