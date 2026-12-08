import { Route, Routes } from 'react-router'
import TabBar from '@/components/TabBar'
import EditExercisePage from '@/exercises/EditExercisePage'
import ExerciseDetailPage from '@/exercises/ExerciseDetailPage'
import ExerciseListPage from '@/exercises/ExerciseListPage'
import NewExercisePage from '@/exercises/NewExercisePage'
import HelpArticlePage from '@/help/HelpArticlePage'
import HelpPage from '@/help/HelpPage'
import HistoryPage from '@/history/HistoryPage'
import SessionDetailPage from '@/history/SessionDetailPage'
import HomePage from '@/home/HomePage'
import JournalEntryPage from '@/journal/JournalEntryPage'
import JournalPage from '@/journal/JournalPage'
import ProfilePage from '@/profile/ProfilePage'
import ProgressPage from '@/progress/ProgressPage'
import RestTimerProvider from '@/rest-timer/RestTimerProvider'
import ActiveSessionPage from '@/session/ActiveSessionPage'
import SettingsPage from '@/settings/SettingsPage'
import TemplateEditorPage from '@/templates/TemplateEditorPage'
import TemplatesPage from '@/templates/TemplatesPage'

export default function App() {
  return (
    <RestTimerProvider>
      <div className="min-h-dvh bg-background pt-[env(safe-area-inset-top)] lg:pl-[var(--gs-sidebar-width)] lg:pt-6 pb-[calc(var(--gs-tab-bar-height)+var(--gs-rest-banner-height,0px)+env(safe-area-inset-bottom))] text-foreground">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="/history/:sessionId" element={<SessionDetailPage />} />
          <Route path="/workout" element={<ActiveSessionPage />} />
          <Route path="/exercises" element={<ExerciseListPage />} />
          <Route path="/exercises/new" element={<NewExercisePage />} />
          <Route path="/exercises/:exerciseId" element={<ExerciseDetailPage />} />
          <Route path="/exercises/:exerciseId/edit" element={<EditExercisePage />} />
          <Route path="/templates" element={<TemplatesPage />} />
          <Route path="/templates/:templateId" element={<TemplateEditorPage />} />
          <Route path="/help" element={<HelpPage />} />
          <Route path="/help/:slug" element={<HelpArticlePage />} />
          <Route path="/journal" element={<JournalPage />} />
          <Route path="/journal/:date" element={<JournalEntryPage />} />
          <Route path="/progress" element={<ProgressPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Routes>
        <TabBar />
      </div>
    </RestTimerProvider>
  )
}
