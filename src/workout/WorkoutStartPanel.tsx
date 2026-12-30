import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '@/db/db'
import { popularTemplateIds } from '@/community/community-stats'
import { useCommunityStats } from '@/community/use-community-stats'
import { HowItWorksCard } from '@/home/HowItWorksCard'
import { useRepeatWorkout } from '@/home/use-repeat-workout'
import { useStartWorkout } from '@/session/use-start-workout'
import { StartChoices } from './StartChoices'
import { loadStartChoices } from './start-choices'
import { WorkoutTabPage } from './WorkoutTabs'

const PAGE_TEMPLATE_COUNT = 3
const PAGE_WORKOUT_COUNT = 3

/** The Workout tab when nothing is running: start empty, from a template, or repeat a past workout. */
export default function WorkoutStartPanel() {
  const choices = useLiveQuery(() => loadStartChoices(db, PAGE_TEMPLATE_COUNT, PAGE_WORKOUT_COUNT), [])
  const { requestStart, dialog } = useStartWorkout()
  const repeatWorkout = useRepeatWorkout()
  const community = useCommunityStats()

  return (
    <WorkoutTabPage overlays={dialog} isWide>
      {choices && (
        <>
          <StartChoices
            choices={choices}
            isWide
            popularTemplateIds={popularTemplateIds(community ?? null)}
            onStartEmpty={() => requestStart()}
            onStartTemplate={requestStart}
            onRepeat={repeatWorkout}
          />
          {choices.workouts.length === 0 && <HowItWorksCard />}
        </>
      )}
    </WorkoutTabPage>
  )
}
