import { useLiveQuery } from 'dexie-react-hooks'
import { BookOpen, Calculator, CalendarCheck, ChevronRight, Flame, Newspaper, Settings, Share2, Users } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { db } from '@/db/db'
import { shareText } from '@/lib/share-text'
import type { WeightUnit } from '@/lib/units'
import { cn } from '@/lib/utils'
import { startOfWeek } from '@/progress/weekly-muscle-sets'
import { getSetting } from '@/settings/settings-repo'
import { loadXpInput, useXpProfile } from '@/xp/load-xp'
import { dayNumber, type XpProfile } from '@/xp/xp-engine'
import { closestAchievements, formatLifted, goalFromAchievement, type UpNextGoal } from './xp-format'
import { buildWeekRecap } from './week-recap'
import { getMyProfile, publicProfileUrl } from '@/social/social-api'
import { useAuth } from '@/sync/use-auth'
import { CountBadge } from '@/components/CountBadge'
import { FriendRequestsLink } from '@/social/FriendRequestsLink'
import { formatRequestCount, useIncomingRequestCount } from '@/social/incoming-requests'
import { WeekRecapCard } from './WeekRecapCard'
import { AchievementBadge, LevelRing, UpNextRail, XpBar } from './xp-parts'

const PROFILE_SHARE_TEXT = 'See my GetStrong profile'

interface ShareMessage {
  text: string
  hasSettingsLink?: boolean
}

const LINK_GROUPS = [
  {
    title: 'You',
    links: [
      { to: '/friends', label: 'Friends', description: 'Friend activity and requests', Icon: Users },
      { to: '/journal', label: 'Journal', description: 'Mood, sleep, bodyweight and food', Icon: BookOpen },
      { to: '/protein', label: 'Protein calculator', description: 'How much protein you need each day', Icon: Calculator },
      { to: '/articles', label: 'Articles', description: 'Technique, training plans, health and mindset', Icon: Newspaper },
    ],
  },
  {
    title: 'App',
    links: [{ to: '/settings', label: 'Settings', description: 'Account, units, backup, help and feedback', Icon: Settings }],
  },
]

const HEADER_BUTTON_CLASS = 'flex size-11 shrink-0 items-center justify-center rounded-full border border-border bg-card hover:bg-secondary'
const DAY_MS = 86_400_000
const WEEKDAY_LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S']
const CHART_WEEKS = 8

function weekDots(profile: XpProfile, now: number): { key: number; letter: string; isTrained: boolean }[] {
  const trained = new Set(profile.countedStarts.map(dayNumber))
  const monday = startOfWeek(now)
  return WEEKDAY_LETTERS.map((letter, index) => {
    const day = monday + index * DAY_MS + DAY_MS / 2
    return { key: day, letter, isTrained: trained.has(dayNumber(day)) }
  })
}

function weeklyBars(profile: XpProfile, now: number) {
  const thisWeek = startOfWeek(now)
  return Array.from({ length: CHART_WEEKS }, (_, index) => {
    const start = startOfWeek(thisWeek - (CHART_WEEKS - 1 - index) * 7 * DAY_MS + DAY_MS / 2)
    const end = start + 7 * DAY_MS
    const label = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' }).format(start)
    return { key: String(start), label, value: profile.countedStarts.filter((time) => time >= start && time < end).length }
  })
}

function upNextGoals(profile: XpProfile): UpNextGoal[] {
  const goals = closestAchievements(profile, 4).map(goalFromAchievement)
  const left = profile.weeklyGoal - profile.thisWeekWorkouts
  if (left > 0) {
    goals.splice(1, 0, {
      key: 'weekly-goal',
      Icon: CalendarCheck,
      fill: 'var(--gs-accent)',
      ink: 'var(--gs-on-accent)',
      title: profile.currentWeekStreak > 0 ? 'Keep the streak' : 'Weekly goal',
      left: `${left} ${left === 1 ? 'workout' : 'workouts'} left`,
      reward: 'Bonus XP',
      fraction: profile.thisWeekWorkouts / profile.weeklyGoal,
      to: '/profile/streak',
    })
  }
  return goals.slice(0, 4)
}

function Header({ profile, onShare }: { profile: XpProfile; onShare: () => void }) {
  const { level } = profile
  const xpText = level.levelCostXp === 0 ? 'Max level' : `${level.xpIntoLevel.toLocaleString('en-US')} / ${level.levelCostXp.toLocaleString('en-US')} XP`
  return (
    <header className="flex items-center gap-3">
      <Link to="/profile/level" className="flex flex-1 items-center gap-4 rounded-2xl focus-visible:outline-2 focus-visible:outline-primary">
        <LevelRing fraction={level.fraction} className="size-20">
          <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Level</span>
          <span className="font-display text-3xl font-bold leading-none">{level.level}</span>
        </LevelRing>
        <span className="flex min-w-0 flex-1 flex-col gap-1.5">
          <span className="font-display text-2xl font-bold">{level.rank.name}</span>
          <span className="text-sm text-muted-foreground">{xpText}</span>
          <XpBar fraction={level.fraction} />
        </span>
      </Link>
      <button type="button" onClick={onShare} aria-label="Share profile" className={HEADER_BUTTON_CLASS}>
        <Share2 aria-hidden="true" className="size-5" />
      </button>
      <Link to="/settings" aria-label="Settings" className={HEADER_BUTTON_CLASS}>
        <Settings aria-hidden="true" className="size-5" />
      </Link>
    </header>
  )
}

function StreakCard({ profile, now }: { profile: XpProfile; now: number }) {
  const weeks = profile.currentWeekStreak
  return (
    <Link to="/profile/streak" className="flex items-center gap-4 rounded-2xl bg-card p-4 hover:bg-secondary">
      <Flame aria-hidden="true" className={cn('size-9 shrink-0', weeks > 0 ? 'fill-primary text-primary motion-safe:animate-pulse' : 'text-muted-foreground')} />
      <span className="flex w-20 shrink-0 flex-col">
        <span className="font-display text-3xl font-bold leading-none">{weeks}</span>
        <span className="mt-1 text-xs text-muted-foreground">{weeks === 1 ? 'week' : 'weeks'} streak</span>
      </span>
      <span aria-label={`${profile.thisWeekWorkouts} of ${profile.weeklyGoal} workouts this week`} className="flex flex-1 justify-between">
        {weekDots(profile, now).map((dot) => (
          <span key={dot.key} aria-hidden="true" className="flex flex-col items-center gap-1">
            <span className={cn('size-3.5 rounded-full', dot.isTrained ? 'bg-primary' : 'border-2 border-border')} />
            <span className="text-[10px] text-muted-foreground">{dot.letter}</span>
          </span>
        ))}
      </span>
    </Link>
  )
}

function WeekBars({ bars, goal }: { bars: { key: string; label: string; value: number }[]; goal: number }) {
  const max = Math.max(goal, ...bars.map((bar) => bar.value))
  const goalHeight = `${(goal / max) * 100}%`
  return (
    <span role="img" aria-label={`Workouts per week: ${bars.map((bar) => `${bar.label} ${bar.value}`).join(', ')}`} className="relative mt-2 flex h-14 items-end gap-1.5">
      <span aria-hidden="true" className="absolute inset-x-0 border-t border-dashed border-border" style={{ bottom: goalHeight }} />
      {bars.map((bar, index) => (
        <span
          key={bar.key}
          aria-hidden="true"
          className={cn('flex-1 rounded-t-md', index === bars.length - 1 ? 'bg-primary' : bar.value >= goal ? 'bg-primary/60' : 'bg-muted')}
          style={{ height: `${Math.max(6, (bar.value / max) * 100)}%` }}
        />
      ))}
    </span>
  )
}

function Totals({ profile, unit }: { profile: XpProfile; unit: WeightUnit }) {
  const tiles = [
    { to: '/history', value: profile.stats.workouts.toLocaleString('en-US'), label: 'Workouts' },
    { to: '/profile/lifted', value: formatLifted(profile.stats.volumeKg, unit), label: 'Lifted' },
    { to: '/profile/records', value: profile.stats.records.toLocaleString('en-US'), label: 'Records', isAccent: true },
  ]
  return (
    <section aria-label="Totals" className="grid grid-cols-3 gap-2">
      {tiles.map((tile) => (
        <Link key={tile.to} to={tile.to} className="flex flex-col rounded-2xl bg-card p-3 hover:bg-secondary">
          <span className={cn('truncate font-display text-2xl font-bold', tile.isAccent && 'text-primary')}>{tile.value}</span>
          <span className="text-xs text-muted-foreground">{tile.label} ›</span>
        </Link>
      ))}
    </section>
  )
}

function AchievementsPreview({ profile }: { profile: XpProfile }) {
  const earned = profile.achievements.filter((state) => state.isEarned).sort((first, second) => (second.earnedAt ?? 0) - (first.earnedAt ?? 0))
  const shown = (earned.length > 0 ? earned : closestAchievements(profile, 4)).slice(0, 4)
  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">Achievements</h2>
        <Link to="/profile/achievements" className="flex min-h-11 items-center text-sm font-semibold text-primary">
          {earned.length} of {profile.achievements.length} ›
        </Link>
      </div>
      {shown.length === 0 ? (
        <p className="text-sm text-muted-foreground">Finish a workout to earn your first one.</p>
      ) : (
        <ul className="grid grid-cols-4 gap-2 text-center">
          {shown.map((state) => (
            <li key={state.achievement.id}>
              <Link to={`/profile/achievements/${state.achievement.id}`} className="flex flex-col items-center gap-1.5 rounded-xl py-1">
                <AchievementBadge state={state} size="sm" />
                <span className="line-clamp-2 min-h-[2lh] text-[11px] leading-tight text-muted-foreground">{state.achievement.name}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export default function ProfilePage() {
  const profile = useXpProfile()
  const unit = useLiveQuery(() => getSetting<WeightUnit>(db, 'unit', 'kg'), [])
  const [shareMessage, setShareMessage] = useState<ShareMessage>()
  const auth = useAuth()
  const requestCount = useIncomingRequestCount()
  const [now] = useState(() => Date.now())
  const recap = useLiveQuery(async () => (profile ? buildWeekRecap((await loadXpInput(db, now)).workouts, profile, now) : undefined), [profile, now])
  if (!profile || !unit) return null

  async function handleShare() {
    const mine = auth.status === 'signedIn' ? await getMyProfile().catch(() => null) : null
    if (!mine?.isPublic) {
      setShareMessage({ text: auth.status === 'signedIn' ? 'Make your profile public to share it.' : 'Sign in and make your profile public to share it.', hasSettingsLink: true })
      return
    }
    const outcome = await shareText('My GetStrong profile', PROFILE_SHARE_TEXT, publicProfileUrl(mine.username))
    setShareMessage(outcome === 'copied' ? { text: 'Profile link copied. Paste it anywhere.' } : outcome === 'failed' ? { text: 'Couldn’t share your profile.' } : undefined)
  }

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-4 p-4 lg:max-w-2xl">
      <h1 className="sr-only">Profile</h1>
      <Header profile={profile} onShare={() => void handleShare()} />
      {shareMessage && (
        <p role="status" className="text-sm text-muted-foreground">
          {shareMessage.text}{' '}
          {shareMessage.hasSettingsLink && <Link to="/settings" className="font-medium text-primary">Profile settings</Link>}
        </p>
      )}
      {requestCount > 0 && <FriendRequestsLink count={requestCount} />}
      <StreakCard profile={profile} now={now} />
      {recap && <WeekRecapCard recap={recap} unit={unit} />}
      <section className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">Up next</h2>
          <Link to="/profile/achievements" className="flex min-h-11 items-center text-sm font-semibold text-primary">See all ›</Link>
        </div>
        <UpNextRail goals={upNextGoals(profile)} label="Up next" />
      </section>
      <Totals profile={profile} unit={unit} />
      <Link to="/progress" className="flex flex-col gap-1 rounded-2xl bg-card p-4 hover:bg-secondary">
        <span className="flex justify-between">
          <span className="font-semibold">Workouts per week</span>
          <span className="text-sm text-muted-foreground">Last {CHART_WEEKS} weeks ›</span>
        </span>
        <WeekBars bars={weeklyBars(profile, now)} goal={profile.weeklyGoal} />
      </Link>
      <AchievementsPreview profile={profile} />
      {LINK_GROUPS.map((group) => (
        <nav key={group.title} aria-label={group.title} className="flex flex-col">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">{group.title}</h2>
          <ul className="flex flex-col">
            {group.links.map(({ to, label, description, Icon }) => (
              <li key={to}>
                <Link to={to} className="flex min-h-16 items-center gap-3 border-b border-border py-2">
                  <Icon aria-hidden="true" className="size-5 shrink-0 text-primary" />
                  <span className="flex flex-1 flex-col">
                    <span className="font-medium">{label}</span>
                    <span className="text-sm text-muted-foreground">{to === '/friends' && requestCount > 0 ? formatRequestCount(requestCount) : description}</span>
                  </span>
                  {to === '/friends' && <CountBadge count={requestCount} />}
                  <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      ))}
    </main>
  )
}
