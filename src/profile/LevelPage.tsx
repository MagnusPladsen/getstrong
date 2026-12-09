import { cn } from '@/lib/utils'
import { RANKS } from '@/xp/levels'
import { useXpProfile } from '@/xp/load-xp'
import { CAPS, XP } from '@/xp/xp-engine'
import { DetailPage, LevelRing } from './xp-parts'

const XP_RULES = [
  { what: 'Finish a workout', xp: `+${XP.finish}` },
  { what: 'Each completed set (warm-up +2)', xp: `+${XP.workingSet}` },
  { what: `Each exercise (first time ever +${XP.newExercise})`, xp: `+${XP.exercise}` },
  { what: `Personal record (up to ${CAPS.recordsPerWorkout} a workout)`, xp: `+${XP.record}` },
  { what: 'Beat your last time', xp: `+${XP.beatLast}` },
  { what: 'Day streak, per day', xp: `+${XP.dayStreakPerDay * 2} to +${XP.dayStreakMax}` },
  { what: 'Weekly goal streak', xp: `+${XP.weeklyGoalBase} to +${XP.weeklyGoalMax}` },
  { what: 'Achievements, Common to Legendary', xp: '+50 to +2,500' },
]

export default function LevelPage() {
  const profile = useXpProfile()
  if (!profile) return null
  const { level } = profile
  const nextText = level.levelCostXp === 0 ? 'Max level reached' : `${level.xpToNext.toLocaleString('en-US')} XP to level ${level.level + 1}`
  return (
    <DetailPage title="Level">
      <LevelRing fraction={level.fraction} strokeWidth={7} className="size-40 self-center">
        <span className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Level</span>
        <span className="font-display text-5xl font-bold leading-none">{level.level}</span>
      </LevelRing>
      <p className="text-center text-muted-foreground">
        <strong className="text-foreground">{level.rank.name}</strong> · {nextText}
        <br />
        {profile.totalXp.toLocaleString('en-US')} XP in total
        {level.nextRank && ` · ${level.nextRank.name} at level ${level.nextRank.fromLevel}`}
      </p>
      <section className="flex flex-col gap-2 rounded-2xl bg-card p-4">
        <h2 className="font-semibold">How you earn XP</h2>
        <ul className="flex flex-col gap-1.5 text-sm">
          {XP_RULES.map((rule) => (
            <li key={rule.what} className="flex justify-between gap-3">
              <span>{rule.what}</span>
              <span className="whitespace-nowrap font-bold text-primary">{rule.xp}</span>
            </li>
          ))}
        </ul>
        <p className="text-xs text-muted-foreground">
          A workout needs {CAPS.minSetsToCount} completed sets to count. Up to {CAPS.setsPerWorkout} sets count per workout.
        </p>
      </section>
      <section className="flex flex-col gap-2 rounded-2xl bg-card p-4">
        <h2 className="font-semibold">Ranks</h2>
        <ul className="grid grid-cols-3 gap-2 text-sm">
          {RANKS.map((rank) => {
            const isCurrent = rank.name === level.rank.name
            const isReached = rank.fromLevel <= level.level
            return (
              <li
                key={rank.name}
                aria-current={isCurrent ? 'true' : undefined}
                className={cn(
                  'rounded-xl bg-background px-2 py-1.5',
                  isCurrent ? 'border border-primary font-bold text-primary' : isReached ? 'text-foreground' : 'text-muted-foreground',
                )}
              >
                {rank.name} · {rank.fromLevel}
              </li>
            )
          })}
        </ul>
      </section>
    </DetailPage>
  )
}
