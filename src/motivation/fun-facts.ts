import { hashString } from './quotes'

interface WeightComparison {
  kg: number
  line: (count: string) => string
}

interface TimeComparison {
  minutes: number
  line: (count: string) => string
}

const MIN_COUNT = 1.5
const MAX_COUNT = 999

export const WEIGHT_COMPARISONS: readonly WeightComparison[] = [
  { kg: 6000, line: (n) => `You lifted ${n} elephants. The zoo would like them back.` },
  { kg: 4.5, line: (n) => `That's ${n} house cats. None of them consented.` },
  { kg: 480, line: (n) => `You moved ${n} grand pianos. Movers fear you now.` },
  { kg: 450, line: (n) => `${n} polar bears worth of iron. Cold-blooded.` },
  { kg: 800, line: (n) => `That's ${n} giraffes. Necks and all.` },
  { kg: 1500, line: (n) => `You lifted ${n} hippos. Hungry, hungry gains.` },
  { kg: 8000, line: (n) => `${n} T-rexes. Tiny arms could never.` },
  { kg: 11000, line: (n) => `You lifted ${n} school buses. Class dismissed.` },
  { kg: 1300, line: (n) => `That's ${n} family cars. Parking not included.` },
  { kg: 700, line: (n) => `${n} cows lifted. Udderly impressive.` },
  { kg: 500, line: (n) => `You hoisted ${n} horses. Neigh problem.` },
  { kg: 270, line: (n) => `That's ${n} grizzly bears. Bear-ly broke a sweat.` },
  { kg: 160, line: (n) => `${n} gorillas lifted. Respect from the jungle.` },
  { kg: 30, line: (n) => `You lifted ${n} golden retrievers. All good boys.` },
  { kg: 30, line: (n) => `That's ${n} emperor penguins. Very formal gains.` },
  { kg: 90, line: (n) => `You moved ${n} fridges. Still no snacks in them.` },
  { kg: 70, line: (n) => `${n} washing machines. Your spin cycle is strong.` },
  { kg: 9, line: (n) => `That's ${n} watermelons. Smashing work.` },
  { kg: 7, line: (n) => `You lifted ${n} bowling balls. Strike!` },
  { kg: 150, line: (n) => `${n} sumo wrestlers. They bowed.` },
  { kg: 300, line: (n) => `You lifted ${n} vending machines. Snack attack.` },
  { kg: 200, line: (n) => `That's ${n} motorcycles. Vroom vroom.` },
  { kg: 41000, line: (n) => `You lifted ${n} Boeing 737s. Cleared for take-off.` },
  { kg: 150000, line: (n) => `${n} blue whales. Biggest lift in the ocean.` },
  { kg: 4000, line: (n) => `That's ${n} orcas. Killer workout.` },
  { kg: 2300, line: (n) => `You lifted ${n} rhinos. Horn-ourable effort.` },
  { kg: 1100, line: (n) => `${n} great white sharks. Jaws dropped.` },
  { kg: 900, line: (n) => `That's ${n} bison. Stampede of strength.` },
  { kg: 600, line: (n) => `You carried ${n} camels. Over the hump.` },
  { kg: 85, line: (n) => `${n} kangaroos. Hop to it.` },
  { kg: 100, line: (n) => `That's ${n} giant pandas. Bamboo-zling.` },
  { kg: 190, line: (n) => `You lifted ${n} lions. King of the gym.` },
  { kg: 220, line: (n) => `${n} tigers. Eye of the tiger, literally.` },
  { kg: 500, line: (n) => `That's ${n} crocodiles. See you later.` },
  { kg: 120, line: (n) => `You lifted ${n} ostriches. No heads in the sand.` },
  { kg: 1200, line: (n) => `${n} record-size pumpkins. Gourd-geous.` },
  { kg: 62000, line: (n) => `You lifted ${n} battle tanks. Built different.` },
  { kg: 18000, line: (n) => `That's ${n} fire trucks. You're on fire.` },
  { kg: 12000, line: (n) => `${n} double-decker buses. Mind the gap.` },
  { kg: 2, line: (n) => `That's ${n} chihuahuas. Tiny, but they add up.` },
  { kg: 0.15, line: (n) => `You lifted ${n} smartphones. Still no signal.` },
  { kg: 25, line: (n) => `${n} car tyres. Wheely good.` },
]

export const TIME_COMPARISONS: readonly TimeComparison[] = [
  { minutes: 22, line: (n) => `You trained for ${n} sitcom episodes. Better than the couch.` },
  { minutes: 3.5, line: (n) => `That's ${n} pop songs of pure effort.` },
  { minutes: 90, line: (n) => `${n} football matches long. No extra time needed.` },
  { minutes: 4, line: (n) => `You trained for ${n} boiled eggs. Perfectly cooked.` },
  { minutes: 8, line: (n) => `That's ${n} power naps you didn't take.` },
]

function formatCount(count: number): string {
  return new Intl.NumberFormat(undefined, { maximumFractionDigits: count < 10 ? 1 : 0 }).format(count)
}

function pickLine<Item extends { line: (count: string) => string }>(
  seed: string,
  items: readonly Item[],
  amountOf: (item: Item) => number,
  total: number,
): string | undefined {
  const countOf = (item: Item) => total / amountOf(item)
  const fitting = items.filter((item) => countOf(item) >= MIN_COUNT && countOf(item) <= MAX_COUNT)
  const pool = fitting.length > 0 ? fitting : items.filter((item) => countOf(item) >= MIN_COUNT)
  if (pool.length === 0) return undefined
  const item = pool[hashString(seed) % pool.length]
  return item.line(formatCount(countOf(item)))
}

export function pickFunFact(seed: string, volumeKg: number, minutes: number): string | undefined {
  if (volumeKg > 0) return pickLine(seed, WEIGHT_COMPARISONS, (comparison) => comparison.kg, volumeKg)
  if (minutes <= 0) return undefined
  return pickLine(seed, TIME_COMPARISONS, (comparison) => comparison.minutes, minutes)
}
