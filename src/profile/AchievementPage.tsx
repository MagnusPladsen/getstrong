import { Check } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { NotFoundMessage } from '@/components/NotFoundMessage'
import { t } from '@/i18n/translate'
import { seriesName, TIER_INFO } from '@/xp/achievements'
import { useXpProfile } from '@/xp/load-xp'
import { achievementLeft, formatEarnedDate } from './xp-format'
import { AchievementBadge, DetailPage, TierChip } from './xp-parts'

export default function AchievementPage() {
  const { achievementId = '' } = useParams()
  const profile = useXpProfile()
  if (!profile) return <DetailPage title={t('profile.achievement.title')} backLabel={t('profile.achievement.back')} backTo="/profile/achievements">{null}</DetailPage>
  const state = profile.achievements.find((candidate) => candidate.achievement.id === achievementId)
  if (!state) return <NotFoundMessage title={t('profile.achievement.notFound')} backTo="/profile/achievements" backLabel={t('profile.achievement.allAchievements')} />
  const { achievement } = state
  const series = profile.achievements.filter((candidate) => candidate.achievement.series === achievement.series)
  const tier = TIER_INFO[achievement.tier]
  return (
    <DetailPage title={t('profile.achievement.title')} backLabel={t('profile.achievement.back')} backTo="/profile/achievements">
      <section className="flex flex-col items-center gap-3 text-center">
        <AchievementBadge state={state} size="lg" />
        <TierChip state={state} />
        <h2 className="font-display text-2xl font-bold">{achievement.name}</h2>
        <p className="text-muted-foreground">{achievement.description}</p>
      </section>
      <section className="rounded-2xl bg-card p-4">
        {state.isEarned ? (
          <p className="flex items-center gap-3 font-semibold">
            <span className="flex size-7 items-center justify-center rounded-full bg-primary text-primary-foreground">
              <Check aria-hidden="true" className="size-4" strokeWidth={3} />
            </span>
            {state.earnedAt ? t('profile.achievement.earnedOn', { date: formatEarnedDate(state.earnedAt) }) : t('profile.achievement.earned')}
          </p>
        ) : (
          <div className="flex flex-col gap-2">
            <p className="flex justify-between text-sm">
              <span className="font-semibold">{t('profile.achievement.notEarned')}</span>
              <span className="text-muted-foreground">
                {t('profile.achievement.progress', { value: achievement.formatProgress(state.value), target: achievement.formatProgress(achievement.target) })} · {achievementLeft(state)}
              </span>
            </p>
            <div
              role="progressbar"
              aria-label={t('profile.achievement.progressLabel', { name: achievement.name })}
              aria-valuenow={Math.round(state.fraction * 100)}
              aria-valuemin={0}
              aria-valuemax={100}
              className="h-2.5 overflow-hidden rounded-full bg-muted"
            >
              <div className="h-full rounded-full" style={{ width: `${Math.round(state.fraction * 100)}%`, background: tier.fill }} />
            </div>
          </div>
        )}
      </section>
      {!state.isEarned && (
        <section className="rounded-2xl bg-card p-4">
          <h3 className="text-sm text-muted-foreground">{t('profile.achievement.howTo')}</h3>
          <p className="mt-1">{achievement.tip}</p>
        </section>
      )}
      {series.length > 1 && (
        <section className="flex flex-col gap-2 rounded-2xl bg-card p-4">
          <h3 className="text-sm text-muted-foreground">{t('profile.achievement.partOf', { series: seriesName(achievement.series) })}</h3>
          <ul className="flex flex-wrap gap-2">
            {series.map((step) => (
              <li key={step.achievement.id}>
                <Link
                  to={`/profile/achievements/${step.achievement.id}`}
                  aria-current={step.achievement.id === achievement.id ? 'page' : undefined}
                  className="flex min-h-9 items-center gap-1.5 rounded-full border border-border px-3 text-sm aria-[current=page]:border-primary"
                >
                  <span aria-hidden="true" className="size-2.5 rounded-full" style={{ background: step.isEarned ? TIER_INFO[step.achievement.tier].fill : 'var(--muted)' }} />
                  {step.achievement.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </DetailPage>
  )
}
