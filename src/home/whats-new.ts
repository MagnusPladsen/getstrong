import type { TranslationKey } from '@/i18n/translate'

export interface WhatsNewItem {
  id: string
  textKey: TranslationKey
  to: string
}

/**
 * Newest first. Add one line here (and its text in every language under `home.whatsNew.items`)
 * whenever a feature ships; the Start banner rotates through the newest WHATS_NEW_COUNT, one per visit.
 */
export const WHATS_NEW: WhatsNewItem[] = [
  { id: 'swipe-gestures', textKey: 'home.whatsNew.items.swipeGestures', to: '/workout' },
  { id: 'centre-button', textKey: 'home.whatsNew.items.centreButton', to: '/workout' },
  { id: 'save-as-template', textKey: 'home.whatsNew.items.saveAsTemplate', to: '/history' },
  { id: 'exercise-info', textKey: 'home.whatsNew.items.exerciseInfo', to: '/exercises' },
  { id: 'pink-themes', textKey: 'home.whatsNew.items.pinkThemes', to: '/settings' },
  { id: 'languages', textKey: 'home.whatsNew.items.languages', to: '/settings' },
  { id: 'tidier-tabs', textKey: 'home.whatsNew.items.tidierTabs', to: '/progress' },
  { id: 'templates-tab', textKey: 'home.whatsNew.items.templatesTab', to: '/templates' },
  { id: 'popular-on-exercises', textKey: 'home.whatsNew.items.popularOnExercises', to: '/exercises' },
  { id: 'bar-rest', textKey: 'home.whatsNew.items.barRest', to: '/workout' },
  { id: 'workout-bar', textKey: 'home.whatsNew.items.workoutBar', to: '/workout' },
  { id: 'progression-rpe', textKey: 'home.whatsNew.items.progressionRpe', to: '/workout' },
  { id: 'share-image', textKey: 'home.whatsNew.items.shareImage', to: '/workout' },
  { id: 'week-board', textKey: 'home.whatsNew.items.weekBoard', to: '/friends' },
  { id: 'blocking', textKey: 'home.whatsNew.items.blocking', to: '/friends' },
  { id: 'friend-push', textKey: 'home.whatsNew.items.friendPush', to: '/settings' },
  { id: 'last-week-recap', textKey: 'home.whatsNew.items.lastWeekRecap', to: '/' },
  { id: 'row-high-fives', textKey: 'home.whatsNew.items.rowHighFives', to: '/friends' },
  { id: 'notifications', textKey: 'home.whatsNew.items.notifications', to: '/notifications' },
  { id: 'high-fives', textKey: 'home.whatsNew.items.highFives', to: '/friends' },
  { id: 'friend-milestones', textKey: 'home.whatsNew.items.friendMilestones', to: '/friends' },
  { id: 'articles', textKey: 'home.whatsNew.items.articles', to: '/articles' },
  { id: 'share-profile', textKey: 'home.whatsNew.items.shareProfile', to: '/profile' },
  { id: 'protein-history', textKey: 'home.whatsNew.items.proteinHistory', to: '/protein/history' },
  { id: 'friends', textKey: 'home.whatsNew.items.friends', to: '/friends' },
  { id: 'home-tab', textKey: 'home.whatsNew.items.homeTab', to: '/workout' },
  { id: 'pinned-lifts', textKey: 'home.whatsNew.items.pinnedLifts', to: '/progress?tab=exercises' },
  { id: 'community', textKey: 'home.whatsNew.items.community', to: '/templates' },
  { id: 'protein', textKey: 'home.whatsNew.items.protein', to: '/protein' },
  { id: 'advice', textKey: 'home.whatsNew.items.advice', to: '/exercises' },
  { id: 'figures', textKey: 'home.whatsNew.items.figures', to: '/exercises' },
  { id: 'custom-badge', textKey: 'home.whatsNew.items.customBadge', to: '/exercises' },
  { id: 'sync', textKey: 'home.whatsNew.items.sync', to: '/settings' },
]

export const WHATS_NEW_COUNT = 5

export function pickWhatsNew(visit: number, items: WhatsNewItem[] = WHATS_NEW): WhatsNewItem | undefined {
  const recent = items.slice(0, WHATS_NEW_COUNT)
  return recent.length === 0 ? undefined : recent[visit % recent.length]
}
