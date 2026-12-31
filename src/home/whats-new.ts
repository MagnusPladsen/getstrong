import type { TranslationKey } from '@/i18n/translate'

export interface WhatsNewItem {
  id: string
  /** The day the entry was released, as an ISO date ('2026-12-29'). Entries that share a date form one release. */
  since: string
  /**
   * Set on entries that went out later on a day that already had a release: 2 for the second release of that day,
   * 3 for the third. Left out for the first. Phones that saw the earlier release of the day still announce these.
   */
  part?: number
  textKey: TranslationKey
  to: string
}

/**
 * Newest first, set `since` to the release date. Add one line here (and its text in every language under
 * `home.whatsNew.items`) whenever a feature ships. Entries with the same `since` and `part` are one release.
 *
 * Two places read this list:
 * - the "What's new" sheet after an update shows the entries newer than the release this device last saw,
 * - the `/whats-new` page lists everything, grouped by release date.
 *
 * A device remembers the newest release it has seen (`releaseOf`), so an entry added later to a release that is
 * already out is never announced. When more ships on a day that already had a release, give the new entries the
 * next `part` instead: the date stays true, both show under one date, and only the new ones are announced.
 */
export const WHATS_NEW: WhatsNewItem[] = [
  { id: 'workout-drawer', since: '2026-12-31', part: 2, textKey: 'home.whatsNew.items.workoutDrawer', to: '/workout' },
  { id: 'start-lists', since: '2026-12-31', part: 2, textKey: 'home.whatsNew.items.startLists', to: '/workout' },
  { id: 'messages-on-top', since: '2026-12-31', part: 2, textKey: 'home.whatsNew.items.messagesOnTop', to: '/workout' },
  { id: 'picture-how-to', since: '2026-12-31', part: 2, textKey: 'home.whatsNew.items.pictureHowTo', to: '/exercises' },
  { id: 'softer-figures', since: '2026-12-31', part: 2, textKey: 'home.whatsNew.items.softerFigures', to: '/exercises' },
  { id: 'show-the-drawing', since: '2026-12-31', part: 2, textKey: 'home.whatsNew.items.showTheDrawing', to: '/workout' },
  { id: 'start-with-help', since: '2026-12-31', textKey: 'home.whatsNew.items.startWithHelp', to: '/workout' },
  { id: 'built-in-warm-up', since: '2026-12-31', textKey: 'home.whatsNew.items.builtInWarmUp', to: '/workout' },
  { id: 'bodyweight-exercises', since: '2026-12-31', textKey: 'home.whatsNew.items.bodyweightExercises', to: '/exercises' },
  { id: 'suggested-exercises', since: '2026-12-31', textKey: 'home.whatsNew.items.suggestedExercises', to: '/workout' },
  { id: 'start-chooser', since: '2026-12-31', textKey: 'home.whatsNew.items.startChooser', to: '/' },
  { id: 'next-set', since: '2026-12-31', textKey: 'home.whatsNew.items.nextSet', to: '/workout' },
  { id: 'swipe-gestures', since: '2026-12-31', textKey: 'home.whatsNew.items.swipeGestures', to: '/workout' },
  { id: 'save-as-template', since: '2026-12-31', textKey: 'home.whatsNew.items.saveAsTemplate', to: '/history' },
  { id: 'exercise-info', since: '2026-12-31', textKey: 'home.whatsNew.items.exerciseInfo', to: '/exercises' },
  { id: 'new-figures', since: '2026-12-31', textKey: 'home.whatsNew.items.newFigures', to: '/exercises' },
  { id: 'progress-first', since: '2026-12-31', textKey: 'home.whatsNew.items.progressFirst', to: '/progress' },
  { id: 'friend-search', since: '2026-12-31', textKey: 'home.whatsNew.items.friendSearch', to: '/friends' },
  { id: 'app-updates', since: '2026-12-31', textKey: 'home.whatsNew.items.appUpdates', to: '/settings' },
  { id: 'english-search', since: '2026-12-31', textKey: 'home.whatsNew.items.englishSearch', to: '/exercises' },
  { id: 'pink-themes', since: '2026-12-31', textKey: 'home.whatsNew.items.pinkThemes', to: '/settings' },
  { id: 'workout-tidy', since: '2026-12-31', textKey: 'home.whatsNew.items.workoutTidy', to: '/workout' },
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

const FIRST_PART = 1
const RELEASE = /^(\d{4}-\d{2}-\d{2})(?:\.(\d+))?$/

/** The release an entry belongs to, as the device stores it: the date, with '.2' and up for a later release of the same day. */
export function releaseOf(item: Pick<WhatsNewItem, 'since' | 'part'>): string {
  return item.part !== undefined && item.part > FIRST_PART ? `${item.since}.${item.part}` : item.since
}

/** True for a text that names a release, such as '2026-12-31' or '2026-12-31.2'. */
export function isRelease(text: string): boolean {
  return RELEASE.test(text)
}

/** Orders two releases, oldest first: by date, then by the part of the day. A plain date is the first part. */
export function compareReleases(a: string, b: string): number {
  const [, dateA = a, partA] = RELEASE.exec(a) ?? []
  const [, dateB = b, partB] = RELEASE.exec(b) ?? []
  return dateA.localeCompare(dateB) || Number(partA ?? FIRST_PART) - Number(partB ?? FIRST_PART)
}

export interface WhatsNewRelease {
  since: string
  items: WhatsNewItem[]
}

/**
 * The entries split by release date for showing, newest date first, keeping the order within each date.
 * Several releases of one day share a date, so they show as one group.
 */
export function groupByRelease(items: readonly WhatsNewItem[] = WHATS_NEW): WhatsNewRelease[] {
  const releases = new Map<string, WhatsNewItem[]>()
  for (const item of items) releases.set(item.since, [...(releases.get(item.since) ?? []), item])
  return [...releases.entries()].map(([since, releaseItems]) => ({ since, items: releaseItems })).sort((a, b) => b.since.localeCompare(a.since))
}

/** The newest release in the list (see `releaseOf`), or undefined when the list is empty. */
export function latestRelease(items: readonly WhatsNewItem[] = WHATS_NEW): string | undefined {
  return items.map(releaseOf).reduce<string | undefined>((newest, release) => (newest === undefined || compareReleases(release, newest) > 0 ? release : newest), undefined)
}

/**
 * What to announce after an update. With a stamp: everything released after it, also later the same day.
 * Without one (the device has never been shown the list): the latest day only, not the whole history.
 */
export function unseenWhatsNew(seenRelease: string | undefined, items: readonly WhatsNewItem[] = WHATS_NEW): WhatsNewItem[] {
  if (seenRelease === undefined) return groupByRelease(items)[0]?.items ?? []
  return items.filter((item) => compareReleases(releaseOf(item), seenRelease) > 0)
}
