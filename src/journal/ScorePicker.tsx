import type { JournalScore } from '@/db/types'
import { t } from '@/i18n/translate'
import { cn } from '@/lib/utils'

const SCORES: JournalScore[] = [1, 2, 3, 4, 5]

interface ScorePickerProps {
  label: string
  lowLabel: string
  highLabel: string
  value: JournalScore | undefined
  onChange: (value: JournalScore | undefined) => void
}

export function ScorePicker({ label, lowLabel, highLabel, value, onChange }: ScorePickerProps) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 font-medium">{label}</legend>
      <div className="flex gap-2">
        {SCORES.map((score) => (
          <button
            key={score}
            type="button"
            aria-pressed={value === score}
            aria-label={t('journal.entry.scoreLabel', { label, score })}
            onClick={() => onChange(value === score ? undefined : score)}
            className={cn(
              'min-h-11 flex-1 rounded-xl border font-semibold',
              value === score ? 'border-primary bg-primary text-primary-foreground' : 'border-border',
            )}
          >
            {score}
          </button>
        ))}
      </div>
      <div className="flex justify-between text-xs text-muted-foreground">
        <span>{lowLabel}</span>
        <span>{highLabel}</span>
      </div>
    </fieldset>
  )
}
