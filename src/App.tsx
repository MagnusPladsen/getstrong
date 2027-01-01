import { Suspense, useEffect, useState } from 'react'
import { Route, Routes, useLocation, type Location } from 'react-router'
import { PageErrorBoundary } from '@/components/PageErrorBoundary'
import TabBar from '@/components/TabBar'
import { ConfirmHost } from '@/components/ConfirmHost'
import { ToastHost } from '@/components/ToastHost'
import { FirstRunHost } from '@/onboarding/FirstRunHost'
import { ActiveWorkoutBar } from '@/session/ActiveWorkoutBar'
import { WorkoutDrawer } from '@/session/WorkoutDrawer'
import { WorkoutPresentationContext } from '@/session/drawer/presentation'
import { useIsPhoneLayout } from '@/session/drawer/use-is-phone-layout'
import { isWorkoutBarShown, isWorkoutDrawerShown, useWorkoutStatus } from '@/session/use-workout-status'
import { UpdateBanner } from '@/pwa/UpdateBanner'
import { useSync } from '@/sync/use-sync'
import RestTimerProvider from '@/rest-timer/RestTimerProvider'
import HomePage from '@/home/HomePage'
import { NotFoundMessage } from '@/components/NotFoundMessage'
import { t } from '@/i18n/translate'
import { lazyPage } from '@/lib/lazy-page'
import { useScrollRestoration } from '@/lib/scroll-restoration'

// Declared in the order they are fetched ahead of time: the tabs first, then the pages they lead to.
const ActiveSessionPage = lazyPage(() => import('@/session/ActiveSessionPage'))
const ExerciseListPage = lazyPage(() => import('@/exercises/ExerciseListPage'))
const ProgressPage = lazyPage(() => import('@/progress/ProgressPage'))
const ProfilePage = lazyPage(() => import('@/profile/ProfilePage'))
const HistoryPage = lazyPage(() => import('@/history/HistoryPage'))
const TemplatesPage = lazyPage(() => import('@/templates/TemplatesPage'))
const SessionDetailPage = lazyPage(() => import('@/history/SessionDetailPage'))
const ExerciseDetailPage = lazyPage(() => import('@/exercises/ExerciseDetailPage'))
const FinishPage = lazyPage(() => import('@/finish/FinishPage'))
const TemplateEditorPage = lazyPage(() => import('@/templates/TemplateEditorPage'))
const SettingsPage = lazyPage(() => import('@/settings/SettingsPage'))
const EditExercisePage = lazyPage(() => import('@/exercises/EditExercisePage'))
const NewExercisePage = lazyPage(() => import('@/exercises/NewExercisePage'))
const HelpArticlePage = lazyPage(() => import('@/help/HelpArticlePage'))
const HelpPage = lazyPage(() => import('@/help/HelpPage'))
const ArticlesPage = lazyPage(() => import('@/help/ArticlesPage'))
const NotificationsPage = lazyPage(() => import('@/social/NotificationsPage'))
const FeedbackPage = lazyPage(() => import('@/feedback/FeedbackPage'))
const JournalEntryPage = lazyPage(() => import('@/journal/JournalEntryPage'))
const JournalPage = lazyPage(() => import('@/journal/JournalPage'))
const FoodLogPage = lazyPage(() => import('@/nutrition/FoodLogPage'))
const ProteinPage = lazyPage(() => import('@/nutrition/ProteinPage'))
const ProteinHistoryPage = lazyPage(() => import('@/nutrition/ProteinHistoryPage'))
const AchievementPage = lazyPage(() => import('@/profile/AchievementPage'))
const AchievementsPage = lazyPage(() => import('@/profile/AchievementsPage'))
const LevelPage = lazyPage(() => import('@/profile/LevelPage'))
const LiftedPage = lazyPage(() => import('@/profile/LiftedPage'))
const RecordsPage = lazyPage(() => import('@/profile/RecordsPage'))
const StreakPage = lazyPage(() => import('@/profile/StreakPage'))
const PublicProfilePage = lazyPage(() => import('@/social/PublicProfilePage'))
const FriendsPage = lazyPage(() => import('@/social/FriendsPage'))
const FriendActivityPage = lazyPage(() => import('@/social/FriendActivityPage'))
const WhatsNewPage = lazyPage(() => import('@/onboarding/WhatsNewPage'))

const WORKOUT_PATH = '/workout'
/** What lies under a workout that was opened straight from a launch or a reload: there is no earlier page, so Home. */
const HOME_UNDERLAY: Location = { pathname: '/', search: '', hash: '', state: null, key: 'workout-underlay' }
/** Remembers the page under the drawer for this tab, so a reload with the workout open comes back over the same page. */
const UNDERLAY_STORAGE_KEY = 'gs-workout-underlay'

function readStoredUnderlay(): Location {
  try {
    const stored = JSON.parse(sessionStorage.getItem(UNDERLAY_STORAGE_KEY) ?? 'null') as { pathname?: unknown; search?: unknown } | null
    if (typeof stored?.pathname !== 'string' || !stored.pathname.startsWith('/') || stored.pathname === WORKOUT_PATH) return HOME_UNDERLAY
    return { ...HOME_UNDERLAY, pathname: stored.pathname, search: typeof stored.search === 'string' ? stored.search : '' }
  } catch {
    return HOME_UNDERLAY
  }
}

function storeUnderlay({ pathname, search }: Location): void {
  try {
    sessionStorage.setItem(UNDERLAY_STORAGE_KEY, JSON.stringify({ pathname, search }))
  } catch {
    // Private mode or a full store: a reload then falls back to Home.
  }
}

/**
 * The page under the phone's workout drawer: the last page that was showing before the workout opened.
 * It keeps rendering while the drawer is open, so the drawer slides over (and back down onto) the real app.
 */
function useUnderlayLocation(location: Location, isDrawerOpen: boolean): Location {
  const [lastPage, setLastPage] = useState(readStoredUnderlay)
  // The Workout tab's own page is never an underlay: with a workout running it is empty.
  const isUnderlayCandidate = !isDrawerOpen && location.pathname !== WORKOUT_PATH
  if (isUnderlayCandidate && lastPage !== location) setLastPage(location)
  const { pathname, search } = lastPage
  useEffect(() => storeUnderlay({ ...HOME_UNDERLAY, pathname, search }), [pathname, search])
  return isDrawerOpen ? lastPage : location
}

export default function App() {
  useSync()
  const location = useLocation()
  const workoutStatus = useWorkoutStatus()
  const isPhoneLayout = useIsPhoneLayout()
  // A workout that was already open when the app loaded is shown where it was; one started later rises into place.
  const [hasSeenNoWorkout, setHasSeenNoWorkout] = useState(false)
  if (workoutStatus === null && !hasSeenNoWorkout) setHasSeenNoWorkout(true)
  /** A running workout fills the phone screen: no tab bar under it, the arrow at the top minimises it instead. */
  const isWorkoutFullScreen = location.pathname === WORKOUT_PATH && !!workoutStatus
  /** On a phone the workout is a drawer over the page you were on; on a wide screen it is the Workout page itself. */
  const isDrawerOpen = isPhoneLayout && isWorkoutFullScreen
  const pageLocation = useUnderlayLocation(location, isDrawerOpen)
  useScrollRestoration(isDrawerOpen)
  // On the root element, because the rest banner and sheets sit outside this component's wrapper and read the same sizes.
  useEffect(() => {
    document.documentElement.toggleAttribute('data-workout-full-screen', isWorkoutFullScreen)
    return () => document.documentElement.removeAttribute('data-workout-full-screen')
  }, [isWorkoutFullScreen])
  return (
    // The phone's drawer carries the rest countdown itself, on its bottom edge; elsewhere the minimised bar shows the rest.
    <RestTimerProvider
      isBannerShown={!isWorkoutBarShown(location.pathname, workoutStatus) && !(isPhoneLayout && isWorkoutDrawerShown(location.pathname, workoutStatus))}
      isWorkoutOpen={!!workoutStatus}
    >
      <div className="min-h-dvh bg-background pt-[var(--gs-safe-top)] lg:pl-[var(--gs-sidebar-width)] lg:pt-6 pb-[calc(var(--gs-tab-bar-height)+var(--gs-tab-bar-overhang)+var(--gs-rest-banner-height,0px)+var(--gs-workout-bar-height,0px)+env(safe-area-inset-bottom))] text-foreground">
        {/* The phone's clock and battery sit over the page (the status bar is see-through); this keeps scrolled text from showing behind them. */}
        <div aria-hidden="true" data-status-bar-cover className="pointer-events-none fixed inset-x-0 top-0 z-[45] h-[var(--gs-safe-top)] bg-background lg:hidden" />
        {/* The page under an open drawer is covered: it keeps its place but takes no taps, focus or screen reader. */}
        <div data-app-page aria-hidden={isDrawerOpen || undefined} {...(isDrawerOpen ? { inert: '' } : {})}>
        {(isPhoneLayout || !isWorkoutFullScreen) && <UpdateBanner className="mx-auto max-w-xl px-4 pt-3 lg:max-w-3xl" />}
        <PageErrorBoundary resetKey={pageLocation.pathname}>
          <Suspense fallback={null}>
            <Routes location={pageLocation}>
              <Route path="/" element={<HomePage />} />
              <Route
                path="/workout"
                element={
                  <WorkoutPresentationContext.Provider value={isPhoneLayout ? 'start-only' : 'page'}>
                    <ActiveSessionPage />
                  </WorkoutPresentationContext.Provider>
                }
              />
              <Route path="/history" element={<HistoryPage />} />
              <Route path="/history/:sessionId" element={<SessionDetailPage />} />
              <Route path="/done/:sessionId" element={<FinishPage />} />
              <Route path="*" element={<NotFoundMessage title={t('app.notFound.title')} backTo="/" backLabel={t('app.notFound.backHome')} />} />
              <Route path="/exercises" element={<ExerciseListPage />} />
              <Route path="/exercises/new" element={<NewExercisePage />} />
              <Route path="/exercises/:exerciseId" element={<ExerciseDetailPage />} />
              <Route path="/exercises/:exerciseId/edit" element={<EditExercisePage />} />
              <Route path="/templates" element={<TemplatesPage />} />
              <Route path="/templates/:templateId" element={<TemplateEditorPage />} />
              <Route path="/help" element={<HelpPage />} />
              <Route path="/feedback" element={<FeedbackPage />} />
              <Route path="/articles" element={<ArticlesPage />} />
              <Route path="/articles/:slug" element={<HelpArticlePage />} />
              <Route path="/journal" element={<JournalPage />} />
              <Route path="/journal/:date" element={<JournalEntryPage />} />
              <Route path="/journal/:date/food" element={<FoodLogPage />} />
              <Route path="/protein" element={<ProteinPage />} />
              <Route path="/protein/history" element={<ProteinHistoryPage />} />
              <Route path="/progress" element={<ProgressPage />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/profile/level" element={<LevelPage />} />
              <Route path="/profile/streak" element={<StreakPage />} />
              <Route path="/profile/achievements" element={<AchievementsPage />} />
              <Route path="/profile/achievements/:achievementId" element={<AchievementPage />} />
              <Route path="/profile/lifted" element={<LiftedPage />} />
              <Route path="/profile/records" element={<RecordsPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="/u/:username" element={<PublicProfilePage />} />
              <Route path="/friends" element={<FriendsPage />} />
              <Route path="/notifications" element={<NotificationsPage />} />
              <Route path="/friends/:username" element={<FriendActivityPage />} />
              <Route path="/whats-new" element={<WhatsNewPage />} />
            </Routes>
          </Suspense>
        </PageErrorBoundary>
        </div>
        <ConfirmHost />
        <ToastHost />
        <FirstRunHost />
        {isPhoneLayout ? (
          <WorkoutDrawer status={workoutStatus} isRestored={!hasSeenNoWorkout}>
            <Suspense fallback={null}>
              <ActiveSessionPage />
            </Suspense>
          </WorkoutDrawer>
        ) : (
          <ActiveWorkoutBar />
        )}
        <TabBar isHiddenOnPhone={isDrawerOpen} />
      </div>
    </RestTimerProvider>
  )
}
