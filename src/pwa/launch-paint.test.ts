import { readFileSync } from 'node:fs'
import { LAUNCH_PAINT_KEY, readLaunchPaint, rememberLaunchPaint } from './launch-paint'

function fakeStorage(): Pick<Storage, 'getItem' | 'setItem'> & { values: Map<string, string> } {
  const values = new Map<string, string>()
  return { values, getItem: (key) => values.get(key) ?? null, setItem: (key, value) => void values.set(key, value) }
}

function themedRoot(bg: string, scheme: string): HTMLElement {
  const root = document.createElement('div')
  root.style.setProperty('--gs-bg', bg)
  root.style.setProperty('--gs-surface', '#161616')
  root.style.setProperty('--gs-border', '#2A2A2A')
  root.style.colorScheme = scheme
  return root
}

describe('launch paint', () => {
  it('should read nothing when no theme is applied yet', () => {
    expect(readLaunchPaint(document.createElement('div'))).toBeUndefined()
  })

  it('should store the theme colours for the next launch', () => {
    const storage = fakeStorage()
    const stop = rememberLaunchPaint(themedRoot('#0A0A0A', 'dark'), storage)
    stop()
    expect(JSON.parse(storage.values.get(LAUNCH_PAINT_KEY) ?? '')).toEqual({ bg: '#0A0A0A', surface: '#161616', border: '#2A2A2A', scheme: 'dark' })
  })

  it('should store the new colours when the theme changes', async () => {
    const storage = fakeStorage()
    const root = themedRoot('#0A0A0A', 'dark')
    const stop = rememberLaunchPaint(root, storage)
    root.style.setProperty('--gs-bg', '#F6F7F3')
    root.style.colorScheme = 'light'
    await Promise.resolve()
    stop()
    expect(JSON.parse(storage.values.get(LAUNCH_PAINT_KEY) ?? '')).toMatchObject({ bg: '#F6F7F3', scheme: 'light' })
  })

  it('should be read under the same key by the first-paint script in index.html', () => {
    const html = readFileSync('index.html', 'utf8')
    expect(html).toContain(`localStorage.getItem('${LAUNCH_PAINT_KEY}')`)
  })
})
