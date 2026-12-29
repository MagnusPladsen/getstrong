import { useLiveQuery } from 'dexie-react-hooks'
import { Check, ChevronRight, CopyPlus, RefreshCw, type LucideIcon } from 'lucide-react'
import { useId, useState } from 'react'
import { Link } from 'react-router'
import { db } from '@/db/db'
import type { Template } from '@/db/types'
import { t } from '@/i18n/translate'
import { haptic } from '@/lib/haptics'
import { dismissToast, showToast } from '@/lib/toast'
import { cn } from '@/lib/utils'
import { SaveAsTemplateSheet } from '@/templates/SaveAsTemplateSheet'
import { describePlanSize, loadSessionTemplateDraft, type SourceTemplate } from '@/templates/template-from-session'
import { updateTemplate, updateTemplateFromSession } from '@/templates/template-repo'

interface TemplateUpdate {
  templateId: string
  /** The template's exercises before the update, for Undo. */
  previous: Template['exercises']
}

interface OfferRowProps {
  icon: LucideIcon
  title: string
  hint: string
  onSelect: () => void
  className?: string
}

/** One tappable offer: an icon, what it does and one line on why. */
function OfferRow({ icon: Icon, title, hint, onSelect, className }: OfferRowProps) {
  const titleId = useId()
  const hintId = useId()
  return (
    <button
      type="button"
      aria-labelledby={titleId}
      aria-describedby={hintId}
      onClick={onSelect}
      className={cn('flex min-h-16 w-full items-center gap-3 px-4 py-3 text-left active:bg-secondary', className)}
    >
      <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
        <Icon className="size-5" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span id={titleId} className="font-semibold">{title}</span>
        <span id={hintId} className="text-sm text-muted-foreground">{hint}</span>
      </span>
      <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
    </button>
  )
}

interface DoneRowProps {
  message: string
  /** The quiet follow-up on the right: a link to the template or an undo button. */
  children: React.ReactNode
}

/** The quiet state after saving or updating, so the same thing isn't done twice by accident. */
function DoneRow({ message, children }: DoneRowProps) {
  return (
    <div className="flex min-h-14 items-center gap-2 rounded-2xl bg-card pl-4 pr-2 text-sm">
      <Check aria-hidden="true" className="size-5 shrink-0 text-primary motion-safe:animate-[gs-check-pop_300ms_ease-out]" />
      <p role="status" className="min-w-0 flex-1 font-medium text-muted-foreground">{message}</p>
      {children}
    </div>
  )
}

const FOLLOW_UP_CLASS = 'flex min-h-11 shrink-0 items-center rounded-xl px-3 font-bold text-primary active:bg-secondary'

function changeSummary(source: SourceTemplate): string {
  const { name, size, workoutSize } = source
  const isSameSize = workoutSize.exerciseCount === size.exerciseCount && workoutSize.setCount === size.setCount
  if (isSameSize) return t('finish.template.changedOther', { name })
  return t('finish.template.changedSize', { name, workout: describePlanSize(workoutSize), template: describePlanSize(size) })
}

interface ChangedOfferProps {
  source: SourceTemplate
  onUpdate: () => void
  onSaveNew: () => void
}

/** Shown when the workout no longer matches its template: keep the changes there, or as a template of their own. */
function ChangedOffer({ source, onUpdate, onSaveNew }: ChangedOfferProps) {
  const titleId = useId()
  const { name, template } = source
  return (
    <section aria-labelledby={titleId} className="flex flex-col overflow-hidden rounded-2xl bg-card">
      <div className="flex flex-col gap-0.5 px-4 pt-4 pb-2">
        <h2 id={titleId} className="font-semibold">{t('finish.template.changedTitle')}</h2>
        <p className="text-sm text-muted-foreground">{changeSummary(source)}</p>
      </div>
      {!template.isDefault && (
        <OfferRow icon={RefreshCw} title={t('finish.template.update')} hint={t('finish.template.updateHint', { name })} onSelect={onUpdate} className="border-b border-border" />
      )}
      <OfferRow
        icon={CopyPlus}
        title={t('finish.template.saveNew')}
        hint={t(template.isDefault ? 'finish.template.saveOwnHint' : 'finish.template.saveNewHint', { name })}
        onSelect={onSaveNew}
      />
    </section>
  )
}

/**
 * On the finish page: offers to keep the workout as a template. A workout started from a template
 * only gets the offer when it no longer matches that template, and can then update it instead.
 */
export function SaveTemplateCard({ sessionId }: { sessionId: string }) {
  const draft = useLiveQuery(() => loadSessionTemplateDraft(db, sessionId), [sessionId])
  const [update, setUpdate] = useState<TemplateUpdate>()
  const [isSheetOpen, setIsSheetOpen] = useState(false)

  async function handleUpdate(template: Template) {
    try {
      const previous = await updateTemplateFromSession(db, template.id, sessionId)
      haptic('success')
      const updated: TemplateUpdate = { templateId: template.id, previous }
      setUpdate(updated)
      showToast({ message: t('finish.template.updated'), action: { label: t('finish.template.undo'), onSelect: () => handleUndo(updated) } })
    } catch {
      showToast(t('finish.template.updateFailed'))
    }
  }

  function handleUndo(updated: TemplateUpdate) {
    void updateTemplate(db, updated.templateId, { exercises: updated.previous })
    setUpdate(undefined)
    dismissToast()
  }

  function renderOffer() {
    if (update) {
      return (
        <DoneRow message={t('finish.template.updated')}>
          <button type="button" onClick={() => handleUndo(update)} className={FOLLOW_UP_CLASS}>{t('finish.template.undo')}</button>
        </DoneRow>
      )
    }
    if (!draft || draft.size.exerciseCount === 0) return null
    const { source, savedAs } = draft
    if (savedAs && savedAs.id !== source?.template.id) {
      return (
        <DoneRow message={t('templates.saveAs.savedState')}>
          <Link to={`/templates/${savedAs.id}`} className={FOLLOW_UP_CLASS}>{t('templates.saveAs.view')}</Link>
        </DoneRow>
      )
    }
    if (!source) {
      return (
        <OfferRow
          icon={CopyPlus}
          title={t('finish.template.save')}
          hint={t('finish.template.saveHint')}
          onSelect={() => setIsSheetOpen(true)}
          className="rounded-2xl bg-card"
        />
      )
    }
    if (!source.hasChanged) return null
    return <ChangedOffer source={source} onUpdate={() => void handleUpdate(source.template)} onSaveNew={() => setIsSheetOpen(true)} />
  }

  return (
    <>
      {renderOffer()}
      {isSheetOpen && (
        <SaveAsTemplateSheet sessionId={sessionId} onClose={() => setIsSheetOpen(false)} />
      )}
    </>
  )
}
