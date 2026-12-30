import '@fontsource/inter/400.css'
import '@fontsource/inter/500.css'
import '@fontsource/inter/600.css'
import '@fontsource/space-grotesk/500.css'
import '@fontsource/space-grotesk/700.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import App from './App'
import { db } from './db/db'
import { syncBuiltInExercises } from './db/exercise-sync'
import { applyExerciseLanguage } from './exercises/exercise-language'
import { getLocale } from './i18n/locale-store'
import { LocaleBoundary } from './i18n/LocaleBoundary'
import { loadCatalog } from './i18n/translate'
import { seedIfEmpty } from './db/seed'
import { captureInstallPrompt } from './pwa/install-prompt-store'
import { rememberLaunchPaint } from './pwa/launch-paint'
import { registerServiceWorker } from './pwa/register-sw'
import { settleStandaloneViewport } from './pwa/settle-standalone-viewport'
import { scheduleFigureWarmUp } from './pwa/warm-figures'
import { reloadOnStaleChunk } from './pwa/stale-chunk-reload'
import { watchRestPush } from './rest-timer/rest-push'
import { requestPersistentStorage } from './db/storage-persist'
import './index.css'
import { reportUnhandledRejections } from './lib/report-unhandled'
import { preloadPages } from './lib/lazy-page'
import { installReplaceOnFocus } from './lib/replace-on-focus'
import { applyTheme } from './theme/apply-theme'
import { readStoredTheme } from './theme/use-theme'

// Only the language in use is fetched. Asked for first, so it arrives while the rest of the app starts.
const catalogReady = loadCatalog(getLocale()).catch((error: unknown) => console.error('Language failed to load, showing English', error))
reportUnhandledRejections()
reloadOnStaleChunk()
installReplaceOnFocus()
captureInstallPrompt()
registerServiceWorker()
scheduleFigureWarmUp()
settleStandaloneViewport()
watchRestPush()
applyTheme(readStoredTheme())
rememberLaunchPaint()
// iOS only shows a pressed (:active) state on touch when the page listens for touches.
document.addEventListener('touchstart', () => undefined, { passive: true })
// Asking to keep the data can wait on a browser prompt, so it never holds up the first-run exercise list.
requestPersistentStorage().catch(() => undefined)
seedIfEmpty(db)
  .then(() => syncBuiltInExercises(db))
  .then(() => applyExerciseLanguage(db, getLocale()))
  .catch((error: unknown) => console.error('Seeding failed', error))

// The first screen waits for its language, so it never shows in English first and then switches.
void catalogReady.then(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <BrowserRouter>
        <LocaleBoundary>
          <App />
        </LocaleBoundary>
      </BrowserRouter>
    </StrictMode>,
  )
  // After the first screen is on its way, so the other pages do not compete with the language for the connection.
  void preloadPages()
})
