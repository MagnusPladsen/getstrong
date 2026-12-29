import { t } from '@/i18n/translate'

export type ThemeName =
  | 'volt'
  | 'forest'
  | 'emerald-slate'
  | 'ember'
  | 'electric'
  | 'crimson'
  | 'violet'
  | 'gold'
  | 'teal'
  | 'sage-light'
  | 'cute-pink'
  | 'barbie'

export interface ThemeColors {
  bg: string
  surface: string
  surface2: string
  border: string
  text: string
  muted: string
  accent: string
  onAccent: string
  /** Rest timer colour, picked to stand apart from the accent the workout clock uses. */
  rest: string
  onRest: string
}

export interface Theme {
  /** Display name in the active language. */
  readonly label: string
  isLight: boolean
  colors: ThemeColors
}

export const DEFAULT_THEME: ThemeName = 'volt'

export const THEMES: Record<ThemeName, Theme> = {
  volt: {
    get label() {
      return t('theme.names.volt')
    },
    isLight: false,
    colors: { bg: '#0A0A0A', surface: '#161616', surface2: '#222222', border: '#2A2A2A', text: '#FAFAFA', muted: '#A3A3A3', accent: '#A3E635', onAccent: '#1A2E05', rest: '#22D3EE', onRest: '#062A30' },
  },
  forest: {
    get label() {
      return t('theme.names.forest')
    },
    isLight: false,
    colors: { bg: '#18181B', surface: '#232327', surface2: '#2E2E33', border: '#34343A', text: '#F4F4F5', muted: '#A1A1AA', accent: '#22C55E', onAccent: '#052E14', rest: '#38BDF8', onRest: '#072A3D' },
  },
  'emerald-slate': {
    get label() {
      return t('theme.names.emeraldSlate')
    },
    isLight: false,
    colors: { bg: '#0F172A', surface: '#1E293B', surface2: '#283548', border: '#334155', text: '#F1F5F9', muted: '#94A3B8', accent: '#34D399', onAccent: '#022C22', rest: '#FBBF24', onRest: '#3A2A03' },
  },
  ember: {
    get label() {
      return t('theme.names.ember')
    },
    isLight: false,
    colors: { bg: '#1C1917', surface: '#292524', surface2: '#35302E', border: '#44403C', text: '#FAFAF9', muted: '#A8A29E', accent: '#FB923C', onAccent: '#431407', rest: '#22D3EE', onRest: '#062A30' },
  },
  electric: {
    get label() {
      return t('theme.names.electric')
    },
    isLight: false,
    colors: { bg: '#0B1220', surface: '#141D30', surface2: '#1C2740', border: '#26334F', text: '#F1F5FF', muted: '#94A3C4', accent: '#60A5FA', onAccent: '#0B1A33', rest: '#FBBF24', onRest: '#3A2A03' },
  },
  crimson: {
    get label() {
      return t('theme.names.crimson')
    },
    isLight: false,
    colors: { bg: '#18181B', surface: '#232327', surface2: '#2E2E33', border: '#3A3A40', text: '#F4F4F5', muted: '#A1A1AA', accent: '#F87171', onAccent: '#3B0A0A', rest: '#38BDF8', onRest: '#072A3D' },
  },
  violet: {
    get label() {
      return t('theme.names.violet')
    },
    isLight: false,
    colors: { bg: '#13111C', surface: '#1E1A2B', surface2: '#282338', border: '#342D48', text: '#F5F3FF', muted: '#A59FC0', accent: '#A78BFA', onAccent: '#1E1040', rest: '#FBBF24', onRest: '#3A2A03' },
  },
  gold: {
    get label() {
      return t('theme.names.gold')
    },
    isLight: false,
    colors: { bg: '#141414', surface: '#1F1F1F', surface2: '#2A2A2A', border: '#333333', text: '#FAFAFA', muted: '#A3A3A3', accent: '#FACC15', onAccent: '#2A2100', rest: '#38BDF8', onRest: '#072A3D' },
  },
  teal: {
    get label() {
      return t('theme.names.teal')
    },
    isLight: false,
    colors: { bg: '#0F1A1C', surface: '#182629', surface2: '#213235', border: '#2B4044', text: '#ECFEFF', muted: '#94B5B8', accent: '#2DD4BF', onAccent: '#042F2B', rest: '#FB923C', onRest: '#431407' },
  },
  'sage-light': {
    get label() {
      return t('theme.names.sageLight')
    },
    isLight: true,
    colors: { bg: '#F6F7F3', surface: '#FFFFFF', surface2: '#EEF0EA', border: '#DADDD4', text: '#1A1C18', muted: '#5F6559', accent: '#15803D', onAccent: '#FFFFFF', rest: '#1D4ED8', onRest: '#FFFFFF' },
  },
  'cute-pink': {
    get label() {
      return t('theme.names.cutePink')
    },
    isLight: true,
    colors: { bg: '#FFF4F7', surface: '#FFFFFF', surface2: '#FEEAF0', border: '#F6CDDB', text: '#3B1A2A', muted: '#7A5565', accent: '#BD2861', onAccent: '#FFFFFF', rest: '#6D4AD6', onRest: '#FFFFFF' },
  },
  barbie: {
    get label() {
      return t('theme.names.barbie')
    },
    isLight: false,
    colors: { bg: '#2B0820', surface: '#3E0E30', surface2: '#521543', border: '#75265E', text: '#FFF0F7', muted: '#EBADCF', accent: '#FF62B1', onAccent: '#3D0022', rest: '#5EEAD4', onRest: '#04302B' },
  },
}

export function isThemeName(value: unknown): value is ThemeName {
  return typeof value === 'string' && Object.hasOwn(THEMES, value)
}
