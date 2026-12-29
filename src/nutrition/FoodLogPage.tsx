import { useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router'
import { db } from '@/db/db'
import { FOOD_KINDS, type FoodKind } from '@/db/types'
import { BackButton } from '@/components/BackButton'
import { hasInAppHistory } from '@/lib/in-app-history'
import { NotFoundMessage } from '@/components/NotFoundMessage'
import { formatJournalDay } from '@/journal/format-journal'
import { addFoodLog, isDateKey } from '@/journal/journal-repo'
import { parseNumberInput } from '@/lib/parse-number'
import { showToast } from '@/lib/toast'
import { cn } from '@/lib/utils'
import { t } from '@/i18n/translate'
import { FOOD_KIND_INFO, foodKindLabel } from './food-kinds'
import { ProteinStatus } from './ProteinStatus'

const inputClass = 'min-h-11 w-full rounded-lg border border-border bg-card px-3'

function optionalText(value?: number): string {
  return value === undefined ? '' : String(value)
}

function FoodLogForm({ date }: { date: string }) {
  const navigate = useNavigate()
  const [kind, setKind] = useState<FoodKind>('food')
  const [name, setName] = useState('')
  const [protein, setProtein] = useState('')
  const [amount, setAmount] = useState('')
  const info = FOOD_KIND_INFO[kind]

  function chooseKind(next: FoodKind) {
    setKind(next)
    setProtein(optionalText(FOOD_KIND_INFO[next].defaultProteinG))
    setAmount(optionalText(FOOD_KIND_INFO[next].defaultAmountG))
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    await addFoodLog(db, date, {
      kind,
      name: name.trim() || undefined,
      proteinG: info.hasProtein ? parseNumberInput(protein) : undefined,
      amountG: info.defaultAmountG !== undefined ? parseNumberInput(amount) : undefined,
    })
    showToast(t('nutrition.foodLog.added', { name: name.trim() || foodKindLabel(kind) }))
    if (hasInAppHistory()) void navigate(-1)
    else void navigate('/journal')
  }

  return (
    <form onSubmit={(event) => void handleSubmit(event)} className="flex flex-col gap-5">
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 font-medium">{t('nutrition.foodLog.kindQuestion')}</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {FOOD_KINDS.map((option) => {
            const { Icon } = FOOD_KIND_INFO[option]
            return (
              <button
                key={option}
                type="button"
                aria-pressed={kind === option}
                onClick={() => chooseKind(option)}
                className={cn(
                  'flex min-h-14 items-center gap-2 rounded-xl border px-3 text-left font-medium',
                  kind === option ? 'border-primary bg-primary/10' : 'border-border bg-card',
                )}
              >
                <Icon aria-hidden="true" className="size-5 shrink-0 text-primary" />
                {foodKindLabel(option)}
              </button>
            )
          })}
        </div>
      </fieldset>
      <label className="flex flex-col gap-2 font-medium">
        {t('nutrition.foodLog.name')}
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder={kind === 'food' ? t('nutrition.foodLog.namePlaceholder') : foodKindLabel(kind)}
          className={inputClass}
        />
      </label>
      {info.hasProtein && (
        <div className="flex flex-col gap-2">
          <label htmlFor="food-protein" className="font-medium">{t('nutrition.foodLog.protein')}</label>
          <input id="food-protein" inputMode="decimal" aria-describedby="food-protein-hint" value={protein} onChange={(event) => setProtein(event.target.value)} className={inputClass} />
          <p id="food-protein-hint" className="text-sm text-muted-foreground">{t('nutrition.foodLog.proteinHint')}</p>
        </div>
      )}
      {info.defaultAmountG !== undefined && (
        <div className="flex flex-col gap-2">
          <label htmlFor="food-amount" className="font-medium">{t('nutrition.foodLog.amount')}</label>
          <input id="food-amount" inputMode="decimal" aria-describedby="food-amount-hint" value={amount} onChange={(event) => setAmount(event.target.value)} className={inputClass} />
          <p id="food-amount-hint" className="text-sm text-muted-foreground">{t('nutrition.foodLog.amountHint')}</p>
        </div>
      )}
      <button type="submit" className="min-h-12 rounded-xl bg-primary font-semibold text-primary-foreground">
        {t('nutrition.foodLog.add')}
      </button>
    </form>
  )
}

export default function FoodLogPage() {
  const { date = '' } = useParams()
  if (!isDateKey(date)) return <NotFoundMessage title={t('journal.entry.notFound')} backTo="/journal" backLabel={t('journal.entry.backToJournal')} />
  return (
    <main className="mx-auto flex max-w-xl flex-col gap-5 p-4">
      <BackButton fallback="/journal" label={t('journal.page.title')} />
      <h1 className="text-2xl font-bold">{t('nutrition.foodLog.title')}</h1>
      <p className="-mt-2 text-muted-foreground">{formatJournalDay(date)}</p>
      <ProteinStatus date={date} />
      <FoodLogForm date={date} />
    </main>
  )
}
