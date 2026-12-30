import { useLiveQuery } from 'dexie-react-hooks'
import { useToday } from '@/lib/use-today'
import { ProteinStatus } from './ProteinStatus'
import { hasInAppHistory } from '@/lib/in-app-history'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { db } from '@/db/db'
import { BackButton } from '@/components/BackButton'
import { listJournalEntries } from '@/journal/journal-repo'
import { parseNumberInput } from '@/lib/parse-number'
import { showToast } from '@/lib/toast'
import { displayToKg, kgToDisplay, type WeightUnit } from '@/lib/units'
import { cn } from '@/lib/utils'
import { t } from '@/i18n/translate'
import { getSetting, setSetting } from '@/settings/settings-repo'
import { ArticleTeaser } from '@/help/ArticleTeaser'
import {
  calculateDailyProtein,
  DEFAULT_PROTEIN_GOAL,
  latestBodyweightKg,
  MEALS_PER_DAY,
  PROTEIN_GOALS,
  type ProteinGoalId,
  type ProteinTarget,
} from './protein'

async function loadProtein() {
  return {
    target: await getSetting<ProteinTarget | null>(db, 'proteinTarget', null),
    weighInKg: latestBodyweightKg(await listJournalEntries(db)),
    unit: await getSetting<WeightUnit>(db, 'unit', 'kg'),
  }
}

interface ProteinFormProps {
  target: ProteinTarget | null
  weighInKg: number | undefined
  unit: WeightUnit
}

function ProteinForm({ target, weighInKg, unit }: ProteinFormProps) {
  const navigate = useNavigate()
  const startKg = weighInKg ?? target?.bodyweightKg
  const [weight, setWeight] = useState(startKg === undefined ? '' : String(kgToDisplay(startKg, unit)))
  const [goal, setGoal] = useState<ProteinGoalId>(target?.goal ?? DEFAULT_PROTEIN_GOAL)
  const weightValue = parseNumberInput(weight)
  const weightKg = weightValue === undefined || weightValue <= 0 ? undefined : displayToKg(weightValue, unit)
  const dailyGrams = weightKg === undefined ? undefined : calculateDailyProtein(weightKg, goal)

  async function handleSave() {
    if (weightKg === undefined) return
    await setSetting(db, 'proteinTarget', { goal, bodyweightKg: weightKg } satisfies ProteinTarget)
    showToast(t('nutrition.calculator.saved'))
    if (hasInAppHistory()) navigate(-1)
    else navigate('/journal', { replace: true })
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <label htmlFor="protein-bodyweight" className="font-medium">{t('nutrition.calculator.bodyweight', { unit })}</label>
        <input
          id="protein-bodyweight"
          inputMode="decimal"
          value={weight}
          onChange={(event) => setWeight(event.target.value)}
          className="min-h-11 w-full rounded-lg border border-border bg-card px-3"
        />
        {weighInKg !== undefined && <p className="text-sm text-muted-foreground">{t('nutrition.calculator.fromWeighIn')}</p>}
      </div>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 font-medium">{t('nutrition.calculator.goal')}</legend>
        {PROTEIN_GOALS.map((option) => (
          <button
            key={option.id}
            type="button"
            aria-pressed={goal === option.id}
            onClick={() => setGoal(option.id)}
            className={cn(
              'flex min-h-14 flex-col items-start justify-center rounded-xl border px-4 py-2 text-left',
              goal === option.id ? 'border-primary bg-primary/10' : 'border-border bg-card',
            )}
          >
            <span className="font-medium">
              {t(`nutrition.goals.${option.id}.label`)}{' '}
              <span className="text-muted-foreground">· {t('nutrition.calculator.gramsPerKg', { value: option.gramsPerKg })}</span>
            </span>
            <span className="text-sm text-muted-foreground">{t(`nutrition.goals.${option.id}.description`)}</span>
          </button>
        ))}
      </fieldset>
      <section aria-label={t('nutrition.calculator.targetLabel')} className="flex flex-col items-center gap-1 rounded-2xl bg-card p-5 text-center">
        {dailyGrams === undefined ? (
          <p className="text-muted-foreground">{t('nutrition.calculator.enterBodyweight')}</p>
        ) : (
          <>
            <span className="text-sm text-muted-foreground">{t('nutrition.calculator.eatAbout')}</span>
            <span className="text-4xl font-bold">{t('nutrition.grams', { grams: dailyGrams })}</span>
            <span className="text-sm text-muted-foreground">
              {t('nutrition.calculator.perDay', { perMeal: Math.round(dailyGrams / MEALS_PER_DAY), meals: MEALS_PER_DAY })}
            </span>
          </>
        )}
      </section>
      <button
        type="button"
        disabled={dailyGrams === undefined}
        onClick={() => void handleSave()}
        className="min-h-12 rounded-xl bg-primary font-semibold text-primary-foreground disabled:opacity-50"
      >
        {t('nutrition.calculator.save')}
      </button>
      <p className="text-sm text-muted-foreground">
        {t('nutrition.calculator.sources')}
      </p>
    </div>
  )
}

export default function ProteinPage() {
  const data = useLiveQuery(loadProtein, [])
  const today = useToday()
  return (
    <main className="mx-auto flex max-w-xl flex-col gap-6 p-4">
      <BackButton fallback="/journal" label={t('journal.page.title')} />
      <h1 className="text-2xl font-bold">{t('nutrition.calculator.title')}</h1>
      {data && (
        <>
          <ProteinStatus date={today} hasLogFoodLink />
          <ProteinForm target={data.target} weighInKg={data.weighInKg} unit={data.unit} />
          <ArticleTeaser slug="protein-basics" />
        </>
      )}
    </main>
  )
}
