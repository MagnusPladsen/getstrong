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
import { displayToKg, kgToDisplay, type WeightUnit } from '@/lib/units'
import { cn } from '@/lib/utils'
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
    if (hasInAppHistory()) navigate(-1)
    else navigate('/journal', { replace: true })
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <label htmlFor="protein-bodyweight" className="font-medium">Your bodyweight ({unit})</label>
        <input
          id="protein-bodyweight"
          inputMode="decimal"
          value={weight}
          onChange={(event) => setWeight(event.target.value)}
          className="min-h-11 w-full rounded-lg border border-border bg-card px-3"
        />
        {weighInKg !== undefined && <p className="text-sm text-muted-foreground">From your latest journal weigh-in</p>}
      </div>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 font-medium">Your goal</legend>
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
              {option.label} <span className="text-muted-foreground">· {option.gramsPerKg} g/kg</span>
            </span>
            <span className="text-sm text-muted-foreground">{option.description}</span>
          </button>
        ))}
      </fieldset>
      <section aria-label="Your protein target" className="flex flex-col items-center gap-1 rounded-2xl bg-card p-5 text-center">
        {dailyGrams === undefined ? (
          <p className="text-muted-foreground">Enter your bodyweight to see your target</p>
        ) : (
          <>
            <span className="text-sm text-muted-foreground">Eat about</span>
            <span className="text-4xl font-bold">{dailyGrams} g</span>
            <span className="text-sm text-muted-foreground">
              protein a day, or {Math.round(dailyGrams / MEALS_PER_DAY)} g in each of {MEALS_PER_DAY} meals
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
        Save as my daily target
      </button>
      <p className="text-sm text-muted-foreground">
        Based on the International Society of Sports Nutrition (1.4–2.0 g/kg for people who train) and a 2018 review that found
        muscle gains level off around 1.6 g/kg. Spreading protein over the day helps. If you have kidney disease, ask your doctor
        first.
      </p>
    </div>
  )
}

export default function ProteinPage() {
  const data = useLiveQuery(loadProtein, [])
  const today = useToday()
  if (data === undefined) return null
  return (
    <main className="mx-auto flex max-w-xl flex-col gap-4 p-4">
      <BackButton fallback="/journal" label="Journal" />
      <h1 className="text-2xl font-bold">Protein calculator</h1>
      <ProteinStatus date={today} hasLogFoodLink />
      <ProteinForm target={data.target} weighInKg={data.weighInKg} unit={data.unit} />
      <ArticleTeaser slug="protein-basics" />
    </main>
  )
}
