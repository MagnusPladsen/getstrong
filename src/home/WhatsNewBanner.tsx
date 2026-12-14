import { ChevronRight, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { t } from '@/i18n/translate'
import { pickWhatsNew, WHATS_NEW } from './whats-new'

const VISIT_KEY = 'getstrong.whatsNewVisit'
const DISMISSED_KEY = 'getstrong.whatsNewDismissed'

function readVisit(): number {
  try {
    return Number(localStorage.getItem(VISIT_KEY)) || 0
  } catch {
    return 0
  }
}

function saveItem(key: string, value: string): void {
  try {
    localStorage.setItem(key, value)
  } catch {
    // Storage can be blocked; the banner then always shows the newest item.
  }
}

/** Hidden until something newer than the item that was newest when it was dismissed ships. */
function readIsDismissed(): boolean {
  try {
    return localStorage.getItem(DISMISSED_KEY) === WHATS_NEW[0]?.id
  } catch {
    return false
  }
}

/** A small "New" banner on Start that shows a different recent feature on each visit. */
export function WhatsNewBanner() {
  const [visit] = useState(readVisit)
  const [isDismissed, setIsDismissed] = useState(readIsDismissed)
  useEffect(() => saveItem(VISIT_KEY, String(visit + 1)), [visit])
  const item = pickWhatsNew(visit)
  if (!item || isDismissed) return null
  const text = t(item.textKey)

  function handleDismiss() {
    saveItem(DISMISSED_KEY, WHATS_NEW[0]?.id ?? '')
    setIsDismissed(true)
  }

  return (
    <div className="flex items-center rounded-xl bg-primary/10 text-sm">
      <Link to={item.to} aria-label={t('home.whatsNew.linkLabel', { text })} className="flex min-h-11 flex-1 items-center gap-2 py-1.5 pl-3">
        <span className="shrink-0 rounded-md bg-primary px-1.5 py-0.5 text-[10px] font-bold uppercase text-primary-foreground">{t('home.whatsNew.badge')}</span>
        <span className="flex-1">{text}</span>
        <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
      </Link>
      <button
        type="button"
        aria-label={t('home.whatsNew.hide')}
        onClick={handleDismiss}
        className="flex size-11 shrink-0 items-center justify-center rounded-full text-muted-foreground"
      >
        <X aria-hidden="true" className="size-4" />
      </button>
    </div>
  )
}
