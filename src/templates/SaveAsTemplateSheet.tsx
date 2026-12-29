import { useEffect, useId, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { BottomSheet } from '@/components/BottomSheet'
import { db } from '@/db/db'
import { t } from '@/i18n/translate'
import { haptic } from '@/lib/haptics'
import { showToast } from '@/lib/toast'
import { describePlanSize, loadSessionTemplateDraft, normalizeTemplateName, type SessionTemplateDraft } from './template-from-session'
import { createTemplateFromSession } from './template-repo'

const MAX_NAME_LENGTH = 60

function useDraft(sessionId: string): SessionTemplateDraft | undefined {
  const [draft, setDraft] = useState<SessionTemplateDraft>()
  useEffect(() => {
    let isCurrent = true
    void loadSessionTemplateDraft(db, sessionId).then((loaded) => {
      if (isCurrent) setDraft(loaded)
    })
    return () => {
      isCurrent = false
    }
  }, [sessionId])
  return draft
}

interface SaveAsTemplateSheetProps {
  sessionId: string
  onClose: () => void
}

interface SaveFormProps extends SaveAsTemplateSheetProps {
  draft: SessionTemplateDraft
}

function SaveForm({ sessionId, draft, onClose }: SaveFormProps) {
  const navigate = useNavigate()
  const hintId = useId()
  const [name, setName] = useState(draft.suggestedName)
  const [isSaving, setIsSaving] = useState(false)
  const [hasFailed, setHasFailed] = useState(false)
  const isEmpty = draft.size.exerciseCount === 0
  const isNameTaken = draft.takenNames.includes(normalizeTemplateName(name))
  const canSave = !isEmpty && !isSaving && name.trim() !== ''

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!canSave) return
    setIsSaving(true)
    setHasFailed(false)
    try {
      const template = await createTemplateFromSession(db, sessionId, name)
      haptic('success')
      showToast({
        message: t('templates.saveAs.saved'),
        action: { label: t('templates.saveAs.view'), onSelect: () => void navigate(`/templates/${template.id}`) },
      })
      onClose()
    } catch {
      setHasFailed(true)
      setIsSaving(false)
    }
  }

  return (
    <form onSubmit={(event) => void handleSubmit(event)} className="flex flex-col gap-3">
      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-medium">{t('templates.saveAs.nameLabel')}</span>
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          onFocus={(event) => event.target.select()}
          maxLength={MAX_NAME_LENGTH}
          autoComplete="off"
          enterKeyHint="done"
          aria-describedby={hintId}
          className="min-h-12 rounded-xl border border-border bg-card px-3 text-base font-medium"
        />
      </label>
      {isNameTaken && <p className="text-sm text-muted-foreground">{t('templates.saveAs.nameTaken')}</p>}
      <div className="flex flex-col gap-0.5 rounded-2xl bg-card p-3">
        <p className="font-semibold">{isEmpty ? t('templates.saveAs.empty') : describePlanSize(draft.size)}</p>
        {!isEmpty && <p className="line-clamp-2 text-sm text-muted-foreground">{draft.exerciseNames.join(', ')}</p>}
      </div>
      <p id={hintId} className="text-sm text-muted-foreground">{t('templates.saveAs.hint')}</p>
      {hasFailed && <p role="alert" className="text-sm text-destructive">{t('templates.saveAs.failed')}</p>}
      <button type="submit" disabled={!canSave} className="min-h-12 rounded-2xl bg-primary font-bold text-primary-foreground disabled:opacity-40">
        {t('templates.saveAs.save')}
      </button>
      <button type="button" onClick={onClose} className="min-h-12 rounded-2xl bg-card font-semibold active:bg-secondary">
        {t('common.cancel')}
      </button>
    </form>
  )
}

/**
 * Asks for a name and saves a workout as a new template. It stays on the page: a toast confirms
 * the save and offers to open the template.
 */
export function SaveAsTemplateSheet({ sessionId, onClose }: SaveAsTemplateSheetProps) {
  const draft = useDraft(sessionId)
  if (!draft) return null
  return (
    <BottomSheet title={t('templates.saveAs.title')} onClose={onClose}>
      <SaveForm sessionId={sessionId} draft={draft} onClose={onClose} />
    </BottomSheet>
  )
}
