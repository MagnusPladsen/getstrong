import { getLocale } from './locale-store'
import { INTL_LOCALE, type Locale } from './locales'
import { en, type Messages } from './messages/en'
import { nb } from './messages/nb'
import { pl } from './messages/pl'
import type { Leaf, MessageKey, MessageParams, PluralForms, Widen } from './types'

export type TranslationKey = MessageKey<Messages>

const CATALOGS: Readonly<Record<Locale, Widen<Messages>>> = { en, nb, pl }

function lookup(catalog: unknown, key: string): Leaf | undefined {
  let node: unknown = catalog
  for (const part of key.split('.')) {
    if (typeof node !== 'object' || node === null) return undefined
    node = (node as Record<string, unknown>)[part]
  }
  return typeof node === 'string' || (typeof node === 'object' && node !== null && 'other' in node) ? (node as Leaf) : undefined
}

/** Intl objects are slow to build and `t` runs hundreds of times per screen, so each language gets one of each. */
const pluralRules = new Map<Locale, Intl.PluralRules>()
const numberFormats = new Map<Locale, Intl.NumberFormat>()

function pluralRulesFor(locale: Locale): Intl.PluralRules {
  let rules = pluralRules.get(locale)
  if (!rules) {
    rules = new Intl.PluralRules(INTL_LOCALE[locale])
    pluralRules.set(locale, rules)
  }
  return rules
}

function numberFormatFor(locale: Locale): Intl.NumberFormat {
  let format = numberFormats.get(locale)
  if (!format) {
    format = new Intl.NumberFormat(INTL_LOCALE[locale])
    numberFormats.set(locale, format)
  }
  return format
}

function pickPlural(forms: PluralForms, count: number, locale: Locale): string {
  const category = pluralRulesFor(locale).select(count) as keyof PluralForms
  return forms[category] ?? forms.other
}

function interpolate(text: string, params: MessageParams | undefined, locale: Locale): string {
  if (!params) return text
  return text.replace(/\{(\w+)\}/g, (match, name: string) => {
    const value = params[name]
    if (value === undefined) return match
    return typeof value === 'number' ? numberFormatFor(locale).format(value) : value
  })
}

/** Text for `key` in the active language, falling back to English. Plural messages need a `count` param. */
export function t(key: TranslationKey, params?: MessageParams): string {
  const locale = getLocale()
  const leaf = lookup(CATALOGS[locale], key) ?? lookup(CATALOGS.en, key)
  if (leaf === undefined) return key
  const text = typeof leaf === 'string' ? leaf : pickPlural(leaf, Number(params?.count ?? 0), locale)
  return interpolate(text, params, locale)
}

/** The Intl tag for the active language, for `toLocaleString`, `Intl.DateTimeFormat` and friends. */
export function intlLocale(): string {
  return INTL_LOCALE[getLocale()]
}

/**
 * The whole message catalog for the active language, for maps keyed by data ids
 * (achievement ids, default template ids). Fall back to English with `messagesIn('en')` when a key is missing.
 */
export function messages(): Widen<Messages> {
  return CATALOGS[getLocale()]
}

export function messagesIn(locale: Locale): Widen<Messages> {
  return CATALOGS[locale]
}

/** Fills `{name}` placeholders and picks plural forms for text read from `messages()`. */
export function format(text: Leaf, params?: MessageParams): string {
  const locale = getLocale()
  const chosen = typeof text === 'string' ? text : pickPlural(text, Number(params?.count ?? 0), locale)
  return interpolate(chosen, params, locale)
}
