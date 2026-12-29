import { useId, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface SwitchRowProps {
  label: string
  description?: ReactNode
  isOn: boolean
  isDisabled?: boolean
  onChange: (isOn: boolean) => void
}

/** A labelled on/off switch row for settings. */
export function SwitchRow({ label, description, isOn, isDisabled = false, onChange }: SwitchRowProps) {
  const labelId = useId()
  const descriptionId = useId()
  return (
    <div className="flex min-h-11 items-center justify-between gap-4">
      <span className="flex flex-col gap-0.5">
        <span id={labelId}>{label}</span>
        {description && (
          <span id={descriptionId} className="text-sm text-muted-foreground">
            {description}
          </span>
        )}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={isOn}
        aria-labelledby={labelId}
        aria-describedby={description ? descriptionId : undefined}
        disabled={isDisabled}
        onClick={() => onChange(!isOn)}
        className={cn(
          // The pseudo-element stretches the touch area to 48px tall without changing how the switch looks.
          "relative inline-flex h-8 w-14 shrink-0 items-center rounded-full border-2 border-transparent transition-colors duration-150 before:absolute before:-inset-x-1 before:-inset-y-2 before:content-['']",
          'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-50',
          isOn ? 'bg-primary' : 'bg-muted-foreground/40',
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            'size-7 rounded-full bg-background shadow-sm transition-transform duration-150',
            isOn ? 'translate-x-6' : 'translate-x-0',
          )}
        />
      </button>
    </div>
  )
}
