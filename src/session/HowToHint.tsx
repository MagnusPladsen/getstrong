import { CirclePlay, X } from 'lucide-react'
import { useSyncExternalStore } from 'react'
import { hasSeenHowTo, markHowToSeen, subscribeHowToSeen } from '@/exercises/how-to-seen'
import { t } from '@/i18n/translate'

/** One line under the first exercise that points to the how-to chip. It goes away on a tap or once the sheet has been opened. */
export function HowToHint() {
  const hasSeen = useSyncExternalStore(subscribeHowToSeen, hasSeenHowTo)
  if (hasSeen) return null
  // The hint names the chip by the words on it, which are shorter on a narrow phone.
  const longText = t('session.howToHint.text', { label: t('exercises.info.tabHowTo') })
  const shortText = t('session.howToHint.text', { label: t('exercises.info.howTo') })
  return (
    <button
      type="button"
      aria-label={t('session.howToHint.dismiss', { hint: longText })}
      onClick={markHowToSeen}
      className="-mt-1 flex min-h-11 items-center gap-2 rounded-xl border border-primary/40 bg-primary/10 py-1.5 pr-1 pl-3 text-left text-sm"
    >
      <CirclePlay aria-hidden="true" className="size-4 shrink-0" />
      <span className="min-w-0 flex-1 min-[360px]:hidden">{shortText}</span>
      <span className="min-w-0 flex-1 max-[359px]:hidden">{longText}</span>
      <span aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center text-muted-foreground">
        <X className="size-4" />
      </span>
    </button>
  )
}
