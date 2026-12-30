import { t } from '@/i18n/translate'
import { cn } from '@/lib/utils'
import { TIER_INFO } from '@/xp/achievements'
import { RANKS } from '@/xp/levels'
import { useXpProfile } from '@/xp/load-xp'
import { CAPS, XP } from '@/xp/xp-engine'
import { DetailPage, LevelRing } from './xp-parts'

function xpRules(): { what: string; xp: string }[] {
  const range = (from: number, to: number): string => t('profile.level.range', { from, to })
  return [
    { what: t('profile.level.rules.finish'), xp: `+${XP.finish}` },
    { what: t('profile.level.rules.set', { warmup: XP.warmupSet }), xp: `+${XP.workingSet}` },
    { what: t('profile.level.rules.exercise', { newExercise: XP.newExercise }), xp: `+${XP.exercise}` },
    { what: t('profile.level.rules.record', { max: CAPS.recordsPerWorkout }), xp: `+${XP.record}` },
    { what: t('profile.level.rules.beatLast'), xp: `+${XP.beatLast}` },
    { what: t('profile.level.rules.dayStreak'), xp: range(XP.dayStreakPerDay * 2, XP.dayStreakMax) },
    { what: t('profile.level.rules.weeklyGoal'), xp: range(XP.weeklyGoalBase, XP.weeklyGoalMax) },
    {
      what: t('profile.level.rules.achievements', { from: TIER_INFO.common.label, to: TIER_INFO.legendary.label }),
      xp: range(TIER_INFO.common.xp, TIER_INFO.legendary.xp),
    },
  ]
}

export default function LevelPage() {
  const profile = useXpProfile()
  if (!profile) return <DetailPage title={t('profile.level.title')}>{null}</DetailPage>
  const { level } = profile
  const nextText = level.levelCostXp === 0 ? t('profile.level.maxReached') : t('profile.level.toNext', { xp: level.xpToNext, level: level.level + 1 })
  return (
    <DetailPage title={t('profile.level.title')}>
      <LevelRing fraction={level.fraction} strokeWidth={7} className="size-40 self-center">
        <span className="text-xs font-bold uppercase tracking-widest text-muted-foreground">{t('profile.level.ringLabel')}</span>
        <span className="font-display text-5xl font-bold leading-none">{level.level}</span>
      </LevelRing>
      <p className="text-center text-muted-foreground">
        <strong className="text-foreground">{level.rank.name}</strong> · {nextText}
        <br />
        {t('profile.level.total', { xp: profile.totalXp })}
        {level.nextRank && ` · ${t('profile.level.nextRank', { rank: level.nextRank.name, level: level.nextRank.fromLevel })}`}
      </p>
      <section className="flex flex-col gap-2 rounded-2xl bg-card p-4">
        <h2 className="font-semibold">{t('profile.level.howTitle')}</h2>
        <ul className="flex flex-col gap-1.5 text-sm">
          {xpRules().map((rule) => (
            <li key={rule.what} className="flex justify-between gap-3">
              <span>{rule.what}</span>
              <span className="whitespace-nowrap font-bold text-primary">{rule.xp}</span>
            </li>
          ))}
        </ul>
        <p className="text-xs text-muted-foreground">
          {t('profile.level.footnote', { min: CAPS.minSetsToCount, max: CAPS.setsPerWorkout })}
        </p>
      </section>
      <section className="flex flex-col gap-2 rounded-2xl bg-card p-4">
        <h2 className="font-semibold">{t('profile.level.ranksTitle')}</h2>
        <ul className="grid grid-cols-3 gap-2 text-sm">
          {RANKS.map((rank) => {
            const isCurrent = rank.key === level.rank.key
            const isReached = rank.fromLevel <= level.level
            return (
              <li
                key={rank.key}
                aria-current={isCurrent ? 'true' : undefined}
                className={cn(
                  'rounded-xl bg-background px-2 py-1.5',
                  isCurrent ? 'border border-primary font-bold text-primary' : isReached ? 'text-foreground' : 'text-muted-foreground',
                )}
              >
                {t('profile.level.rankItem', { rank: rank.name, level: rank.fromLevel })}
              </li>
            )
          })}
        </ul>
      </section>
    </DetailPage>
  )
}
