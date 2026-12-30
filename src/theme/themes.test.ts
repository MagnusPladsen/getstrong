import { DEFAULT_THEME, THEMES, isThemeName } from './themes'
import { readStoredTheme } from './use-theme'
import { applyTheme } from './apply-theme'

test('has the twelve themes with Volt as default', () => {
  expect(Object.keys(THEMES)).toEqual([
    'volt',
    'forest',
    'emerald-slate',
    'ember',
    'electric',
    'crimson',
    'violet',
    'gold',
    'teal',
    'sage-light',
    'cute-pink',
    'barbie',
  ])
  expect(DEFAULT_THEME).toBe('volt')
  expect(THEMES.volt.colors).toEqual({
    bg: '#0A0A0A',
    surface: '#161616',
    surface2: '#222222',
    border: '#2A2A2A',
    text: '#FAFAFA',
    muted: '#A3A3A3',
    accent: '#A3E635',
    onAccent: '#1A2E05',
    rest: '#22D3EE',
    onRest: '#062A30',
  })
  expect(THEMES['sage-light'].isLight).toBe(true)
})

test('should have a light Cute pink theme and a dark Barbie pink theme', () => {
  expect(THEMES['cute-pink'].isLight).toBe(true)
  expect(THEMES['cute-pink'].label).toBe('Cute pink')
  expect(THEMES.barbie.isLight).toBe(false)
  expect(THEMES.barbie.label).toBe('Barbie pink')
  expect(isThemeName('cute-pink')).toBe(true)
  expect(isThemeName('barbie')).toBe(true)
})

test('applyTheme writes CSS variables', () => {
  applyTheme('ember', document.documentElement)
  expect(document.documentElement.style.getPropertyValue('--gs-accent')).toBe('#FB923C')
})

test('applyTheme sets color-scheme from the theme brightness', () => {
  applyTheme('sage-light', document.documentElement)
  expect(document.documentElement.style.colorScheme).toBe('light')
  applyTheme('volt', document.documentElement)
  expect(document.documentElement.style.colorScheme).toBe('dark')
})

test('applyTheme sets the done-row tint from the accent, lighter on light themes', () => {
  applyTheme('volt', document.documentElement)
  expect(document.documentElement.style.getPropertyValue('--gs-done-tint')).toBe(
    'color-mix(in srgb, #A3E635 14%, transparent)',
  )
  applyTheme('sage-light', document.documentElement)
  expect(document.documentElement.style.getPropertyValue('--gs-done-tint')).toBe(
    `color-mix(in srgb, ${THEMES['sage-light'].colors.accent} 10%, transparent)`,
  )
  applyTheme('volt', document.documentElement)
})

test('isThemeName rejects inherited object keys', () => {
  expect(isThemeName('toString')).toBe(false)
  expect(isThemeName('constructor')).toBe(false)
  expect(isThemeName('__proto__')).toBe(false)
  expect(isThemeName('ember')).toBe(true)
})

test('readStoredTheme falls back to Volt for a junk stored value', () => {
  localStorage.setItem('gs-theme', 'toString')
  expect(readStoredTheme()).toBe('volt')
  localStorage.removeItem('gs-theme')
})

test('should use the default iOS status bar style when the theme is light', () => {
  const meta = document.createElement('meta')
  meta.name = 'apple-mobile-web-app-status-bar-style'
  document.head.append(meta)
  applyTheme('sage-light', document.documentElement)
  expect(meta.content).toBe('default')
  meta.remove()
})

test('should give every theme a rest colour that differs from its accent', () => {
  for (const { colors } of Object.values(THEMES)) expect(colors.rest).not.toBe(colors.accent)
})

test('should set the rest colour when applying a theme', () => {
  applyTheme('ember', document.documentElement)
  expect(document.documentElement.style.getPropertyValue('--gs-rest')).toBe(THEMES.ember.colors.rest)
  applyTheme('volt', document.documentElement)
})

test('applyTheme puts a dark band behind the phone clock on every light theme, and none on dark themes', () => {
  const band = () => document.documentElement.style.getPropertyValue('--gs-status-bar')
  const names = Object.keys(THEMES) as (keyof typeof THEMES)[]
  expect(names.filter((name) => THEMES[name].isLight).length).toBeGreaterThan(0)
  for (const name of names) {
    applyTheme(name, document.documentElement)
    expect([name, band()]).toEqual([name, THEMES[name].isLight ? '#0A0A0A' : ''])
  }
})

test('the first paint in index.html draws the same band for a light theme', async () => {
  const { readFileSync } = await import('node:fs')
  const html = readFileSync('index.html', 'utf8')
  expect(html).toContain("if (paint.scheme === 'light') rootStyle.setProperty('--gs-status-bar', '#0A0A0A')")
  expect(html).toMatch(/body::before \{[^}]*height: env\(safe-area-inset-top\);[^}]*background-color: var\(--gs-status-bar, transparent\);/)
})
