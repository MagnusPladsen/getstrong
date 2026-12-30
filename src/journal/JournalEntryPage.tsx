import { useLiveQuery } from 'dexie-react-hooks'
import { hasInAppHistory } from '@/lib/in-app-history'
import { confirmAction } from '@/lib/confirm-action'
import { showToast } from '@/lib/toast'
import { ChevronDown } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { db } from '@/db/db'
import { BODY_MEASUREMENTS, type BodyMeasurement, type JournalEntry, type JournalScore } from '@/db/types'
import { parseNumberInput } from '@/lib/parse-number'
import { cmToDisplay, displayToCm, displayToKg, kgToDisplay, lengthUnitFor, type LengthUnit, type WeightUnit } from '@/lib/units'
import { getSetting } from '@/settings/settings-repo'
import { t } from '@/i18n/translate'
import { formatJournalDay } from './format-journal'
import { deleteJournalEntry, getJournalEntry, isDateKey, saveJournalEntry } from './journal-repo'
import { measurementLabel } from './measurements'
import { ScorePicker } from './ScorePicker'
import { BackButton } from '@/components/BackButton'
import { NotFoundMessage } from '@/components/NotFoundMessage'
import { FoodLogList } from '@/nutrition/FoodLogList'
import { totalProtein } from '@/nutrition/protein'

const inputClass = 'min-h-11 w-full rounded-lg border border-border bg-card px-3'
const nestedInputClass = 'min-h-11 w-full rounded-lg border border-border bg-background px-3'

type MeasurementDrafts = Record<BodyMeasurement, string>

function toMeasurementDrafts(entry: JournalEntry | null, unit: LengthUnit): MeasurementDrafts {
  return Object.fromEntries(
    BODY_MEASUREMENTS.map((name) => {
      const cm = entry?.measurementsCm?.[name]
      return [name, cm === undefined ? '' : String(cmToDisplay(cm, unit))]
    }),
  ) as MeasurementDrafts
}

function parseMeasurements(drafts: MeasurementDrafts, unit: LengthUnit): Partial<Record<BodyMeasurement, number>> {
  return Object.fromEntries(
    BODY_MEASUREMENTS.map((name) => {
      const value = parseNumberInput(drafts[name])
      return [name, value === undefined ? undefined : displayToCm(value, unit)]
    }),
  )
}

interface MeasurementFieldsProps {
  drafts: MeasurementDrafts
  bodyFat: string
  lengthUnit: LengthUnit
  onDraftChange: (name: BodyMeasurement, value: string) => void
  onBodyFatChange: (value: string) => void
}

function MeasurementFields({ drafts, bodyFat, lengthUnit, onDraftChange, onBodyFatChange }: MeasurementFieldsProps) {
  const hasAnyValue = bodyFat !== '' || Object.values(drafts).some((value) => value !== '')
  return (
    <details open={hasAnyValue} className="group rounded-xl border border-border bg-card p-3">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between font-medium">
        {t('journal.entry.measurements')}
        <ChevronDown aria-hidden="true" className="size-5 text-muted-foreground transition-transform group-open:rotate-180" />
      </summary>
      <div className="grid grid-cols-2 gap-3 pt-2">
        <label className="flex flex-col gap-2 font-medium">
          {t('journal.entry.bodyFat')}
          <input inputMode="decimal" value={bodyFat} onChange={(event) => onBodyFatChange(event.target.value)} className={nestedInputClass} />
        </label>
        {BODY_MEASUREMENTS.map((name) => (
          <label key={name} className="flex flex-col gap-2 font-medium">
            {t('journal.entry.measurementField', { name: measurementLabel(name), unit: lengthUnit })}
            <input
              inputMode="decimal"
              value={drafts[name]}
              onChange={(event) => onDraftChange(name, event.target.value)}
              className={nestedInputClass}
            />
          </label>
        ))}
      </div>
    </details>
  )
}

interface JournalFormProps {
  date: string
  entry: JournalEntry | null
  unit: WeightUnit
}

function JournalForm({ date, entry, unit }: JournalFormProps) {
  const navigate = useNavigate()
  const [mood, setMood] = useState<JournalScore | undefined>(entry?.mood)
  const [energy, setEnergy] = useState<JournalScore | undefined>(entry?.energy)
  const [sleep, setSleep] = useState(entry?.sleepHours?.toString() ?? '')
  const [bodyweight, setBodyweight] = useState(
    entry?.bodyweightKg === undefined ? '' : String(kgToDisplay(entry.bodyweightKg, unit)),
  )
  const [notes, setNotes] = useState(entry?.notes ?? '')
  const lengthUnit = lengthUnitFor(unit)
  const [measurements, setMeasurements] = useState(() => toMeasurementDrafts(entry, lengthUnit))
  const [bodyFat, setBodyFat] = useState(entry?.bodyFatPercent?.toString() ?? '')

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const bodyweightValue = parseNumberInput(bodyweight)
    await saveJournalEntry(db, {
      date,
      mood,
      energy,
      sleepHours: parseNumberInput(sleep),
      bodyweightKg: bodyweightValue === undefined ? undefined : displayToKg(bodyweightValue, unit),
      bodyFatPercent: parseNumberInput(bodyFat),
      measurementsCm: parseMeasurements(measurements, lengthUnit),
      notes,
    })
    showToast(t('journal.entry.saved'))
    if (hasInAppHistory()) navigate(-1)
    else navigate('/journal', { replace: true })
  }

  async function handleDelete() {
    const isConfirmed = await confirmAction({
      title: t('journal.entry.deleteTitle'),
      message: t('journal.entry.deleteMessage'),
      confirmLabel: t('journal.entry.delete'),
    })
    if (!isConfirmed) return
    await deleteJournalEntry(db, date)
    showToast(t('journal.page.entryDeleted'))
    navigate('/journal', { replace: true })
  }

  return (
    <form onSubmit={(event) => void handleSubmit(event)} className="flex flex-col gap-5">
      <ScorePicker
        label={t('journal.entry.mood')}
        lowLabel={t('journal.entry.moodLow')}
        highLabel={t('journal.entry.moodHigh')}
        value={mood}
        onChange={setMood}
      />
      <ScorePicker
        label={t('journal.entry.energy')}
        lowLabel={t('journal.entry.energyLow')}
        highLabel={t('journal.entry.energyHigh')}
        value={energy}
        onChange={setEnergy}
      />
      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-2 font-medium">
          {t('journal.entry.sleep')}
          <input inputMode="decimal" value={sleep} onChange={(event) => setSleep(event.target.value)} className={inputClass} />
        </label>
        <label className="flex flex-col gap-2 font-medium">
          {t('journal.entry.bodyweight', { unit })}
          <input
            inputMode="decimal"
            value={bodyweight}
            onChange={(event) => setBodyweight(event.target.value)}
            className={inputClass}
          />
        </label>
      </div>
      <MeasurementFields
        drafts={measurements}
        bodyFat={bodyFat}
        lengthUnit={lengthUnit}
        onDraftChange={(name, value) => setMeasurements((current) => ({ ...current, [name]: value }))}
        onBodyFatChange={setBodyFat}
      />
      <label className="flex flex-col gap-2 font-medium">
        {t('journal.entry.notes')}
        <textarea
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          rows={5}
          placeholder={t('journal.entry.notesPlaceholder')}
          className="rounded-lg border border-border bg-card p-3"
        />
      </label>
      <button type="submit" className="min-h-12 rounded-xl bg-primary font-semibold text-primary-foreground">
        {t('journal.entry.save')}
      </button>
      {entry && (
        <button type="button" onClick={() => void handleDelete()} className="min-h-11 text-destructive underline">
          {t('journal.entry.delete')}
        </button>
      )}
    </form>
  )
}

export default function JournalEntryPage() {
  const { date = '' } = useParams()
  const data = useLiveQuery(
    async () => ({
      entry: (await getJournalEntry(db, date)) ?? null,
      unit: await getSetting<WeightUnit>(db, 'unit', 'kg'),
    }),
    [date],
  )
  if (!isDateKey(date)) return <NotFoundMessage title={t('journal.entry.notFound')} backTo="/journal" backLabel={t('journal.entry.backToJournal')} />

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-5 p-4">
      <BackButton fallback="/journal" label={t('journal.page.title')} />
      <h1 className="text-2xl font-bold">{formatJournalDay(date)}</h1>
      {data && (
        <>
          <JournalForm key={date} date={date} entry={data.entry} unit={data.unit} />
          <section aria-label={t('journal.entry.food')} className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">{t('journal.entry.foodHeading', { grams: totalProtein(data.entry?.foods) })}</h2>
              <Link to={`/journal/${date}/food`} className="flex min-h-11 items-center text-sm font-semibold text-primary">
                {t('journal.page.logFood')}
              </Link>
            </div>
            <FoodLogList date={date} foods={data.entry?.foods ?? []} />
          </section>
        </>
      )}
    </main>
  )
}
