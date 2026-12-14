import { messages, messagesIn } from '@/i18n/translate'

type QuoteKey = keyof ReturnType<typeof messagesIn>['motivation']['quotes']

/** Quote ids in a fixed order, so the same seed picks the same quote in every language. */
export function quoteKeys(): QuoteKey[] {
  return Object.keys(messagesIn('en').motivation.quotes) as QuoteKey[]
}

export function hashString(value: string): number {
  let hash = 0
  for (const character of value) hash = (hash * 31 + character.charCodeAt(0)) >>> 0
  return hash
}

export function pickQuote(seed: string): string {
  const keys = quoteKeys()
  return messages().motivation.quotes[keys[hashString(seed) % keys.length]]
}
