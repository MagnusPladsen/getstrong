import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronRight, CircleHelp, MessageSquarePlus } from 'lucide-react'
import { Link } from 'react-router'
import { type ReactNode } from 'react'
import { db } from '@/db/db'
import type { WeightUnit } from '@/lib/units'
import { cn } from '@/lib/utils'
import { THEMES, type ThemeName } from '@/theme/themes'
import { useTheme } from '@/theme/use-theme'
import AccountSection from './AccountSection'
import { PublicProfileSection } from './PublicProfileSection'
import DataSection from './DataSection'
import ImportOtherAppSection from './ImportOtherAppSection'
import InstallAppSection from './InstallAppSection'
import RestPushSection from './RestPushSection'
import FriendPushSection from './FriendPushSection'
import { useAuth } from '@/sync/use-auth'
import { t } from '@/i18n/translate'
import { LanguagePicker } from './LanguagePicker'
import { getSetting, setSetting } from './settings-repo'
import { DEFAULT_WEEKLY_GOAL, WEEKLY_GOAL_KEY } from '@/xp/load-xp'
import { SwitchRow } from '@/components/SwitchRow'
import { SHARE_COMMUNITY_STATS_SETTING } from '@/community/community-stats'
import { WATER_INTERVAL_MIN, WATER_REMINDER_SETTING } from '@/session/water-reminder'
import { BackButton } from '@/components/BackButton'
import { formatDuration } from '@/lib/parse-number'
import { DEFAULT_REST_SETTING, getDefaultRest, REST_OPTIONS } from '@/rest-timer/rest-options'

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-label={title} className="flex flex-col gap-3">
      <h3 className="font-semibold">{title}</h3>
      {children}
    </section>
  )
}

const GROUPS = [
  { id: 'account', title: 'Account' },
  { id: 'workout', title: 'Workout' },
  { id: 'appearance', title: 'Appearance' },
  { id: 'data', title: 'Data' },
  { id: 'help', title: 'Help' },
] as const

/** A card of related settings with an anchor the jump links at the top point to. */
function SettingsGroup({ id, children }: { id: (typeof GROUPS)[number]['id']; children: ReactNode }) {
  const title = GROUPS.find((group) => group.id === id)?.title
  return (
    <div id={`settings-${id}`} className="flex scroll-mt-4 flex-col gap-6 rounded-2xl bg-card p-4">
      <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{title}</h2>
      {children}
    </div>
  )
}

const HELP_LINKS = [
  { to: '/help', label: 'Help', description: 'How GetStrong works', Icon: CircleHelp },
  { to: '/feedback', label: 'Send feedback', description: 'Report a bug or ask for a feature', Icon: MessageSquarePlus },
]

function HelpLinks() {
  return (
    <ul className="-my-2 flex flex-col">
      {HELP_LINKS.map(({ to, label, description, Icon }) => (
        <li key={to}>
          <Link to={to} className="flex min-h-14 items-center gap-3 border-b border-border py-2 last:border-b-0">
            <Icon aria-hidden="true" className="size-5 shrink-0 text-primary" />
            <span className="flex flex-1 flex-col">
              <span className="font-medium">{label}</span>
              <span className="text-sm text-muted-foreground">{description}</span>
            </span>
            <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
          </Link>
        </li>
      ))}
    </ul>
  )
}

function JumpLinks() {
  return (
    <nav aria-label="Settings groups" className="flex gap-2 overflow-x-auto [scrollbar-width:none]">
      {GROUPS.map((group) => (
        <a key={group.id} href={`#settings-${group.id}`} className="flex min-h-11 shrink-0 items-center rounded-full border border-border px-4 text-sm font-medium">
          {group.title}
        </a>
      ))}
    </nav>
  )
}

const actionButtonClass = 'flex min-h-11 items-center justify-center rounded-full border border-border px-4 font-medium'

function ThemePicker() {
  const { theme, setTheme } = useTheme()
  return (
    <div className="grid grid-cols-2 gap-2 lg:grid-cols-3">
      {(Object.keys(THEMES) as ThemeName[]).map((name) => {
        const { label, colors } = THEMES[name]
        return (
          <button
            key={name}
            type="button"
            aria-pressed={theme === name}
            onClick={() => setTheme(name)}
            className={cn(
              'flex min-h-11 items-center gap-3 rounded-xl border px-3',
              theme === name ? 'border-primary' : 'border-border',
            )}
          >
            <span
              aria-hidden="true"
              className="size-6 rounded-full border border-border"
              style={{ background: `linear-gradient(135deg, ${colors.bg} 50%, ${colors.accent} 50%)` }}
            />
            {label}
          </button>
        )
      })}
    </div>
  )
}

function UnitSelect({ unit }: { unit: WeightUnit }) {
  return (
    <label className="flex items-center justify-between gap-3">
      <span className="flex flex-col">
        Weight unit
        <span className="text-sm text-muted-foreground">Used for every weight in the app.</span>
      </span>
      <select
        value={unit}
        onChange={(event) => void setSetting(db, 'unit', event.target.value as WeightUnit)}
        className="min-h-11 rounded-lg border border-border bg-card px-3"
      >
        <option value="kg">kg</option>
        <option value="lb">lb</option>
      </select>
    </label>
  )
}

function RestDefaultSelect({ seconds }: { seconds: number }) {
  return (
    <label className="flex items-center justify-between gap-3">
      Rest timer default
      <select
        value={seconds}
        onChange={(event) => void setSetting(db, DEFAULT_REST_SETTING, Number(event.target.value))}
        className="min-h-11 rounded-lg border border-border bg-card px-3"
      >
        {REST_OPTIONS.map((option) => (
          <option key={option} value={option}>
            {formatDuration(option)}
          </option>
        ))}
      </select>
    </label>
  )
}

const WEEKLY_GOAL_OPTIONS = [1, 2, 3, 4, 5, 6, 7]

function WeeklyGoalSelect({ goal }: { goal: number }) {
  return (
    <label className="flex items-center justify-between gap-3">
      <span className="flex flex-col">
        Weekly goal
        <span className="text-sm text-muted-foreground">Workouts a week for your week streak and its bonus XP.</span>
      </span>
      <select
        value={goal}
        onChange={(event) => void setSetting(db, WEEKLY_GOAL_KEY, Number(event.target.value))}
        className="min-h-11 rounded-lg border border-border bg-card px-3"
      >
        {WEEKLY_GOAL_OPTIONS.map((option) => (
          <option key={option} value={option}>
            {option} a week
          </option>
        ))}
      </select>
    </label>
  )
}

export default function SettingsPage() {
  const preferences = useLiveQuery(async () => ({
    unit: await getSetting<WeightUnit>(db, 'unit', 'kg'),
    restSeconds: await getDefaultRest(db),
    showRpe: await getSetting<boolean>(db, 'showRpe', false),
    hasWaterReminders: await getSetting<boolean>(db, WATER_REMINDER_SETTING, true),
    weeklyGoal: await getSetting<number>(db, WEEKLY_GOAL_KEY, DEFAULT_WEEKLY_GOAL),
    isSharingStats: await getSetting<boolean>(db, SHARE_COMMUNITY_STATS_SETTING, true),
  }), [])
  const isSignedIn = useAuth().status === 'signedIn'
  if (preferences === undefined) return null

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-6 p-4 lg:max-w-2xl">
      <BackButton fallback="/profile" label="Profile" />
      <h1 className="text-2xl font-bold">Settings</h1>
      <JumpLinks />
      <SettingsGroup id="account">
        <AccountSection />
        {isSignedIn && (
          <>
            <Section title="Public profile">
              <PublicProfileSection />
            </Section>
            <Section title="Friend notifications">
              <FriendPushSection />
            </Section>
          </>
        )}
        <Section title="Community">
          <SwitchRow
            label="Share my training in community stats"
            description="When you sync, the exercises and built-in templates you use add to the Popular lists for everyone. Only totals are shown, never who did what, and custom exercises are never shared."
            isOn={preferences.isSharingStats}
            onChange={(isOn) => void setSetting(db, SHARE_COMMUNITY_STATS_SETTING, isOn)}
          />
        </Section>
        <Section title="Install app">
          <InstallAppSection actionButtonClass={actionButtonClass} />
        </Section>
      </SettingsGroup>
      <SettingsGroup id="workout">
        <Section title="Units">
          <UnitSelect unit={preferences.unit} />
        </Section>
        <Section title="Goals and reminders">
          <WeeklyGoalSelect goal={preferences.weeklyGoal} />
          <SwitchRow
            label="Track RPE"
            description="RPE means how hard a set felt. Adds a column to rate each set: 10 = nothing left, 8 = two more reps left."
            isOn={preferences.showRpe}
            onChange={(isOn) => void setSetting(db, 'showRpe', isOn)}
          />
          <SwitchRow
            label="Water reminders"
            description={`A nudge to drink every ${WATER_INTERVAL_MIN} minutes of a workout. You can also mute it in a single workout.`}
            isOn={preferences.hasWaterReminders}
            onChange={(isOn) => void setSetting(db, WATER_REMINDER_SETTING, isOn)}
          />
        </Section>
        <Section title="Rest timer">
          <RestDefaultSelect seconds={preferences.restSeconds} />
          <RestPushSection />
        </Section>
      </SettingsGroup>
      <SettingsGroup id="appearance">
        <Section title={t('settings.language.title')}>
          <LanguagePicker />
        </Section>
        <Section title="Theme">
          <ThemePicker />
        </Section>
      </SettingsGroup>
      <SettingsGroup id="data">
        <DataSection actionButtonClass={actionButtonClass} />
        <Section title="Import from another app">
          <ImportOtherAppSection actionButtonClass={actionButtonClass} />
        </Section>
      </SettingsGroup>
      <SettingsGroup id="help">
        <HelpLinks />
      </SettingsGroup>
    </main>
  )
}
