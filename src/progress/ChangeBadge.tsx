import { ArrowDown, ArrowUp, Minus } from 'lucide-react'
import { t } from '@/i18n/translate'
import { cn } from '@/lib/utils'

interface ChangeBadgeProps {
  /** Positive is up, negative is down, zero is no change. */
  amount: number
  /** The signed change as text, for example "+2.5 kg" or "-4%". */
  text: string
  /** Bodyweight going up or down is not good or bad, so both directions look the same. */
  isNeutral?: boolean
  className?: string
}

/** A change with an arrow. Up is in the accent colour, down is grey, never red. */
export function ChangeBadge({ amount, text, isNeutral = false, className }: ChangeBadgeProps) {
  const Icon = amount > 0 ? ArrowUp : amount < 0 ? ArrowDown : Minus
  const isUp = amount > 0 && !isNeutral
  return (
    <span className={cn('inline-flex items-center gap-0.5 whitespace-nowrap tabular-nums', amount > 0 || isNeutral ? 'text-foreground' : 'text-muted-foreground', className)}>
      <Icon aria-hidden="true" className={cn('size-3.5 shrink-0', isUp ? 'text-primary' : 'text-muted-foreground')} strokeWidth={3} />
      {amount === 0 ? t('progress.compare.sameShort') : text}
    </span>
  )
}
