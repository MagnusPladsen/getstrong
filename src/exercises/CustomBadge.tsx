import { t } from '@/i18n/translate'

/** Marks an exercise the user created or imported: it has no GetStrong how-to or figure. */
export function CustomBadge() {
  return (
    <span className="shrink-0 rounded-full border border-border px-2 py-0.5 text-xs font-medium text-muted-foreground">
      {t('exercises.custom')}
    </span>
  )
}
