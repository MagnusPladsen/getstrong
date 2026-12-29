import type { ReactNode } from 'react'
import { Check } from 'lucide-react'
import { t } from '@/i18n/translate'
import { cn } from '@/lib/utils'
import { BottomSheet } from './BottomSheet'

export interface ActionSheetItem {
  label: string
  icon?: ReactNode
  onSelect: () => void
  /** Red text for actions that remove something. */
  isDestructive?: boolean
  /** Shows a tick, for the current choice in a list of options. */
  isSelected?: boolean
  isDisabled?: boolean
}

interface ActionSheetProps {
  title: string
  /** Groups of actions; each group gets its own rounded block. */
  groups: ActionSheetItem[][]
  onClose: () => void
}

/** A bottom sheet with a short list of actions, each a full-width 52px row. Picking one closes the sheet. */
export function ActionSheet({ title, groups, onClose }: ActionSheetProps) {
  return (
    <BottomSheet title={title} onClose={onClose}>
      {groups
        .filter((group) => group.length > 0)
        .map((group, groupIndex) => (
          <div key={groupIndex} role="group" className="flex flex-col overflow-hidden rounded-2xl bg-card">
            {group.map((item) => (
              <button
                key={item.label}
                type="button"
                disabled={item.isDisabled}
                aria-pressed={item.isSelected}
                onClick={() => {
                  onClose()
                  item.onSelect()
                }}
                className={cn(
                  'flex min-h-13 items-center gap-3 border-b border-border px-4 text-left font-medium last:border-b-0 active:bg-secondary disabled:opacity-40',
                  item.isDestructive && 'text-destructive',
                )}
              >
                {item.icon && <span aria-hidden="true" className="flex size-5 shrink-0 items-center justify-center [&>svg]:size-5">{item.icon}</span>}
                <span className="min-w-0 flex-1">{item.label}</span>
                {item.isSelected && <Check aria-hidden="true" className="size-5 shrink-0 text-primary" />}
              </button>
            ))}
          </div>
        ))}
      <button type="button" onClick={onClose} className="min-h-12 rounded-2xl bg-card font-semibold active:bg-secondary">
        {t('common.cancel')}
      </button>
    </BottomSheet>
  )
}
