import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '@/db/db'
import { popularTemplateIds as popularIdsOf } from '@/community/community-stats'
import { useCommunityStats } from '@/community/use-community-stats'
import { HowItWorksCard } from '@/home/HowItWorksCard'
import { useRepeatWorkout } from '@/home/use-repeat-workout'
import { useStartWorkout } from '@/session/use-start-workout'
import { StartChoices } from './StartChoices'
import { StartLists } from './StartLists'
import { useStartDrawers } from './use-start-drawers'
import { loadStartChoices } from './start-choices'
import { WorkoutTabPage } from './WorkoutTabs'

/** A started workout takes this page over by itself (the page shows the open workout), so there is nowhere to go. */
function stayHere() {}

/**
 * The Workout tab when nothing is running. It only starts things: empty, with help, from a template or as a repeat.
 * Under the four choices it lists a few templates and the latest workouts, so the usual start is one tap.
 * Editing templates and reading past workouts live on the two tabs next to it.
 */
export default function WorkoutStartPanel() {
  const choices = useLiveQuery(() => loadStartChoices(db), [])
  const { requestStart, dialog } = useStartWorkout()
  const repeatWorkout = useRepeatWorkout()
  const community = useCommunityStats()
  const popularTemplateIds = popularIdsOf(community ?? null)
  const { open, drawers } = useStartDrawers({
    popularTemplateIds,
    onStartTemplate: requestStart,
    onRepeat: repeatWorkout,
    onGuidedStarted: stayHere,
  })

  return (
    <WorkoutTabPage
      overlays={
        <>
          {dialog}
          {drawers}
        </>
      }
    >
      {choices && (
        <>
          <StartChoices choices={choices} onStartEmpty={() => requestStart()} onOpen={open} />
          {choices.workoutCount === 0 && <HowItWorksCard />}
          <StartLists choices={choices} popularTemplateIds={popularTemplateIds} onStartTemplate={requestStart} onRepeat={repeatWorkout} onOpen={open} />
        </>
      )}
    </WorkoutTabPage>
  )
}
