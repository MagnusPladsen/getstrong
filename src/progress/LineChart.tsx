import { useChartInspect } from '@/gestures/use-chart-inspect'
import { t } from '@/i18n/translate'
import type { ProgressPoint } from './progress-data'
import { dateFormat } from './intl-cache'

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
const ACTIVE_DOT_RADIUS = 6

function scale(value: number, min: number, max: number, from: number, to: number): number {
  if (max === min) return (from + to) / 2
  return from + ((value - min) / (max - min)) * (to - from)
}

/** A trend line. Tap it to read one point, then drag sideways to move along the line. */
export function LineChart({ points, label, formatValue, highLabel = t('progress.chart.best') }: LineChartProps) {
  const dayFormat = dateFormat({ day: 'numeric', month: 'short' })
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
  const { activeIndex, chartProps } = useChartInspect(coordinates.map(({ x }) => x / WIDTH))
  const active = activeIndex === undefined ? undefined : { point: points[activeIndex], ...coordinates[activeIndex] }

  return (
    <figure className="flex flex-col gap-1">
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role="img"
        aria-label={t('progress.chart.lineSummary', { label, first: formatValue(first.value), last: formatValue(last.value) })}
        className="w-full select-none"
        {...chartProps}
      >
        <line x1={PAD_X} x2={WIDTH - PAD_X} y1={PAD_TOP} y2={PAD_TOP} className="stroke-border" strokeDasharray="4 4" />
        <line x1={PAD_X} x2={WIDTH - PAD_X} y1={HEIGHT - PAD_BOTTOM} y2={HEIGHT - PAD_BOTTOM} className="stroke-border" />
        <path d={path} fill="none" className="stroke-primary" strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        {active && <line x1={active.x} x2={active.x} y1={PAD_TOP} y2={HEIGHT - PAD_BOTTOM} className="stroke-foreground/40" />}
        {coordinates.map(({ x, y }, index) => (
          <circle key={`${points[index].date}-${index}`} cx={x} cy={y} r={3.5} className="fill-primary" />
        ))}
        {active && <circle cx={active.x} cy={active.y} r={ACTIVE_DOT_RADIUS} className="fill-primary stroke-background" strokeWidth={2} />}
        <text x={PAD_X} y={HEIGHT - 4} className="fill-muted-foreground text-[10px]">
          {dayFormat.format(first.date)}
        </text>
        <text x={WIDTH - PAD_X} y={HEIGHT - 4} textAnchor="end" className="fill-muted-foreground text-[10px]">
          {dayFormat.format(last.date)}
        </text>
      </svg>
      {active ? (
        <figcaption aria-live="polite" className="flex justify-between text-sm font-semibold">
          <span>{dayFormat.format(active.point.date)}</span>
          <span>{formatValue(active.point.value)}</span>
        </figcaption>
      ) : (
        <figcaption className="flex justify-between text-sm text-muted-foreground">
          <span>
            {t('progress.chart.low')} {formatValue(minValue)}
          </span>
          <span>
            {highLabel} {formatValue(maxValue)}
          </span>
        </figcaption>
      )}
    </figure>
  )
}
