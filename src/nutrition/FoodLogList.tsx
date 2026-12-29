import { Trash2 } from 'lucide-react'
import { db } from '@/db/db'
import type { FoodLog } from '@/db/types'
import { SwipeToDelete } from '@/gestures/SwipeToDelete'
import { removeFoodLog, restoreFoodLog } from '@/journal/journal-repo'
import { t } from '@/i18n/translate'
import { showToast } from '@/lib/toast'
import { describeFoodLog, FOOD_KIND_INFO, foodLogTitle } from './food-kinds'

interface FoodLogListProps {
  date: string
  foods: FoodLog[]
}

/** Removes a food log at once and offers Undo, so a slip of the thumb costs nothing. */
async function removeWithUndo(date: string, food: FoodLog): Promise<void> {
  await removeFoodLog(db, date, food.id)
  showToast({
    message: t('nutrition.foodList.removed', { name: foodLogTitle(food) }),
    action: { label: t('common.undo'), onSelect: () => void restoreFoodLog(db, date, food) },
  })
}

/** What was eaten on one day. Swipe a row left or tap its bin to remove it. */
export function FoodLogList({ date, foods }: FoodLogListProps) {
  if (foods.length === 0) return <p className="text-sm text-muted-foreground">{t('nutrition.foodList.empty')}</p>
  return (
    <ul aria-label={t('nutrition.foodList.label')} className="flex flex-col">
      {foods.map((food) => {
        const { Icon } = FOOD_KIND_INFO[food.kind]
        const title = foodLogTitle(food)
        return (
          <SwipeToDelete key={food.id} as="li" onDelete={() => removeWithUndo(date, food)} label={t('common.delete')} className="border-b border-border">
            <div className="flex min-h-14 items-center gap-3 bg-background py-2">
              <Icon aria-hidden="true" className="size-5 shrink-0 text-primary" />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate font-medium">{title}</span>
                <span className="text-sm text-muted-foreground">{describeFoodLog(food)}</span>
              </span>
              <button
                type="button"
                aria-label={t('nutrition.foodList.remove', { name: title })}
                onClick={() => void removeWithUndo(date, food)}
                className="flex size-11 items-center justify-center rounded-full text-muted-foreground hover:bg-secondary active:bg-secondary"
              >
                <Trash2 aria-hidden="true" className="size-5" />
              </button>
            </div>
          </SwipeToDelete>
        )
      })}
    </ul>
  )
}
