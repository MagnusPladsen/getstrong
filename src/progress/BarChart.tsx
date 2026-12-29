import { useChartInspect } from '@/gestures/use-chart-inspect'
import { t } from '@/i18n/translate'

export interface Bar {
  key: string
  label: string
  value: number
}

interface BarChartProps {
  bars: Bar[]
  label: string
  formatValue: (value: number) => string
}

const WIDTH = 320
const HEIGHT = 140
const PAD_TOP = 16
const PAD_BOTTOM = 18
const GAP = 3

/** Bars over time. Tap one to read its value, then drag sideways to move along the bars. */
export function BarChart({ bars, label, formatValue }: BarChartProps) {
  const highestValue = Math.max(0, ...bars.map((bar) => bar.value))
  const maxValue = Math.max(1, highestValue)
  const barWidth = (WIDTH - GAP * (bars.length - 1)) / bars.length
  const plotHeight = HEIGHT - PAD_TOP - PAD_BOTTOM
  const latest = bars.at(-1)
  const { activeIndex, chartProps } = useChartInspect(bars.map((_, index) => (index * (barWidth + GAP) + barWidth / 2) / WIDTH))
  const activeBar = activeIndex === undefined ? undefined : bars[activeIndex]
  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      role="img"
      aria-label={t('progress.chart.barSummary', { label, highest: formatValue(highestValue), latest: formatValue(latest?.value ?? 0) })}
      className="w-full select-none"
      {...chartProps}
    >
      <line x1={0} x2={WIDTH} y1={PAD_TOP} y2={PAD_TOP} className="stroke-border" strokeDasharray="4 4" />
      {activeBar ? (
        <text x={WIDTH} y={PAD_TOP - 4} textAnchor="end" aria-live="polite" className="fill-foreground text-[11px] font-semibold">
          {activeBar.label} · {formatValue(activeBar.value)}
        </text>
      ) : (
        <text x={WIDTH} y={PAD_TOP - 4} textAnchor="end" className="fill-muted-foreground text-[10px]">
          {formatValue(highestValue)}
        </text>
      )}
      {bars.map((bar, index) => {
        const height = (bar.value / maxValue) * plotHeight
        const isHighlighted = activeIndex === undefined ? index === bars.length - 1 : index === activeIndex
        return (
          <rect
            key={bar.key}
            x={index * (barWidth + GAP)}
            y={HEIGHT - PAD_BOTTOM - height}
            width={barWidth}
            height={Math.max(height, bar.value > 0 ? 2 : 0)}
            rx={Math.min(3, barWidth / 3)}
            className={isHighlighted ? 'fill-primary' : 'fill-primary/45'}
          />
        )
      })}
      <line x1={0} x2={WIDTH} y1={HEIGHT - PAD_BOTTOM} y2={HEIGHT - PAD_BOTTOM} className="stroke-border" />
      <text x={0} y={HEIGHT - 4} className="fill-muted-foreground text-[10px]">{bars[0]?.label}</text>
      <text x={WIDTH} y={HEIGHT - 4} textAnchor="end" className="fill-muted-foreground text-[10px]">{latest?.label}</text>
    </svg>
  )
}
