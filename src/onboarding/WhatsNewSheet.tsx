import { Link } from 'react-router'
import { BottomSheet } from '@/components/BottomSheet'
import { groupByRelease, type WhatsNewItem } from '@/home/whats-new'
import { t } from '@/i18n/translate'
import { markWhatsNewSeen } from './first-run-store'
import { WhatsNewList } from './WhatsNewList'

/**
 * A long list on launch is a wall of text; the rest is one tap away on the What's new page.
 * It holds the whole of the largest day so far (31 December 2026, both releases), for a phone that never saw the list.
 */
export const WHATS_NEW_SHEET_LIMIT = 22

interface WhatsNewSheetProps {
  /** Entries this device has not been shown yet, newest first. */
  items: readonly WhatsNewItem[]
}

/** Shown once after an update: what changed since last time. Closing it any way marks it as seen. */
export function WhatsNewSheet({ items }: WhatsNewSheetProps) {
  const releases = groupByRelease(items.slice(0, WHATS_NEW_SHEET_LIMIT))
  return (
    <BottomSheet onClose={() => markWhatsNewSeen()} title={t('onboarding.whatsNew.title')} className="gap-4">
      {/* The list scrolls by itself, so the buttons stay in reach under a long one. */}
      <div className="-mx-1 min-h-0 flex-1 overflow-y-auto overscroll-contain px-1">
        <WhatsNewList releases={releases} onSelect={() => markWhatsNewSeen()} />
      </div>
      <div className="flex shrink-0 flex-col gap-1">
        <button type="button" onClick={() => markWhatsNewSeen()} className="min-h-12 rounded-2xl bg-primary px-4 font-bold text-primary-foreground active:opacity-80">
          {t('onboarding.whatsNew.gotIt')}
        </button>
        <Link to="/whats-new" onClick={() => markWhatsNewSeen()} className="flex min-h-11 items-center justify-center text-sm font-semibold text-primary">
          {t('onboarding.whatsNew.seeAll')}
        </Link>
      </div>
    </BottomSheet>
  )
}
