import { Routes, Route, Navigate } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { useAuth } from './context/AuthContext'
import MainLayout from './components/layout/MainLayout'
import AuthPage from './pages/AuthPage'
import DashboardPage from './pages/DashboardPage'
import VocabularyPage from './pages/VocabularyPage'
import KanjiPage from './pages/KanjiPage'
import SentencesPage from './pages/SentencesPage'
import GrammarPage from './pages/GrammarPage'
import RevisionPage from './pages/RevisionPage'
import StatisticsPage from './pages/StatisticsPage'
import SettingsPage from './pages/SettingsPage'

function App() {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-paper text-ink-muted">
        <div className="flex items-center gap-2 text-sm">
          <Loader2 className="h-4 w-4 animate-spin text-accent" />
          <span>Loading Nihongo Notebook...</span>
        </div>
      </div>
    )
  }

  if (!user) {
    return <AuthPage />
  }

  return (
    <Routes>
      <Route element={<MainLayout />}>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/vocabulary" element={<VocabularyPage />} />
        <Route path="/kanji" element={<KanjiPage />} />
        <Route path="/sentences" element={<SentencesPage />} />
        <Route path="/grammar" element={<GrammarPage />} />
        <Route path="/revision" element={<RevisionPage />} />
        <Route path="/statistics" element={<StatisticsPage />} />
        <Route path="/settings" element={<SettingsPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App