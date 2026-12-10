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
import { seedIfEmpty } from './db/seed'
import { captureInstallPrompt } from './pwa/install-prompt-store'
import { registerServiceWorker } from './pwa/register-sw'
import { reloadOnStaleChunk } from './pwa/stale-chunk-reload'
import { watchRestPush } from './rest-timer/rest-push'
import { requestPersistentStorage } from './db/storage-persist'
import './index.css'
import { reportUnhandledRejections } from './lib/report-unhandled'
import { applyTheme } from './theme/apply-theme'
import { readStoredTheme } from './theme/use-theme'

reportUnhandledRejections()
reloadOnStaleChunk()
captureInstallPrompt()
registerServiceWorker()
watchRestPush()
applyTheme(readStoredTheme())
requestPersistentStorage()
  .catch(() => undefined)
  .then(() => seedIfEmpty(db))
  .then(() => syncBuiltInExercises(db))
  .catch((error: unknown) => console.error('Seeding failed', error))

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
)
