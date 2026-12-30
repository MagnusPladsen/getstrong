import { Flame } from 'lucide-react'
import { ArticleTeaser } from '@/help/ArticleTeaser'
import { useState } from 'react'
import { intlLocale, t } from '@/i18n/translate'
import { Link } from 'react-router'
import { ConsistencyGrid } from '@/progress/ConsistencyGrid'
import { localDayKey } from '@/progress/stats'
import { useXpProfile } from '@/xp/load-xp'
import { XP } from '@/xp/xp-engine'
import { DetailPage } from './xp-parts'

export default function StreakPage() {
  const profile = useXpProfile()
  const [now] = useState(() => Date.now())
  if (!profile) return <DetailPage title={t('profile.streak.title')}>{null}</DetailPage>
  const weeks = profile.currentWeekStreak
  const left = Math.max(0, profile.weeklyGoal - profile.thisWeekWorkouts)
  const nextBonus = Math.min(XP.weeklyGoalBase + XP.weeklyGoalPerWeek * weeks, XP.weeklyGoalMax)
  const stats = [
    { label: t('profile.streak.dayStreak'), value: t('profile.streak.days', { count: profile.currentDayStreak }) },
    { label: t('profile.streak.longestWeeks'), value: profile.stats.bestWeekStreak.toLocaleString(intlLocale()) },
    { label: t('profile.streak.longestDays'), value: profile.stats.bestDayStreak.toLocaleString(intlLocale()) },
  ]
  return (
    <DetailPage title={t('profile.streak.title')}>
      <section className="flex flex-col items-center gap-1 rounded-2xl bg-card p-6 text-center">
        <Flame aria-hidden="true" className="size-12 fill-primary text-primary motion-safe:animate-pulse" />
        <p className="font-display text-6xl font-bold leading-none">{weeks}</p>
        <p className="font-semibold">{t('profile.streak.weekStreak', { count: weeks })}</p>
        <p className="text-sm text-muted-foreground">
          {left === 0
            ? t('profile.streak.goalHit', { done: profile.thisWeekWorkouts, goal: profile.weeklyGoal })
            : t('profile.streak.moreThisWeek', { count: left, xp: nextBonus })}
        </p>
      </section>
      <ConsistencyGrid trainedDays={new Set(profile.countedStarts.map(localDayKey))} now={now} isStreakShown={false} />
      <section aria-label={t('profile.streak.recordsLabel')} className="grid grid-cols-3 gap-2">
        {stats.map((stat) => (
          <div key={stat.label} className="flex flex-col justify-between gap-1 rounded-2xl bg-card p-3">
            <p className="text-xs text-muted-foreground">{stat.label}</p>
            <p className="font-display text-xl font-bold whitespace-nowrap max-[359px]:text-lg">{stat.value}</p>
          </div>
        ))}
      </section>
      <p className="text-sm text-muted-foreground">
        {t('profile.streak.explain', { count: profile.weeklyGoal })}{' '}
        <Link to="/settings" className="text-primary underline">{t('profile.streak.changeGoal')}</Link>. {t('profile.streak.restDays')} {t('xp.tips.workouts')}
      </p>
      <ArticleTeaser slug="building-a-training-habit" />
    </DetailPage>
  )
}
