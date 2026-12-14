import { Fragment, useEffect, type ReactNode } from 'react'
import { useLocale } from './locale-store'
import { shareLocaleWithServiceWorker } from './service-worker-locale'

/** Re-mounts the app when the language changes, so every text is read again. */
export function LocaleBoundary({ children }: { children: ReactNode }) {
  const locale = useLocale()
  useEffect(() => {
    document.documentElement.lang = locale
    void shareLocaleWithServiceWorker(locale)
  }, [locale])
  return <Fragment key={locale}>{children}</Fragment>
}
