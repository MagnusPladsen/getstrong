import { useState } from 'react'
import { useNavigate } from 'react-router'
import { useWorkoutStatus } from '@/session/use-workout-status'
import { StartWithHelpButton } from '../StartWithHelpButton'
import { GuidedStartSheet } from './GuidedStartSheet'

/**
 * The Start with help button together with the flow it opens, for places outside the start chooser
 * (a new person's Home, an empty History). It shows nothing while a workout is open.
 */
export function GuidedStartEntry({ className }: { className?: string }) {
  const [isOpen, setIsOpen] = useState(false)
  const navigate = useNavigate()
  const workoutStatus = useWorkoutStatus()
  if (workoutStatus !== null) return null

  function openStartedWorkout() {
    setIsOpen(false)
    void navigate('/workout')
  }

  return (
    <>
      <StartWithHelpButton onOpen={() => setIsOpen(true)} className={className} />
      {isOpen && <GuidedStartSheet onClose={() => setIsOpen(false)} onStarted={openStartedWorkout} />}
    </>
  )
}
