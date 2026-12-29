import { db } from '@/db/db'
import type { Template } from '@/db/types'
import { t } from '@/i18n/translate'
import { showToast } from '@/lib/toast'
import { templateDisplayName } from './template-display-name'
import { archiveTemplate, unarchiveTemplate } from './template-repo'

/** Archives a template at once and shows a toast with Undo, so no confirm dialog is needed. */
export async function archiveWithUndo(template: Pick<Template, 'id' | 'name' | 'isDefault'>): Promise<void> {
  await archiveTemplate(db, template.id)
  showToast({
    message: t('templates.page.archived', { name: templateDisplayName(template) }),
    action: { label: t('common.undo'), onSelect: () => void unarchiveTemplate(db, template.id) },
  })
}
