import { formatJournalDay, summarizeJournalEntry } from './format-journal'

describe('formatJournalDay', () => {
  it('should format a date key without shifting the day', () => {
    expect(formatJournalDay('2026-12-08')).toBe('Tue 8 Dec 2026')
  })
})

describe('summarizeJournalEntry', () => {
  it('should join the filled-in fields', () => {
    const entry = { date: '2026-12-08', mood: 4 as const, sleepHours: 7.5, bodyweightKg: 80, notes: '', updatedAt: 0 }
    expect(summarizeJournalEntry(entry, 'kg')).toBe('Mood 4/5 · Sleep 7.5 h · 80 kg')
  })

  it('should fall back to the notes when no fields are set', () => {
    expect(summarizeJournalEntry({ date: '2026-12-08', notes: 'Rest day', updatedAt: 0 }, 'kg')).toBe('Rest day')
  })
})
