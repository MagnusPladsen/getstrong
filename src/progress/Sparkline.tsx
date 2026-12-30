const WIDTH = 64
const HEIGHT = 24
const PAD = 3

/** A tiny trend line with a dot on the newest value. Decorative: the numbers next to it say the same. */
export function Sparkline({ values, className }: { values: number[]; className?: string }) {
  if (values.length < 2) return <span aria-hidden="true" className={className} style={{ width: WIDTH, height: HEIGHT }} />
  const min = Math.min(...values)
  const max = Math.max(...values)
  const xOf = (index: number) => PAD + (index / (values.length - 1)) * (WIDTH - 2 * PAD)
  const yOf = (value: number) => (max === min ? HEIGHT / 2 : HEIGHT - PAD - ((value - min) / (max - min)) * (HEIGHT - 2 * PAD))
  const path = values.map((value, index) => `${index === 0 ? 'M' : 'L'}${xOf(index).toFixed(1)},${yOf(value).toFixed(1)}`).join(' ')
  return (
    <svg aria-hidden="true" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} width={WIDTH} height={HEIGHT} className={className}>
      <path d={path} fill="none" className="stroke-primary" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={xOf(values.length - 1)} cy={yOf(values[values.length - 1])} r={2.5} className="fill-primary" />
    </svg>
  )
}
