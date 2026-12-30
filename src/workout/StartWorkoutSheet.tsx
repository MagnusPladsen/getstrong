import { useLiveQuery } from 'dexie-react-hooks'
import { useNavigate } from 'react-router'
import { popularTemplateIds } from '@/community/community-stats'
import { useCommunityStats } from '@/community/use-community-stats'
import { BottomSheet } from '@/components/BottomSheet'
import { db } from '@/db/db'
import { t } from '@/i18n/translate'
import { StartChoices } from './StartChoices'
import { useStartDrawers } from './use-start-drawers'
import { loadStartChoices } from './start-choices'

interface StartWorkoutSheetProps {
  onStartEmpty: () => void
  onStartTemplate: (templateId: string) => void
  onRepeat: (sessionId: string) => void
  onClose: () => void
}

/**
 * Home's Start workout sheet: the same chooser as the Workout tab. A drawer takes the chooser's place while it is
 * open, so there is one sheet on screen at a time and closing the drawer brings the chooser back.
 */
export function StartWorkoutSheet({ onStartEmpty, onStartTemplate, onRepeat, onClose }: StartWorkoutSheetProps) {
  const choices = useLiveQuery(() => loadStartChoices(db), [])
  const community = useCommunityStats()
  const navigate = useNavigate()
  const { openDrawer, open, drawers } = useStartDrawers({
    popularTemplateIds: popularTemplateIds(community ?? null),
    onStartTemplate,
    onRepeat,
    onGuidedStarted: () => {
      onClose()
      void navigate('/workout')
    },
  })
  if (!choices) return null
  if (openDrawer) return drawers
  return (
    <BottomSheet title={t('workout.start.sheetTitle')} onClose={onClose}>
      <StartChoices choices={choices} onStartEmpty={onStartEmpty} onOpen={open} />
    </BottomSheet>
  )
}
