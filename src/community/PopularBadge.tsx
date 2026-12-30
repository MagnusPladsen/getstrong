import { Users } from 'lucide-react'
import { t } from '@/i18n/translate'

/** Marks a template many people train with. */
export function PopularBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-md bg-primary/15 px-1.5 py-0.5 text-xs font-semibold text-foreground">
      <Users aria-hidden="true" className="size-3" />
      {t('community.popular')}
    </span>
  )
}
