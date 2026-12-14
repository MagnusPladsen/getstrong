import { Trash2 } from 'lucide-react'
import { db } from '@/db/db'
import type { FoodLog } from '@/db/types'
import { removeFoodLog } from '@/journal/journal-repo'
import { t } from '@/i18n/translate'
import { describeFoodLog, FOOD_KIND_INFO, foodLogTitle } from './food-kinds'

interface FoodLogListProps {
  date: string
  foods: FoodLog[]
}

export function FoodLogList({ date, foods }: FoodLogListProps) {
  if (foods.length === 0) return <p className="text-sm text-muted-foreground">{t('nutrition.foodList.empty')}</p>
  return (
    <ul aria-label={t('nutrition.foodList.label')} className="flex flex-col">
      {foods.map((food) => {
        const { Icon } = FOOD_KIND_INFO[food.kind]
        const title = foodLogTitle(food)
        return (
          <li key={food.id} className="flex min-h-14 items-center gap-3 border-b border-border py-2">
            <Icon aria-hidden="true" className="size-5 shrink-0 text-primary" />
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate font-medium">{title}</span>
              <span className="text-sm text-muted-foreground">{describeFoodLog(food)}</span>
            </span>
            <button
              type="button"
              aria-label={t('nutrition.foodList.remove', { name: title })}
              onClick={() => void removeFoodLog(db, date, food.id)}
              className="flex size-11 items-center justify-center rounded-full text-muted-foreground hover:bg-secondary"
            >
              <Trash2 aria-hidden="true" className="size-5" />
            </button>
          </li>
        )
      })}
    </ul>
  )
}
