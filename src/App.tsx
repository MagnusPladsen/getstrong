import { Suspense, useEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router'
import { PageErrorBoundary } from '@/components/PageErrorBoundary'
import TabBar from '@/components/TabBar'
import { ConfirmHost } from '@/components/ConfirmHost'
import { ToastHost } from '@/components/ToastHost'
import { FirstRunHost } from '@/onboarding/FirstRunHost'
import { ActiveWorkoutBar } from '@/session/ActiveWorkoutBar'
import { isWorkoutBarShown, useWorkoutStatus } from '@/session/use-workout-status'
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

export default function App() {
  useSync()
  useScrollRestoration()
  const location = useLocation()
  const workoutStatus = useWorkoutStatus()
  /** A running workout fills the phone screen: no tab bar under it, the arrow at the top minimises it instead. */
  const isWorkoutFullScreen = location.pathname === '/workout' && !!workoutStatus
  // On the root element, because the rest banner and sheets sit outside this component's wrapper and read the same sizes.
  useEffect(() => {
    document.documentElement.toggleAttribute('data-workout-full-screen', isWorkoutFullScreen)
    return () => document.documentElement.removeAttribute('data-workout-full-screen')
  }, [isWorkoutFullScreen])
  return (
    <RestTimerProvider isBannerShown={!isWorkoutBarShown(location.pathname, workoutStatus)} isWorkoutOpen={!!workoutStatus}>
      <div className="min-h-dvh bg-background pt-[env(safe-area-inset-top)] lg:pl-[var(--gs-sidebar-width)] lg:pt-6 pb-[calc(var(--gs-tab-bar-height)+var(--gs-tab-bar-overhang)+var(--gs-rest-banner-height,0px)+var(--gs-workout-bar-height,0px)+env(safe-area-inset-bottom))] text-foreground">
        {/* The phone's clock and battery sit over the page (the status bar is see-through); this keeps scrolled text from showing behind them. */}
        <div aria-hidden="true" data-status-bar-cover className="pointer-events-none fixed inset-x-0 top-0 z-[45] h-[env(safe-area-inset-top)] bg-background lg:hidden" />
        {!isWorkoutFullScreen && <UpdateBanner className="mx-auto max-w-xl px-4 pt-3 lg:max-w-3xl" />}
        <PageErrorBoundary resetKey={location.pathname}>
          <Suspense fallback={null}>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/workout" element={<ActiveSessionPage />} />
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
        <ConfirmHost />
        <ToastHost />
        <FirstRunHost />
        <ActiveWorkoutBar />
        <TabBar isHiddenOnPhone={isWorkoutFullScreen} />
      </div>
    </RestTimerProvider>
  )
}
