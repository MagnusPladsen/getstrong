import { useLiveQuery } from 'dexie-react-hooks'
import { Check, ChevronRight, CircleHelp, MessageSquarePlus, Sparkles } from 'lucide-react'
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
import { VersionSection } from './VersionSection'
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
    <section aria-label={title} className="flex flex-col gap-4">
      <h3 className="font-semibold">{title}</h3>
      {children}
    </section>
  )
}

const GROUP_IDS = ['account', 'workout', 'appearance', 'data', 'help'] as const
type GroupId = (typeof GROUP_IDS)[number]

/** A card of related settings with an anchor the jump links at the top point to. */
function SettingsGroup({ id, children }: { id: GroupId; children: ReactNode }) {
  return (
    <div id={`settings-${id}`} className="flex scroll-mt-4 flex-col gap-6 rounded-2xl bg-card p-4">
      <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t(`settings.groups.${id}`)}</h2>
      {children}
    </div>
  )
}

function helpLinks() {
  return [
    { to: '/whats-new', label: t('settings.helpLinks.whatsNew'), description: t('settings.helpLinks.whatsNewDescription'), Icon: Sparkles },
    { to: '/help', label: t('settings.helpLinks.help'), description: t('settings.helpLinks.helpDescription'), Icon: CircleHelp },
    { to: '/feedback', label: t('settings.helpLinks.feedback'), description: t('settings.helpLinks.feedbackDescription'), Icon: MessageSquarePlus },
  ]
}

function HelpLinks() {
  return (
    <ul className="-my-2 flex flex-col">
      {helpLinks().map(({ to, label, description, Icon }) => (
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
    <nav aria-label={t('settings.page.jumpLinks')} className="flex gap-2 overflow-x-auto [scrollbar-width:none]">
      {GROUP_IDS.map((id) => (
        <a key={id} href={`#settings-${id}`} className="flex min-h-11 shrink-0 items-center rounded-full border border-border px-4 text-sm font-medium">
          {t(`settings.groups.${id}`)}
        </a>
      ))}
    </nav>
  )
}

const actionButtonClass = 'flex min-h-11 items-center justify-center rounded-full border border-border px-4 font-medium'

/** One tile per theme, painted in that theme's own colours, so the tile is the preview. */
function ThemePicker() {
  const { theme, setTheme } = useTheme()
  return (
    <div className="grid grid-cols-2 gap-2 min-[420px]:grid-cols-3">
      {(Object.keys(THEMES) as ThemeName[]).map((name) => {
        const { label, colors } = THEMES[name]
        const isCurrent = theme === name
        return (
          <button
            key={name}
            type="button"
            aria-pressed={isCurrent}
            onClick={() => setTheme(name)}
            style={{ background: colors.bg, color: colors.text, borderColor: isCurrent ? colors.accent : colors.border }}
            className={cn(
              'flex min-h-16 min-w-0 flex-col justify-between gap-2 rounded-xl border-2 p-2.5 text-left text-sm leading-tight font-medium',
              isCurrent && 'ring-2 ring-foreground ring-offset-2 ring-offset-card',
            )}
          >
            <span className="flex w-full items-start justify-between gap-1">
              <span className="min-w-0 break-words">{label}</span>
              {isCurrent && <Check aria-hidden="true" className="size-4 shrink-0" style={{ color: colors.accent }} />}
            </span>
            <span aria-hidden="true" className="flex items-center gap-1">
              <span className="h-2.5 w-8 rounded-full" style={{ background: colors.accent }} />
              <span className="h-2.5 w-4 rounded-full" style={{ background: colors.rest }} />
              <span className="h-2.5 w-4 rounded-full border" style={{ background: colors.surface, borderColor: colors.border }} />
            </span>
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
        {t('settings.unit.label')}
        <span className="text-sm text-muted-foreground">{t('settings.unit.hint')}</span>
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
      {t('settings.restDefault.label')}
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
    <label className="flex items-center justify-between gap-3 max-[359px]:flex-col max-[359px]:items-stretch max-[359px]:gap-2">
      <span className="flex flex-col">
        {t('settings.weeklyGoal.label')}
        <span className="text-sm text-muted-foreground">{t('settings.weeklyGoal.hint')} {t('xp.tips.workouts')}</span>
      </span>
      <select
        value={goal}
        onChange={(event) => void setSetting(db, WEEKLY_GOAL_KEY, Number(event.target.value))}
        className="min-h-11 rounded-lg border border-border bg-card px-3"
      >
        {WEEKLY_GOAL_OPTIONS.map((option) => (
          <option key={option} value={option}>
            {t('settings.weeklyGoal.option', { count: option })}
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
  if (preferences === undefined) {
    return (
      <main className="mx-auto flex max-w-xl flex-col gap-6 p-4 lg:max-w-2xl">
        <BackButton fallback="/profile" label={t('settings.page.back')} />
        <h1 className="text-2xl font-bold">{t('settings.page.title')}</h1>
        <JumpLinks />
      </main>
    )
  }

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-6 p-4 lg:max-w-2xl">
      <BackButton fallback="/profile" label={t('settings.page.back')} />
      <h1 className="text-2xl font-bold">{t('settings.page.title')}</h1>
      <JumpLinks />
      <SettingsGroup id="account">
        <AccountSection />
        {isSignedIn && (
          <>
            <Section title={t('settings.sections.publicProfile')}>
              <PublicProfileSection />
            </Section>
            <Section title={t('settings.sections.friendNotifications')}>
              <FriendPushSection />
            </Section>
          </>
        )}
        <Section title={t('settings.sections.community')}>
          <SwitchRow
            label={t('settings.community.label')}
            description={t('settings.community.description')}
            isOn={preferences.isSharingStats}
            onChange={(isOn) => void setSetting(db, SHARE_COMMUNITY_STATS_SETTING, isOn)}
          />
        </Section>
      </SettingsGroup>
      <SettingsGroup id="workout">
        <Section title={t('settings.sections.units')}>
          <UnitSelect unit={preferences.unit} />
        </Section>
        <Section title={t('settings.sections.goalsAndReminders')}>
          <WeeklyGoalSelect goal={preferences.weeklyGoal} />
          <SwitchRow
            label={t('settings.rpe.label')}
            description={t('settings.rpe.description')}
            isOn={preferences.showRpe}
            onChange={(isOn) => void setSetting(db, 'showRpe', isOn)}
          />
          <SwitchRow
            label={t('settings.water.label')}
            description={t('settings.water.description', { minutes: WATER_INTERVAL_MIN })}
            isOn={preferences.hasWaterReminders}
            onChange={(isOn) => void setSetting(db, WATER_REMINDER_SETTING, isOn)}
          />
        </Section>
        <Section title={t('settings.sections.restTimer')}>
          <RestDefaultSelect seconds={preferences.restSeconds} />
          <RestPushSection />
        </Section>
      </SettingsGroup>
      <SettingsGroup id="appearance">
        <Section title={t('settings.sections.theme')}>
          <ThemePicker />
        </Section>
        <Section title={t('settings.language.title')}>
          <LanguagePicker />
        </Section>
      </SettingsGroup>
      <SettingsGroup id="data">
        <DataSection actionButtonClass={actionButtonClass} />
        <Section title={t('settings.sections.importOtherApp')}>
          <ImportOtherAppSection actionButtonClass={actionButtonClass} />
        </Section>
      </SettingsGroup>
      <SettingsGroup id="help">
        <HelpLinks />
        <Section title={t('settings.sections.installApp')}>
          <InstallAppSection actionButtonClass={actionButtonClass} />
        </Section>
      </SettingsGroup>
      <VersionSection />
    </main>
  )
}
