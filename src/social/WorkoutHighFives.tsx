import { Hand } from 'lucide-react'
import { intlLocale, t } from '@/i18n/translate'
import { highFiversForWorkout } from './high-fives'
import { useHighFives } from './use-high-fives'

/** "High-fived by @anna and @bodil" on one of your workouts. Renders nothing without high-fives. */
export function WorkoutHighFives({ startedAt }: { startedAt: number }) {
  const state = useHighFives()
  if (state.status !== 'ready') return null
  const usernames = highFiversForWorkout(state.highFives, startedAt)
  if (usernames.length === 0) return null
  const names = usernames.map((username) => `@${username}`)
  const text = new Intl.ListFormat(intlLocale(), { type: 'conjunction' }).format(names)

  return (
    <p className="flex items-center gap-2 rounded-xl bg-primary/10 px-4 py-3 text-sm font-medium text-foreground">
      <Hand aria-hidden="true" className="size-4 shrink-0 text-primary" />
      {t('social.highFive.byFriends', { names: text })}
    </p>
  )
}
