import { t, type TranslationKey } from '@/i18n/translate'
import type { Messages } from '@/i18n/messages/en'
import { hashString } from './quotes'

type FunFacts = Messages['motivation']['funFacts']

interface Comparison {
  /** How much one of the thing weighs (kg) or lasts (minutes). */
  amount: number
  key: TranslationKey
}

const MIN_COUNT = 1.5
const MAX_COUNT = 999

function weight(key: keyof FunFacts['weight'], kg: number): Comparison {
  return { amount: kg, key: `motivation.funFacts.weight.${key}` }
}

function time(key: keyof FunFacts['time'], minutes: number): Comparison {
  return { amount: minutes, key: `motivation.funFacts.time.${key}` }
}

export const WEIGHT_COMPARISONS: readonly Comparison[] = [
  weight('elephants', 6000),
  weight('houseCats', 4.5),
  weight('grandPianos', 480),
  weight('polarBears', 450),
  weight('giraffes', 800),
  weight('hippos', 1500),
  weight('trex', 8000),
  weight('schoolBuses', 11_000),
  weight('cars', 1300),
  weight('cows', 700),
  weight('horses', 500),
  weight('grizzlies', 270),
  weight('gorillas', 160),
  weight('goldenRetrievers', 30),
  weight('penguins', 30),
  weight('fridges', 90),
  weight('washingMachines', 70),
  weight('watermelons', 9),
  weight('bowlingBalls', 7),
  weight('sumoWrestlers', 150),
  weight('vendingMachines', 300),
  weight('motorcycles', 200),
  weight('planes', 41_000),
  weight('blueWhales', 150_000),
  weight('orcas', 4000),
  weight('rhinos', 2300),
  weight('sharks', 1100),
  weight('bison', 900),
  weight('camels', 600),
  weight('kangaroos', 85),
  weight('pandas', 100),
  weight('lions', 190),
  weight('tanks', 62_000),
  weight('fireEngines', 18_000),
  weight('smartphones', 0.15),
  weight('tyres', 25),
]

export const TIME_COMPARISONS: readonly Comparison[] = [
  time('sitcomEpisodes', 22),
  time('popSongs', 3.5),
  time('footballMatches', 90),
  time('boiledEggs', 4),
  time('powerNaps', 8),
]

/** One decimal under ten, whole numbers above, so the plural form matches the number shown. */
function roundCount(count: number): number {
  return count < 10 ? Math.round(count * 10) / 10 : Math.round(count)
}

function pickLine(seed: string, items: readonly Comparison[], total: number): string | undefined {
  const countOf = (item: Comparison) => total / item.amount
  const fitting = items.filter((item) => countOf(item) >= MIN_COUNT && countOf(item) <= MAX_COUNT)
  const pool = fitting.length > 0 ? fitting : items.filter((item) => countOf(item) >= MIN_COUNT)
  if (pool.length === 0) return undefined
  const item = pool[hashString(seed) % pool.length]
  return t(item.key, { count: roundCount(countOf(item)) })
}

export function pickFunFact(seed: string, volumeKg: number, minutes: number): string | undefined {
  if (volumeKg > 0) return pickLine(seed, WEIGHT_COMPARISONS, volumeKg)
  if (minutes <= 0) return undefined
  return pickLine(seed, TIME_COMPARISONS, minutes)
}
