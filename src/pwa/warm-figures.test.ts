import figureIds from '@/exercises/exercise-figures.json'
import { figureUrl } from '@/exercises/figure-url'
import { THEME_STORAGE_KEY } from '@/theme/apply-theme'
import { warmFigures } from './warm-figures'

const LIGHT_THEME = 'sage-light'
const PINK_DARK_THEME = 'barbie'
const darkUrls = figureIds.map((id) => figureUrl(id, 'dark'))
const lightUrls = figureIds.map((id) => figureUrl(id, 'light'))

let cachedPaths: string[]
let fetchMock: ReturnType<typeof vi.fn>

function stubBrowser({ saveData = false, onLine = true }: { saveData?: boolean; onLine?: boolean } = {}) {
  vi.stubGlobal('caches', {
    open: () =>
      Promise.resolve({
        keys: () => Promise.resolve(cachedPaths.map((path) => ({ url: `https://app.test${path}` }))),
        delete: (request: { url: string }) => {
          cachedPaths = cachedPaths.filter((path) => `https://app.test${path}` !== request.url)
          return Promise.resolve(true)
        },
      }),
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

test('should fetch every figure of the dark set on a first launch, each at the address of its drawing', async () => {
  await expect(warmFigures()).resolves.toBe(figureIds.length)

  expect(fetchedUrls().sort()).toEqual([...darkUrls].sort())
  expect(darkUrls[0]).toMatch(/^\/exercise-figures\/[^/]+\.svg\?v=[0-9a-f]{8}$/)
})

test('should fetch only the light set when a light theme is in use', async () => {
  localStorage.setItem(THEME_STORAGE_KEY, LIGHT_THEME)

  await warmFigures()

  expect(fetchedUrls().sort()).toEqual([...lightUrls].sort())
})

test('should fetch the same dark set for a dark theme with another accent: the app repaints it', async () => {
  localStorage.setItem(THEME_STORAGE_KEY, PINK_DARK_THEME)

  await warmFigures()

  expect(fetchedUrls().sort()).toEqual([...darkUrls].sort())
})

test('should fetch only the missing figures', async () => {
  cachedPaths = darkUrls.slice(1)

  await expect(warmFigures()).resolves.toBe(1)

  expect(fetchedUrls()).toEqual([darkUrls[0]])
})

test('should fetch nothing when the set is complete', async () => {
  cachedPaths = [...darkUrls]

  await expect(warmFigures()).resolves.toBe(0)

  expect(fetchMock).not.toHaveBeenCalled()
})

test('should fetch a figure again after it was redrawn, and only that one', async () => {
  const [first, ...rest] = darkUrls
  const oldDrawing = first.replace(/\?v=.*/, '?v=0ld0ld00')
  cachedPaths = [oldDrawing, ...rest]

  await expect(warmFigures()).resolves.toBe(1)

  expect(fetchedUrls()).toEqual([first])
})

test('should drop drawings no set shows any more, and keep the other set', async () => {
  const unversioned = `/exercise-figures/${figureIds[0]}.svg`
  const oldDrawing = darkUrls[1].replace(/\?v=.*/, '?v=0ld0ld00')
  cachedPaths = [...darkUrls, unversioned, oldDrawing, lightUrls[0]]
  localStorage.setItem('gs-figures-warmed:dark', 'an older version')

  await warmFigures()

  expect(cachedPaths).not.toContain(unversioned)
  expect(cachedPaths).not.toContain(oldDrawing)
  expect(cachedPaths).toContain(lightUrls[0])
  expect(cachedPaths).toContain(darkUrls[0])
  expect(localStorage.getItem('gs-figures-warmed:dark')).toBeNull()
})

test('should keep old drawings while the new ones could not all be fetched', async () => {
  const unversioned = `/exercise-figures/${figureIds[0]}.svg`
  cachedPaths = [unversioned]
  fetchMock.mockRejectedValue(new TypeError('offline'))

  await warmFigures()

  expect(cachedPaths).toContain(unversioned)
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
