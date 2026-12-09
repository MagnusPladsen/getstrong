import { db } from '@/db/db'
import { listJournalEntries } from '@/journal/journal-repo'
import { getSetting } from '@/settings/settings-repo'
import { dailyProteinTarget, type ProteinTarget } from './protein'

/** The saved daily target (following the latest weigh-in) and all journal entries. */
export async function loadProteinData() {
  const target = await getSetting<ProteinTarget | null>(db, 'proteinTarget', null)
  const entries = await listJournalEntries(db)
  return { entries, targetGrams: target ? dailyProteinTarget(target, entries) : undefined }
}
