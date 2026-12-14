import { useLiveQuery } from 'dexie-react-hooks'
import { Minus, Plus, X } from 'lucide-react'
import { useState } from 'react'
import { db } from '@/db/db'
import { intlLocale, t } from '@/i18n/translate'
import type { WeightUnit } from '@/lib/units'
import { getSetting, setSetting } from '@/settings/settings-repo'
import { BARS, calculatePlates, PLATES, WEIGHT_STEP } from './plates'

const BAR_WEIGHT_KEY = 'barWeight'
const DEFAULT_BAR_WEIGHT: Record<WeightUnit, number> = { kg: 20, lb: 45 }

const PLATE_STYLES = [
  { color: 'bg-plate-red', height: 'h-28' },
  { color: 'bg-plate-blue', height: 'h-28' },
  { color: 'bg-plate-yellow', height: 'h-24' },
  { color: 'bg-plate-green', height: 'h-20' },
  { color: 'bg-plate-white', height: 'h-16' },
  { color: 'bg-plate-black border border-border', height: 'h-12' },
  { color: 'bg-plate-silver', height: 'h-10' },
]

function plateStyle(plate: number, unit: WeightUnit) {
  const offset = unit === 'lb' ? 1 : 0
  return PLATE_STYLES[PLATES[unit].indexOf(plate) + offset]
}

function formatNumber(value: number): string {
  return new Intl.NumberFormat(intlLocale(), { maximumFractionDigits: 2 }).format(value)
}

function BarDiagram({ perSide, unit }: { perSide: number[]; unit: WeightUnit }) {
  return (
    <div aria-hidden="true" className="flex h-32 items-center justify-center">
      <div className="h-3 w-16 rounded-l-full bg-plate-silver" />
      <div className="h-6 w-2 bg-plate-silver" />
      {perSide.map((plate, index) => {
        const style = plateStyle(plate, unit)
        return <div key={`${index}-${plate}`} className={`${style.color} ${style.height} mx-px w-4 rounded-sm`} />
      })}
      <div className="h-3 w-8 rounded-r-full bg-plate-silver" />
    </div>
  )
}

interface PlateSheetProps {
  initialWeight: number
  unit: WeightUnit
  onClose: () => void
}

export default function PlateSheet({ initialWeight, unit, onClose }: PlateSheetProps) {
  const barWeights = useLiveQuery(() => getSetting(db, BAR_WEIGHT_KEY, DEFAULT_BAR_WEIGHT), [])
  const bar = (barWeights ?? DEFAULT_BAR_WEIGHT)[unit]
  const [target, setTarget] = useState(Math.max(initialWeight, bar))
  const load = calculatePlates(target, bar, PLATES[unit])
  const step = WEIGHT_STEP[unit]

  function selectBar(weight: number) {
    void setSetting(db, BAR_WEIGHT_KEY, {
      ...(barWeights ?? DEFAULT_BAR_WEIGHT),
      [unit]: weight,
    })
  }

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-black/60 p-4 lg:items-center"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="plates-title"
        className="flex w-full max-w-md flex-col gap-4 rounded-2xl border border-border bg-background p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]"
      >
        <header className="flex items-center justify-between">
          <h2 id="plates-title" className="text-xl font-bold">
            {t('plates.title')}
          </h2>
          <button
            type="button"
            aria-label={t('plates.close')}
            onClick={onClose}
            className="flex size-11 items-center justify-center rounded-full"
          >
            <X aria-hidden="true" className="size-5" />
          </button>
        </header>
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            aria-label={t('plates.less')}
            onClick={() => setTarget((value) => Math.max(bar, value - step))}
            className="flex size-12 items-center justify-center rounded-full bg-muted"
          >
            <Minus aria-hidden="true" className="size-5" />
          </button>
          <p aria-live="polite" className="text-3xl font-bold tabular-nums">
            {formatNumber(target)} <span className="text-lg text-muted-foreground">{unit}</span>
          </p>
          <button
            type="button"
            aria-label={t('plates.more')}
            onClick={() => setTarget((value) => value + step)}
            className="flex size-12 items-center justify-center rounded-full bg-muted"
          >
            <Plus aria-hidden="true" className="size-5" />
          </button>
        </div>
        <BarDiagram perSide={load.perSide} unit={unit} />
        <p className="text-center font-medium">
          {load.perSide.length === 0 ? t('plates.emptyBar') : t('plates.eachSide', { plates: load.perSide.map(formatNumber).join(' + '), unit })}
        </p>
        {load.remainder !== 0 && (
          <p className="text-center text-sm text-muted-foreground">
            {t('plates.closest', { weight: formatNumber(load.loadedWeight), unit })}
          </p>
        )}
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-sm text-muted-foreground">{t('plates.bar')}</legend>
          <div className="grid grid-cols-3 gap-2">
            {BARS[unit].map((weight) => (
              <button
                key={weight}
                type="button"
                aria-pressed={weight === bar}
                onClick={() => selectBar(weight)}
                className={`min-h-11 rounded-lg border font-medium ${weight === bar ? 'border-primary text-primary' : 'border-border'}`}
              >
                {formatNumber(weight)} {unit}
              </button>
            ))}
          </div>
        </fieldset>
      </div>
    </div>
  )
}
