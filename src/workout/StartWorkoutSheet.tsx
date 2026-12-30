import { useLiveQuery } from 'dexie-react-hooks'
import { popularTemplateIds } from '@/community/community-stats'
import { useCommunityStats } from '@/community/use-community-stats'
import { BottomSheet } from '@/components/BottomSheet'
import { db } from '@/db/db'
import { t } from '@/i18n/translate'
import { StartChoices } from './StartChoices'
import { loadStartChoices } from './start-choices'

const SHEET_TEMPLATE_COUNT = 3
const SHEET_WORKOUT_COUNT = 3

interface StartWorkoutSheetProps {
  onStartEmpty: () => void
  onStartTemplate: (templateId: string) => void
  onRepeat: (sessionId: string) => void
  onClose: () => void
}

/** Home's Start workout sheet: the same three choices as the Workout tab, with shorter lists. */
export function StartWorkoutSheet({ onStartEmpty, onStartTemplate, onRepeat, onClose }: StartWorkoutSheetProps) {
  const choices = useLiveQuery(() => loadStartChoices(db, SHEET_TEMPLATE_COUNT, SHEET_WORKOUT_COUNT), [])
  const community = useCommunityStats()
  if (!choices) return null
  return (
    <BottomSheet title={t('workout.start.sheetTitle')} onClose={onClose}>
      <StartChoices choices={choices} popularTemplateIds={popularTemplateIds(community ?? null)} onStartEmpty={onStartEmpty} onStartTemplate={onStartTemplate} onRepeat={onRepeat} />
    </BottomSheet>
  )
}
