import { BottomSheet } from '@/components/BottomSheet'
import { JOG_WARMUP_SECONDS } from '@/exercises/default-templates'
import { t } from '@/i18n/translate'

const OPTION_CLASS = 'flex min-h-14 w-full flex-col justify-center rounded-xl border border-border bg-card px-4 py-2 text-left active:bg-secondary'

interface WarmupDialogProps {
  onJog: () => void
  onOtherCardio: () => void
  onSkip: () => void
  onCancel: () => void
}

/** Asks how to warm up before a workout starts. Pull the sheet down or tap outside it to go back. */
export default function WarmupDialog({ onJog, onOtherCardio, onSkip, onCancel }: WarmupDialogProps) {
  return (
    <BottomSheet labelledBy="warmup-title" onClose={onCancel}>
      <h2 id="warmup-title" className="text-xl font-bold">
        {t('session.warmup.title')}
      </h2>
      <button type="button" onClick={onJog} className={`${OPTION_CLASS} border-primary`}>
        <span className="font-medium">{t('session.warmup.jog', { minutes: JOG_WARMUP_SECONDS / 60 })}</span>
        <span className="text-sm text-primary">{t('session.warmup.recommended')}</span>
      </button>
      <button type="button" onClick={onOtherCardio} className={OPTION_CLASS}>
        <span className="font-medium">{t('session.warmup.otherCardio')}</span>
        <span className="text-sm text-muted-foreground">{t('session.warmup.otherCardioHint')}</span>
      </button>
      <button type="button" onClick={onSkip} className="min-h-11 text-sm text-muted-foreground underline">
        {t('session.warmup.skip')}
      </button>
    </BottomSheet>
  )
}
