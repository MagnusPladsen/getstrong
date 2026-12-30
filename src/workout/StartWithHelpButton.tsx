import { ChevronRight, Signpost } from 'lucide-react'
import { t } from '@/i18n/translate'
import { cn } from '@/lib/utils'

interface StartWithHelpButtonProps {
  onOpen: () => void
  className?: string
}

/** The way into Start with help: tinted and outlined, so it is easy to see but sits under the filled main button. */
export function StartWithHelpButton({ onOpen, className }: StartWithHelpButtonProps) {
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      aria-label={t('workout.start.help')}
      onClick={onOpen}
      className={cn('flex min-h-16 items-center gap-3 rounded-xl border-2 border-primary/60 bg-primary/10 py-2 pl-3 pr-2 text-left active:bg-primary/20', className)}
    >
      <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/20 text-primary">
        <Signpost className="size-5" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="font-bold">{t('workout.start.help')}</span>
        <span className="text-sm leading-snug text-muted-foreground">{t('workout.start.helpHint')}</span>
      </span>
      <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
    </button>
  )
}
