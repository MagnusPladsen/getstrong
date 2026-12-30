import 'fake-indexeddb/auto'
import '@testing-library/jest-dom/vitest'
import { LOCALES } from '@/i18n/locales'
import { loadCatalog } from '@/i18n/translate'
import { resetLaunchCaches } from '@/lib/launch-cache'

/** The app fetches a language when it is chosen. Tests switch language without waiting, so every language is here from the start. */
await Promise.all(LOCALES.map(loadCatalog))

if (!('text' in Blob.prototype)) {
  Object.defineProperty(Blob.prototype, 'text', {
    value(this: Blob) {
      return new Promise<string>((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(String(reader.result))
        reader.onerror = () => reject(reader.error)
        reader.readAsText(this)
      })
    },
  })
}

if (typeof globalThis.PointerEvent === 'undefined' && typeof MouseEvent !== 'undefined') {
  /** jsdom has no PointerEvent, so swipe and drag handlers would see events without a pointer id or type. */
  class PointerEventPolyfill extends MouseEvent {
    readonly pointerId: number
    readonly pointerType: string
    readonly isPrimary: boolean

    constructor(type: string, init: PointerEventInit = {}) {
      super(type, init)
      this.pointerId = init.pointerId ?? 0
      this.pointerType = init.pointerType ?? ''
      this.isPrimary = init.isPrimary ?? false
    }
  }
  globalThis.PointerEvent = PointerEventPolyfill as unknown as typeof PointerEvent
}

/** jsdom has no layout, so its window.scrollTo only logs "Not implemented". The app scrolls on every page change. */
if (typeof window !== 'undefined') window.scrollTo = () => undefined

/** Data the app keeps in memory for a whole launch would otherwise leak from one test into the next. */
afterEach(resetLaunchCaches)

// The body drawing loads on demand in the app. Tests get it up front, so a figure is there on the first render.
const { loadBodyDrawing } = await import('@/exercises/body-drawing-loader')
await loadBodyDrawing()
