import { createElement, type ReactNode } from 'react'
import { Link } from 'react-router'
import { BackButton } from '@/components/BackButton'
import { t } from '@/i18n/translate'
import { cn } from '@/lib/utils'
import { achievementIcon, badgeValue } from './achievement-icons'
import { TIER_INFO } from '@/xp/achievements'
import type { AchievementState } from '@/xp/xp-engine'
import type { UpNextGoal } from './xp-format'

const RING_RADIUS = 45
const RING_LENGTH = 2 * Math.PI * RING_RADIUS

interface LevelRingProps {
  fraction: number
  className?: string
  strokeWidth?: number
  children?: ReactNode
}

/** A ring that fills with the progress through the current level. Decorative: callers state the numbers in text. */
export function LevelRing({ fraction, className, strokeWidth = 8, children }: LevelRingProps) {
  const offset = RING_LENGTH * (1 - Math.min(1, Math.max(0, fraction)))
  return (
    <span className={cn('relative inline-flex shrink-0 items-center justify-center', className)}>
      <svg viewBox="0 0 100 100" aria-hidden="true" className="absolute inset-0 size-full -rotate-90">
        <circle cx="50" cy="50" r={RING_RADIUS} fill="none" strokeWidth={strokeWidth} className="stroke-muted" />
        <circle
          cx="50"
          cy="50"
          r={RING_RADIUS}
          fill="none"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={RING_LENGTH}
          strokeDashoffset={offset}
          className="stroke-primary transition-[stroke-dashoffset] duration-700 ease-out motion-reduce:transition-none"
        />
      </svg>
      <span className="relative flex flex-col items-center">{children}</span>
    </span>
  )
}

export function XpBar({ fraction, className }: { fraction: number; className?: string }) {
  return (
    <span aria-hidden="true" className={cn('block h-1.5 overflow-hidden rounded-full bg-muted', className)}>
      <span className="block h-full rounded-full bg-primary transition-[width] duration-700 ease-out" style={{ width: `${Math.round(fraction * 100)}%` }} />
    </span>
  )
}

const BADGE_SIZES = {
  sm: { circle: 'size-12', icon: 'size-5', value: undefined },
  md: { circle: 'size-16', icon: 'size-6', value: 'text-[11px]' },
  lg: { circle: 'size-28', icon: 'size-11', value: 'text-lg' },
} as const

interface AchievementBadgeProps {
  state: AchievementState
  size?: keyof typeof BADGE_SIZES
}

/** The tier colour pulled toward the text colour, so a locked badge still shows on the light themes. */
function lockedInk(fill: string): string {
  return `color-mix(in srgb, ${fill} 55%, var(--foreground))`
}

/** Round badge in the tier colour; dashed outline while still locked. */
export function AchievementBadge({ state, size = 'md' }: AchievementBadgeProps) {
  const tier = TIER_INFO[state.achievement.tier]
  const sizing = BADGE_SIZES[size]
  const value = sizing.value ? badgeValue(state.achievement.short) : ''
  const style = state.isEarned
    ? { background: tier.fill, color: tier.ink, boxShadow: size === 'lg' ? `0 0 40px ${tier.fill}66` : undefined }
    : { borderColor: lockedInk(tier.fill), color: lockedInk(tier.fill) }
  return (
    <span
      aria-hidden="true"
      style={style}
      className={cn(
        'mx-auto flex shrink-0 flex-col items-center justify-center gap-0.5 rounded-full font-display font-bold leading-none',
        sizing.circle,
        state.isEarned ? 'border border-foreground/15' : 'border-2 border-dashed opacity-75',
      )}
    >
      {createElement(achievementIcon(state.achievement), { className: sizing.icon, strokeWidth: 2.25 })}
      {value && <span className={cn('tabular-nums', sizing.value)}>{value}</span>}
    </span>
  )
}

export function TierChip({ state }: { state: AchievementState }) {
  const tier = TIER_INFO[state.achievement.tier]
  return (
    <span className="rounded-full px-3 py-1 text-sm font-bold" style={{ background: tier.fill, color: tier.ink }}>
      {t('profile.tierChip', { tier: tier.label, xp: tier.xp })}
    </span>
  )
}

export function UpNextRail({ goals, label }: { goals: UpNextGoal[]; label: string }) {
  if (goals.length === 0) return null
  return (
    <ul aria-label={label} className="-mx-4 flex snap-x items-stretch gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
      {goals.map((goal) => (
        <li key={goal.key} className="flex shrink-0 snap-start">
          <Link to={goal.to} className="flex w-40 flex-col justify-between gap-2 rounded-2xl bg-card p-3 hover:bg-secondary focus-visible:outline-2 focus-visible:outline-primary">
            <span className="flex items-center gap-2">
              <span aria-hidden="true" style={{ background: goal.fill, color: goal.ink }} className="flex size-8 shrink-0 items-center justify-center rounded-full">
                <goal.Icon className="size-4" strokeWidth={2.25} />
              </span>
              <span className="line-clamp-2 text-sm font-semibold leading-tight">{goal.title}</span>
            </span>
            <span aria-hidden="true" className="block h-1 overflow-hidden rounded-full bg-muted">
              <span className="block h-full rounded-full" style={{ width: `${Math.round(goal.fraction * 100)}%`, background: goal.fill }} />
            </span>
            <span className="flex items-end justify-between gap-2 text-xs">
              <span className="line-clamp-2 text-muted-foreground">{goal.left}</span>
              <span className="shrink-0 whitespace-nowrap font-bold text-primary">{goal.reward}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}

export function DetailPage({ title, children, backLabel, backTo = '/profile' }: { title: string; children: ReactNode; backLabel?: string; backTo?: string }) {
  return (
    <main className="mx-auto flex max-w-xl flex-col gap-6 p-4 lg:max-w-2xl">
      <BackButton fallback={backTo} label={backLabel ?? t('profile.title')} />
      <h1 className="font-display text-2xl font-bold">{title}</h1>
      {children}
    </main>
  )
}
