import { useLiveQuery } from 'dexie-react-hooks'
import { useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router'
import { db } from '@/db/db'
import type { JournalEntry, JournalScore } from '@/db/types'
import { parseNumberInput } from '@/lib/parse-number'
import { displayToKg, kgToDisplay, type WeightUnit } from '@/lib/units'
import { getSetting } from '@/settings/settings-repo'
import { formatJournalDay } from './format-journal'
import { deleteJournalEntry, getJournalEntry, isDateKey, saveJournalEntry } from './journal-repo'
import { ScorePicker } from './ScorePicker'
import { BackButton } from '@/components/BackButton'

const inputClass = 'min-h-11 w-full rounded-lg border border-border bg-card px-3'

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

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const bodyweightValue = parseNumberInput(bodyweight)
    await saveJournalEntry(db, {
      date,
      mood,
      energy,
      sleepHours: parseNumberInput(sleep),
      bodyweightKg: bodyweightValue === undefined ? undefined : displayToKg(bodyweightValue, unit),
      notes,
    })
    navigate('/journal')
  }

  async function handleDelete() {
    if (!window.confirm('Delete this journal entry?')) return
    await deleteJournalEntry(db, date)
    navigate('/journal')
  }

  return (
    <form onSubmit={(event) => void handleSubmit(event)} className="flex flex-col gap-5">
      <ScorePicker label="Mood" lowLabel="Low" highLabel="Great" value={mood} onChange={setMood} />
      <ScorePicker label="Energy" lowLabel="Drained" highLabel="Energised" value={energy} onChange={setEnergy} />
      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-2 font-medium">
          Sleep (hours)
          <input inputMode="decimal" value={sleep} onChange={(event) => setSleep(event.target.value)} className={inputClass} />
        </label>
        <label className="flex flex-col gap-2 font-medium">
          Bodyweight ({unit})
          <input
            inputMode="decimal"
            value={bodyweight}
            onChange={(event) => setBodyweight(event.target.value)}
            className={inputClass}
          />
        </label>
      </div>
      <label className="flex flex-col gap-2 font-medium">
        Notes
        <textarea
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          rows={5}
          placeholder="How did today feel?"
          className="rounded-lg border border-border bg-card p-3"
        />
      </label>
      <button type="submit" className="min-h-12 rounded-xl bg-primary font-semibold text-primary-foreground">
        Save
      </button>
      {entry && (
        <button type="button" onClick={() => void handleDelete()} className="min-h-11 text-destructive underline">
          Delete entry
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
  if (!isDateKey(date)) return <p className="p-4">Journal entry not found</p>
  if (data === undefined) return null

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-4 p-4">
      <BackButton fallback="/journal" label="Journal" />
      <h1 className="text-2xl font-bold">{formatJournalDay(date)}</h1>
      <JournalForm key={date} date={date} entry={data.entry} unit={data.unit} />
    </main>
  )
}
