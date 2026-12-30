import { useEffect } from 'react'
import { useLocation } from 'react-router'
import { db } from '@/db/db'
import { useWorkoutStatus } from '@/session/use-workout-status'
import { isFirstRunBlocked } from './first-run-blocked'
import { startFirstRun, useFirstRun } from './first-run-store'
import { LanguageSheet } from './LanguageSheet'
import { WhatsNewSheet } from './WhatsNewSheet'

/**
 * The sheets a person meets on launch, one at a time: first the language question (once per device),
 * then what is new since the last visit. Both wait while a workout is on screen.
 */
export function FirstRunHost() {
  const { isLanguageQuestionOpen, unseen } = useFirstRun()
  const { pathname } = useLocation()
  const workoutStatus = useWorkoutStatus()
  useEffect(() => void startFirstRun(db), [])

  if (isFirstRunBlocked(pathname, workoutStatus)) return null
  if (isLanguageQuestionOpen) return <LanguageSheet />
  // The What's new page already lists everything and marks it seen.
  if (unseen.length > 0 && pathname !== '/whats-new') return <WhatsNewSheet items={unseen} />
  return null
}
