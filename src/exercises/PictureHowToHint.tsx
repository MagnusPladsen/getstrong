import { X } from 'lucide-react'
import { useSyncExternalStore } from 'react'
import { t } from '@/i18n/translate'
import { hasSeenPictureHint, markPictureHintSeen, subscribePictureHintSeen } from './picture-hint-seen'

/** One line above an exercise list that says a picture opens the how-to sheet. It goes away on a tap or once a picture has been tapped. */
export function PictureHowToHint() {
  const hasSeen = useSyncExternalStore(subscribePictureHintSeen, hasSeenPictureHint)
  if (hasSeen) return null
  const text = t('exercises.pictureHint.text')
  return (
    <button
      type="button"
      data-picture-hint
      aria-label={t('exercises.pictureHint.dismiss', { hint: text })}
      onClick={markPictureHintSeen}
      className="flex min-h-11 shrink-0 items-center gap-2.5 rounded-xl border border-primary/40 bg-primary/10 py-1.5 pr-1 pl-3 text-left text-sm"
    >
      <span aria-hidden="true" className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
        <span className="text-[0.75rem] leading-none font-bold">?</span>
      </span>
      <span className="min-w-0 flex-1">{text}</span>
      <span aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center text-muted-foreground">
        <X className="size-4" />
      </span>
    </button>
  )
}
