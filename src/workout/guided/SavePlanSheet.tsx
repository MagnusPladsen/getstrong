import { useId, useState, type FormEvent } from 'react'
import { BottomSheet } from '@/components/BottomSheet'
import { t } from '@/i18n/translate'

interface SavePlanSheetProps {
  suggestedName: string
  onSave: (name: string) => Promise<void>
  onClose: () => void
}

/** Asks for a name and saves the suggested plan as a template. */
export function SavePlanSheet({ suggestedName, onSave, onClose }: SavePlanSheetProps) {
  const fieldId = useId()
  const [name, setName] = useState(suggestedName)
  const [isSaving, setIsSaving] = useState(false)
  const canSave = name.trim() !== '' && !isSaving

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!canSave) return
    setIsSaving(true)
    try {
      await onSave(name.trim())
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <BottomSheet title={t('workout.guided.plan.save')} onClose={onClose}>
      <form onSubmit={(event) => void handleSubmit(event)} className="flex flex-col gap-3">
        <label htmlFor={fieldId} className="text-sm font-medium text-muted-foreground">
          {t('workout.guided.plan.saveName')}
        </label>
        <input id={fieldId} value={name} onChange={(event) => setName(event.target.value)} maxLength={60} className="min-h-12 rounded-xl border border-border bg-card px-3 text-base" />
        <button type="submit" disabled={!canSave} className="min-h-12 rounded-xl bg-primary font-bold text-primary-foreground disabled:opacity-50">
          {t('workout.guided.plan.saveConfirm')}
        </button>
        <button type="button" onClick={onClose} className="min-h-11 rounded-xl font-semibold text-muted-foreground">
          {t('common.cancel')}
        </button>
      </form>
    </BottomSheet>
  )
}
