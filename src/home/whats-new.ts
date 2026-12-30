import type { TranslationKey } from '@/i18n/translate'

export interface WhatsNewItem {
  id: string
  /** The day the entry was released, as an ISO date ('2026-12-29'). Entries that share a date form one release. */
  since: string
  textKey: TranslationKey
  to: string
}

/**
 * Newest first, set `since` to the release date. Add one line here (and its text in every language under
 * `home.whatsNew.items`) whenever a feature ships. Entries with the same `since` are one release.
 *
 * Three places read this list:
 * - the "What's new" sheet after an update shows the entries newer than the release this device last saw,
 * - the `/whats-new` page lists everything, grouped by release date,
 * - the Home banner rotates through the newest WHATS_NEW_COUNT entries of the last BANNER_RELEASES releases.
 *
 * A device remembers the newest `since` it has seen, so an entry added later under an old date is never announced.
 */
export const WHATS_NEW: WhatsNewItem[] = [
  { id: 'start-chooser', since: '2026-12-29', textKey: 'home.whatsNew.items.startChooser', to: '/' },
  { id: 'next-set', since: '2026-12-29', textKey: 'home.whatsNew.items.nextSet', to: '/workout' },
  { id: 'swipe-gestures', since: '2026-12-29', textKey: 'home.whatsNew.items.swipeGestures', to: '/workout' },
  { id: 'centre-button', since: '2026-12-29', textKey: 'home.whatsNew.items.centreButton', to: '/workout' },
  { id: 'save-as-template', since: '2026-12-29', textKey: 'home.whatsNew.items.saveAsTemplate', to: '/history' },
  { id: 'exercise-info', since: '2026-12-29', textKey: 'home.whatsNew.items.exerciseInfo', to: '/exercises' },
  { id: 'exercise-search', since: '2026-12-29', textKey: 'home.whatsNew.items.exerciseSearch', to: '/exercises' },
  { id: 'pink-themes', since: '2026-12-29', textKey: 'home.whatsNew.items.pinkThemes', to: '/settings' },
  { id: 'languages', since: '2026-12-14', textKey: 'home.whatsNew.items.languages', to: '/settings' },
  { id: 'tidier-tabs', since: '2026-12-14', textKey: 'home.whatsNew.items.tidierTabs', to: '/progress' },
  { id: 'templates-tab', since: '2026-12-14', textKey: 'home.whatsNew.items.templatesTab', to: '/templates' },
  { id: 'popular-on-exercises', since: '2026-12-14', textKey: 'home.whatsNew.items.popularOnExercises', to: '/exercises' },
  { id: 'bar-rest', since: '2026-12-14', textKey: 'home.whatsNew.items.barRest', to: '/workout' },
  { id: 'workout-bar', since: '2026-12-14', textKey: 'home.whatsNew.items.workoutBar', to: '/workout' },
  { id: 'progression-rpe', since: '2026-12-11', textKey: 'home.whatsNew.items.progressionRpe', to: '/workout' },
  { id: 'share-image', since: '2026-12-11', textKey: 'home.whatsNew.items.shareImage', to: '/workout' },
  { id: 'week-board', since: '2026-12-11', textKey: 'home.whatsNew.items.weekBoard', to: '/friends' },
  { id: 'blocking', since: '2026-12-10', textKey: 'home.whatsNew.items.blocking', to: '/friends' },
  { id: 'friend-push', since: '2026-12-10', textKey: 'home.whatsNew.items.friendPush', to: '/settings' },
  { id: 'last-week-recap', since: '2026-12-10', textKey: 'home.whatsNew.items.lastWeekRecap', to: '/' },
  { id: 'row-high-fives', since: '2026-12-10', textKey: 'home.whatsNew.items.rowHighFives', to: '/friends' },
  { id: 'notifications', since: '2026-12-10', textKey: 'home.whatsNew.items.notifications', to: '/notifications' },
  { id: 'high-fives', since: '2026-12-10', textKey: 'home.whatsNew.items.highFives', to: '/friends' },
  { id: 'friend-milestones', since: '2026-12-10', textKey: 'home.whatsNew.items.friendMilestones', to: '/friends' },
  { id: 'articles', since: '2026-12-10', textKey: 'home.whatsNew.items.articles', to: '/articles' },
  { id: 'share-profile', since: '2026-12-10', textKey: 'home.whatsNew.items.shareProfile', to: '/profile' },
  { id: 'protein-history', since: '2026-12-10', textKey: 'home.whatsNew.items.proteinHistory', to: '/protein/history' },
  { id: 'friends', since: '2026-12-10', textKey: 'home.whatsNew.items.friends', to: '/friends' },
  { id: 'home-tab', since: '2026-12-10', textKey: 'home.whatsNew.items.homeTab', to: '/workout' },
  { id: 'pinned-lifts', since: '2026-12-10', textKey: 'home.whatsNew.items.pinnedLifts', to: '/progress?tab=exercises' },
  { id: 'community', since: '2026-12-10', textKey: 'home.whatsNew.items.community', to: '/templates' },
  { id: 'protein', since: '2026-12-10', textKey: 'home.whatsNew.items.protein', to: '/protein' },
  { id: 'advice', since: '2026-12-10', textKey: 'home.whatsNew.items.advice', to: '/exercises' },
  { id: 'figures', since: '2026-12-10', textKey: 'home.whatsNew.items.figures', to: '/exercises' },
  { id: 'custom-badge', since: '2026-12-10', textKey: 'home.whatsNew.items.customBadge', to: '/exercises' },
  { id: 'sync', since: '2026-12-10', textKey: 'home.whatsNew.items.sync', to: '/settings' },
]

export const WHATS_NEW_COUNT = 5
/** The banner stops at this many releases back, so it never calls something old "new". */
export const BANNER_RELEASES = 2

export interface WhatsNewRelease {
  since: string
  items: WhatsNewItem[]
}

/** The entries split into releases, newest release first, keeping the order within each release. */
export function groupByRelease(items: readonly WhatsNewItem[] = WHATS_NEW): WhatsNewRelease[] {
  const releases = new Map<string, WhatsNewItem[]>()
  for (const item of items) releases.set(item.since, [...(releases.get(item.since) ?? []), item])
  return [...releases.entries()].map(([since, releaseItems]) => ({ since, items: releaseItems })).sort((a, b) => b.since.localeCompare(a.since))
}

/** The newest release date in the list, or undefined when the list is empty. */
export function latestRelease(items: readonly WhatsNewItem[] = WHATS_NEW): string | undefined {
  return groupByRelease(items)[0]?.since
}

/**
 * What to announce after an update. With a stamp: everything released after it.
 * Without one (the device has never been shown the list): the latest release only, not the whole history.
 */
export function unseenWhatsNew(seenSince: string | undefined, items: readonly WhatsNewItem[] = WHATS_NEW): WhatsNewItem[] {
  const releases = groupByRelease(items)
  if (seenSince === undefined) return releases[0]?.items ?? []
  return releases.filter((release) => release.since > seenSince).flatMap((release) => release.items)
}

/** The banner's entry for this visit: one of the newest few from the latest releases, a different one each visit. */
export function pickWhatsNew(visit: number, items: readonly WhatsNewItem[] = WHATS_NEW): WhatsNewItem | undefined {
  const recent = groupByRelease(items).slice(0, BANNER_RELEASES).flatMap((release) => release.items).slice(0, WHATS_NEW_COUNT)
  return recent.length === 0 ? undefined : recent[visit % recent.length]
}
