import { intlLocale, t } from '@/i18n/translate'
import type { ProgressPoint } from './progress-data'

interface LineChartProps {
  points: ProgressPoint[]
  label: string
  formatValue: (value: number) => string
  highLabel?: string
}

const WIDTH = 320
const HEIGHT = 160
const PAD_X = 8
const PAD_TOP = 12
const PAD_BOTTOM = 20

function scale(value: number, min: number, max: number, from: number, to: number): number {
  if (max === min) return (from + to) / 2
  return from + ((value - min) / (max - min)) * (to - from)
}

export function LineChart({ points, label, formatValue, highLabel = t('progress.chart.best') }: LineChartProps) {
  const dateFormat = new Intl.DateTimeFormat(intlLocale(), { day: 'numeric', month: 'short' })
  const values = points.map((point) => point.value)
  const minValue = Math.min(...values)
  const maxValue = Math.max(...values)
  const firstDate = points[0].date
  const lastDate = points[points.length - 1].date
  const coordinates = points.map((point) => ({
    x: scale(point.date, firstDate, lastDate, PAD_X, WIDTH - PAD_X),
    y: scale(point.value, minValue, maxValue, HEIGHT - PAD_BOTTOM, PAD_TOP),
  }))
  const path = coordinates.map(({ x, y }, index) => `${index === 0 ? 'M' : 'L'}${x},${y}`).join(' ')
  const first = points[0]
  const last = points[points.length - 1]

  return (
    <figure className="flex flex-col gap-1">
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role="img"
        aria-label={t('progress.chart.lineSummary', { label, first: formatValue(first.value), last: formatValue(last.value) })}
        className="w-full"
      >
        <line x1={PAD_X} x2={WIDTH - PAD_X} y1={PAD_TOP} y2={PAD_TOP} className="stroke-border" strokeDasharray="4 4" />
        <line x1={PAD_X} x2={WIDTH - PAD_X} y1={HEIGHT - PAD_BOTTOM} y2={HEIGHT - PAD_BOTTOM} className="stroke-border" />
        <path d={path} fill="none" className="stroke-primary" strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
        {coordinates.map(({ x, y }, index) => (
          <circle key={`${points[index].date}-${index}`} cx={x} cy={y} r={3.5} className="fill-primary" />
        ))}
        <text x={PAD_X} y={HEIGHT - 4} className="fill-muted-foreground text-[10px]">
          {dateFormat.format(first.date)}
        </text>
        <text x={WIDTH - PAD_X} y={HEIGHT - 4} textAnchor="end" className="fill-muted-foreground text-[10px]">
          {dateFormat.format(last.date)}
        </text>
      </svg>
      <figcaption className="flex justify-between text-sm text-muted-foreground">
        <span>
          {t('progress.chart.low')} {formatValue(minValue)}
        </span>
        <span>
          {highLabel} {formatValue(maxValue)}
        </span>
      </figcaption>
    </figure>
  )
}
