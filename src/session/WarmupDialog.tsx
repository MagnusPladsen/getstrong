import { JOG_WARMUP_SECONDS } from '@/exercises/default-templates'

const OPTION_CLASS = 'flex min-h-14 w-full flex-col justify-center rounded-xl border border-border bg-card px-4 py-2 text-left'

interface WarmupDialogProps {
  onJog: () => void
  onOtherCardio: () => void
  onSkip: () => void
  onCancel: () => void
}

export default function WarmupDialog({ onJog, onOtherCardio, onSkip, onCancel }: WarmupDialogProps) {
  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-black/60 p-4 lg:items-center"
      onClick={(event) => {
        if (event.target === event.currentTarget) onCancel()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="warmup-title"
        className="flex w-full max-w-md flex-col gap-3 rounded-2xl border border-border bg-background p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]"
      >
        <h2 id="warmup-title" className="text-xl font-bold">
          How do you want to warm up?
        </h2>
        <button type="button" onClick={onJog} className={`${OPTION_CLASS} border-primary`}>
          <span className="font-medium">{JOG_WARMUP_SECONDS / 60} min jog</span>
          <span className="text-sm text-primary">Recommended</span>
        </button>
        <button type="button" onClick={onOtherCardio} className={OPTION_CLASS}>
          <span className="font-medium">Other cardio</span>
          <span className="text-sm text-muted-foreground">Bike, rower, stairs and more</span>
        </button>
        <button type="button" onClick={onSkip} className="min-h-11 text-sm text-muted-foreground underline">
          Skip warm-up
        </button>
      </div>
    </div>
  )
}
