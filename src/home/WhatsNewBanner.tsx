import { ChevronRight } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { pickWhatsNew } from './whats-new'

const VISIT_KEY = 'getstrong.whatsNewVisit'

function readVisit(): number {
  try {
    return Number(localStorage.getItem(VISIT_KEY)) || 0
  } catch {
    return 0
  }
}

function saveVisit(visit: number): void {
  try {
    localStorage.setItem(VISIT_KEY, String(visit))
  } catch {
    // Storage can be blocked; the banner then always shows the newest item.
  }
}

/** A small "New" banner on Start that shows a different recent feature on each visit. */
export function WhatsNewBanner() {
  const [visit] = useState(readVisit)
  useEffect(() => saveVisit(visit + 1), [visit])
  const item = pickWhatsNew(visit)
  if (!item) return null

  return (
    <Link
      to={item.to}
      aria-label={`New: ${item.text}`}
      className="flex min-h-11 items-center gap-3 rounded-xl border border-primary/40 bg-primary/10 px-3 py-2 text-sm hover:bg-primary/15"
    >
      <span className="shrink-0 rounded-md bg-primary px-1.5 py-0.5 text-xs font-bold uppercase text-primary-foreground">New</span>
      <span className="flex-1">{item.text}</span>
      <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
    </Link>
  )
}
