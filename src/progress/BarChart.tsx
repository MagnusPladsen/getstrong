import { useChartInspect } from '@/gestures/use-chart-inspect'
import { t } from '@/i18n/translate'

export interface Bar {
  key: string
  label: string
  value: number
  /** Greyed: a bar from the period before, shown only to compare against. */
  isMuted?: boolean
}

interface BarChartProps {
  bars: Bar[]
  label: string
  formatValue: (value: number) => string
  /** A target drawn as a dashed line across the bars, with its own label. */
  goal?: { value: number; label: string }
  /** Drawing height in chart units; the chart is 320 units wide. */
  height?: number
}

const WIDTH = 320
const DEFAULT_HEIGHT = 140
const PAD_TOP = 16
const PAD_BOTTOM = 18
const GAP = 3
const MAX_BAR_WIDTH = 44
/** A middle date label is only drawn this far (as a share of the width) from both ends, so labels never touch. */
const MIDDLE_LABEL_MARGIN = 0.28

function barClass(bar: Bar, isHighlighted: boolean): string {
  if (isHighlighted) return 'fill-primary'
  return bar.isMuted ? 'fill-muted-foreground/35' : 'fill-primary/55'
}

/** Bars over time. Tap one to read its value, then drag sideways to move along the bars. */
export function BarChart({ bars, label, formatValue, goal, height = DEFAULT_HEIGHT }: BarChartProps) {
  const highestValue = Math.max(0, ...bars.map((bar) => bar.value))
  const maxValue = Math.max(1, highestValue, goal?.value ?? 0)
  const slotWidth = (WIDTH + GAP) / bars.length
  const barWidth = Math.min(MAX_BAR_WIDTH, slotWidth - GAP)
  const centerOf = (index: number) => index * slotWidth + (slotWidth - GAP) / 2
  const plotHeight = height - PAD_TOP - PAD_BOTTOM
  const baseline = height - PAD_BOTTOM
  const latest = bars.at(-1)
  const { activeIndex, chartProps } = useChartInspect(bars.map((_, index) => centerOf(index) / WIDTH))
  const activeBar = activeIndex === undefined ? undefined : bars[activeIndex]
  const goalY = goal ? baseline - (goal.value / maxValue) * plotHeight : PAD_TOP
  const firstCurrent = bars.findIndex((bar) => !bar.isMuted)
  const middleRatio = firstCurrent > 0 ? centerOf(firstCurrent) / WIDTH : undefined
  const hasMiddleLabel = middleRatio !== undefined && middleRatio > MIDDLE_LABEL_MARGIN && middleRatio < 1 - MIDDLE_LABEL_MARGIN
  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${height}`}
      role="img"
      aria-label={t('progress.chart.barSummary', { label, highest: formatValue(highestValue), latest: formatValue(latest?.value ?? 0) })}
      className="w-full select-none"
      {...chartProps}
    >
      {activeBar ? (
        <text x={WIDTH} y={PAD_TOP - 4} textAnchor="end" aria-live="polite" className="fill-foreground text-[11px] font-semibold">
          {activeBar.label} · {formatValue(activeBar.value)}
        </text>
      ) : (
        !goal && (
          <text x={WIDTH} y={PAD_TOP - 4} textAnchor="end" className="fill-muted-foreground text-[10px]">
            {formatValue(highestValue)}
          </text>
        )
      )}
      {!goal && <line x1={0} x2={WIDTH} y1={PAD_TOP} y2={PAD_TOP} className="stroke-border" strokeDasharray="4 4" />}
      {bars.map((bar, index) => {
        const barHeight = (bar.value / maxValue) * plotHeight
        const isHighlighted = activeIndex === undefined ? index === bars.length - 1 : index === activeIndex
        return (
          <rect
            key={bar.key}
            x={centerOf(index) - barWidth / 2}
            y={baseline - barHeight}
            width={barWidth}
            height={Math.max(barHeight, bar.value > 0 ? 2 : 0)}
            rx={Math.min(3, barWidth / 3)}
            className={barClass(bar, isHighlighted)}
          />
        )
      })}
      {goal && (
        <>
          <line x1={0} x2={WIDTH} y1={goalY} y2={goalY} className="stroke-foreground/60" strokeDasharray="4 4" />
          {!activeBar && (
            <text x={WIDTH} y={goalY - 4} textAnchor="end" className="fill-muted-foreground text-[10px]">
              {goal.label}
            </text>
          )}
        </>
      )}
      <line x1={0} x2={WIDTH} y1={baseline} y2={baseline} className="stroke-border" />
      <text x={0} y={height - 4} className="fill-muted-foreground text-[10px]">{bars[0]?.label}</text>
      {hasMiddleLabel && (
        <text x={centerOf(firstCurrent)} y={height - 4} textAnchor="middle" className="fill-muted-foreground text-[10px]">
          {bars[firstCurrent].label}
        </text>
      )}
      <text x={WIDTH} y={height - 4} textAnchor="end" className="fill-muted-foreground text-[10px]">{latest?.label}</text>
    </svg>
  )
}
