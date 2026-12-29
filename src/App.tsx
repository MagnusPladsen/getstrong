import { lazy, Suspense } from 'react'
import { Route, Routes, useLocation } from 'react-router'
import { PageErrorBoundary } from '@/components/PageErrorBoundary'
import TabBar from '@/components/TabBar'
import { ConfirmHost } from '@/components/ConfirmHost'
import { ToastHost } from '@/components/ToastHost'
import { ActiveWorkoutBar } from '@/session/ActiveWorkoutBar'
import { isWorkoutBarShown, useWorkoutStatus } from '@/session/use-workout-status'
import { useSync } from '@/sync/use-sync'
import RestTimerProvider from '@/rest-timer/RestTimerProvider'
import HomePage from '@/home/HomePage'
import { NotFoundMessage } from '@/components/NotFoundMessage'
import { t } from '@/i18n/translate'

const ExerciseDetailPage = lazy(() => import('@/exercises/ExerciseDetailPage'))
const ExerciseListPage = lazy(() => import('@/exercises/ExerciseListPage'))
const HistoryPage = lazy(() => import('@/history/HistoryPage'))
const SessionDetailPage = lazy(() => import('@/history/SessionDetailPage'))
const ProfilePage = lazy(() => import('@/profile/ProfilePage'))
const ActiveSessionPage = lazy(() => import('@/session/ActiveSessionPage'))

const EditExercisePage = lazy(() => import('@/exercises/EditExercisePage'))
const NewExercisePage = lazy(() => import('@/exercises/NewExercisePage'))
const HelpArticlePage = lazy(() => import('@/help/HelpArticlePage'))
const HelpPage = lazy(() => import('@/help/HelpPage'))
const ArticlesPage = lazy(() => import('@/help/ArticlesPage'))
const NotificationsPage = lazy(() => import('@/social/NotificationsPage'))
const FeedbackPage = lazy(() => import('@/feedback/FeedbackPage'))
const JournalEntryPage = lazy(() => import('@/journal/JournalEntryPage'))
const JournalPage = lazy(() => import('@/journal/JournalPage'))
const FoodLogPage = lazy(() => import('@/nutrition/FoodLogPage'))
const ProteinPage = lazy(() => import('@/nutrition/ProteinPage'))
const ProteinHistoryPage = lazy(() => import('@/nutrition/ProteinHistoryPage'))
const ProgressPage = lazy(() => import('@/progress/ProgressPage'))
const AchievementPage = lazy(() => import('@/profile/AchievementPage'))
const AchievementsPage = lazy(() => import('@/profile/AchievementsPage'))
const LevelPage = lazy(() => import('@/profile/LevelPage'))
const LiftedPage = lazy(() => import('@/profile/LiftedPage'))
const RecordsPage = lazy(() => import('@/profile/RecordsPage'))
const StreakPage = lazy(() => import('@/profile/StreakPage'))
const FinishPage = lazy(() => import('@/finish/FinishPage'))
const SettingsPage = lazy(() => import('@/settings/SettingsPage'))
const TemplateEditorPage = lazy(() => import('@/templates/TemplateEditorPage'))
const TemplatesPage = lazy(() => import('@/templates/TemplatesPage'))
const PublicProfilePage = lazy(() => import('@/social/PublicProfilePage'))
const FriendsPage = lazy(() => import('@/social/FriendsPage'))
const FriendActivityPage = lazy(() => import('@/social/FriendActivityPage'))

export default function App() {
  useSync()
  const location = useLocation()
  const workoutStatus = useWorkoutStatus()
  return (
    <RestTimerProvider isBannerShown={!isWorkoutBarShown(location.pathname, workoutStatus)}>
      <div className="min-h-dvh bg-background pt-[env(safe-area-inset-top)] lg:pl-[var(--gs-sidebar-width)] lg:pt-6 pb-[calc(var(--gs-tab-bar-height)+var(--gs-rest-banner-height,0px)+var(--gs-workout-bar-height,0px)+env(safe-area-inset-bottom))] text-foreground">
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
            </Routes>
          </Suspense>
        </PageErrorBoundary>
        <ConfirmHost />
        <ToastHost />
        <ActiveWorkoutBar />
        <TabBar />
      </div>
    </RestTimerProvider>
  )
}
