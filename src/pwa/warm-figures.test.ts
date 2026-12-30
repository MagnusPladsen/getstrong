import figureIds from '@/exercises/exercise-figures.json'
import { THEME_STORAGE_KEY } from '@/theme/apply-theme'
import { warmFigures, WARMED_VERSION_KEY_PREFIX } from './warm-figures'

const LIGHT_THEME = 'sage-light'
const firstDark = `/exercise-figures/${figureIds[0]}.svg`
const firstLight = `/exercise-figures/light/${figureIds[0]}.svg`

let cachedPaths: string[]
let fetchMock: ReturnType<typeof vi.fn>

function stubBrowser({ saveData = false, onLine = true }: { saveData?: boolean; onLine?: boolean } = {}) {
  vi.stubGlobal('caches', {
    open: () => Promise.resolve({ keys: () => Promise.resolve(cachedPaths.map((path) => ({ url: `https://app.test${path}` }))) }),
  })
  vi.stubGlobal('navigator', { serviceWorker: { controller: {} }, onLine, connection: { saveData } })
  fetchMock = vi.fn(() => Promise.resolve(new Response('')))
  vi.stubGlobal('fetch', fetchMock)
}

function fetchedUrls(): string[] {
  return fetchMock.mock.calls.map(([url]) => url as string)
}

beforeEach(() => {
  localStorage.clear()
  cachedPaths = []
  stubBrowser()
})

afterEach(() => vi.unstubAllGlobals())

test('should fetch every figure of the dark set on a first launch and remember the version', async () => {
  await expect(warmFigures()).resolves.toBe(figureIds.length)

  expect(fetchedUrls()).toContain(firstDark)
  expect(fetchedUrls().every((url) => !url.includes('/light/'))).toBe(true)
  expect(localStorage.getItem(`${WARMED_VERSION_KEY_PREFIX}dark`)).toBe(__APP_VERSION__)
  expect(localStorage.getItem(`${WARMED_VERSION_KEY_PREFIX}light`)).toBeNull()
})

test('should fetch only the light set when a light theme is in use', async () => {
  localStorage.setItem(THEME_STORAGE_KEY, LIGHT_THEME)

  await warmFigures()

  expect(fetchedUrls()).toContain(firstLight)
  expect(fetchedUrls().every((url) => url.includes('/light/'))).toBe(true)
  expect(localStorage.getItem(`${WARMED_VERSION_KEY_PREFIX}light`)).toBe(__APP_VERSION__)
})

test('should fetch only the missing figures when this version has already warmed the set', async () => {
  localStorage.setItem(`${WARMED_VERSION_KEY_PREFIX}dark`, __APP_VERSION__)
  cachedPaths = figureIds.slice(1).map((id) => `/exercise-figures/${id}.svg`)

  await expect(warmFigures()).resolves.toBe(1)

  expect(fetchedUrls()).toEqual([firstDark])
})

test('should fetch nothing when the set is complete for this version', async () => {
  localStorage.setItem(`${WARMED_VERSION_KEY_PREFIX}dark`, __APP_VERSION__)
  cachedPaths = figureIds.map((id) => `/exercise-figures/${id}.svg`)

  await expect(warmFigures()).resolves.toBe(0)

  expect(fetchMock).not.toHaveBeenCalled()
})

test('should refresh already cached figures once after an app update, past the HTTP cache', async () => {
  localStorage.setItem(`${WARMED_VERSION_KEY_PREFIX}dark`, 'an older version')
  cachedPaths = figureIds.map((id) => `/exercise-figures/${id}.svg`)

  await expect(warmFigures()).resolves.toBe(figureIds.length)

  expect(fetchMock).toHaveBeenCalledWith(firstDark, expect.objectContaining({ cache: 'no-cache', priority: 'low' }))
  expect(localStorage.getItem(`${WARMED_VERSION_KEY_PREFIX}dark`)).toBe(__APP_VERSION__)
  fetchMock.mockClear()
  await expect(warmFigures()).resolves.toBe(0)
  expect(fetchMock).not.toHaveBeenCalled()
})

test('should try the refresh again next launch when the network gives up part way', async () => {
  localStorage.setItem(`${WARMED_VERSION_KEY_PREFIX}dark`, 'an older version')
  fetchMock.mockRejectedValue(new TypeError('offline'))

  await warmFigures()

  expect(localStorage.getItem(`${WARMED_VERSION_KEY_PREFIX}dark`)).toBe('an older version')
})

test('should fetch nothing in data saver mode or offline', async () => {
  stubBrowser({ saveData: true })
  await expect(warmFigures()).resolves.toBe(0)
  expect(fetchMock).not.toHaveBeenCalled()

  stubBrowser({ onLine: false })
  await expect(warmFigures()).resolves.toBe(0)
  expect(fetchMock).not.toHaveBeenCalled()
})

test('should share one run when asked twice for the same set', async () => {
  const [first, second] = await Promise.all([warmFigures(), warmFigures()])

  expect(first).toBe(figureIds.length)
  expect(second).toBe(figureIds.length)
  expect(fetchMock).toHaveBeenCalledTimes(figureIds.length)
})
