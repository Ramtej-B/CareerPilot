import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import Layout from './components/Layout'
import { AuthProvider, useAuth } from './context/AuthContext'
import { CareerProvider } from './context/CareerContext'
import { ThemeProvider } from './context/ThemeContext'
import AIMentor from './pages/AIMentor'
import CareerSearch from './pages/CareerSearch'
import DailyStudyPlanner from './pages/DailyStudyPlanner'
import Dashboard from './pages/Dashboard'
import Landing from './pages/Landing'
import LearningResources from './pages/LearningResources'
import Login from './pages/Login'
import MockInterviews from './pages/MockInterviews'
import ProgressTracker from './pages/ProgressTracker'
import RevisionHistory from './pages/RevisionHistory'
import Roadmap from './pages/Roadmap'
import Settings from './pages/Settings'
import SkillAssessment from './pages/SkillAssessment'
import SkillGapAnalysis from './pages/SkillGapAnalysis'
import SkillGraph from './pages/SkillGraph'
import StudentProfile from './pages/StudentProfile'

function RequireAuth({ children }) {
  const { isAuthenticated, isAuthLoading } = useAuth()
  const location = useLocation()

  if (isAuthLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg-app)] text-sm text-gray-600 dark:text-slate-400">
        Loading CareerPilot...
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  return children
}

function HomeRoute() {
  const { isAuthenticated, isAuthLoading } = useAuth()

  if (isAuthLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg-app)] text-sm text-gray-600 dark:text-slate-400">
        Loading CareerPilot...
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Landing />
  }

  return <Layout />
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <CareerProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/landing" element={<Landing />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Login />} />

              <Route path="/" element={<HomeRoute />}>
                <Route index element={<Dashboard />} />
              </Route>

              <Route
                element={
                  <RequireAuth>
                    <Layout />
                  </RequireAuth>
                }
              >
                <Route path="/careers" element={<CareerSearch />} />
                <Route path="/career-search" element={<Navigate to="/careers" replace />} />
                <Route path="/profile" element={<StudentProfile />} />
                <Route path="/roadmap" element={<Roadmap />} />
                <Route path="/skill-graph" element={<SkillGraph />} />
                <Route path="/skill-gap" element={<SkillGapAnalysis />} />
                <Route path="/learning-resources" element={<LearningResources />} />
                <Route path="/study-planner" element={<DailyStudyPlanner />} />
                <Route path="/skill-assessment" element={<SkillAssessment />} />
                <Route path="/progress-tracker" element={<ProgressTracker />} />
                <Route path="/ai-mentor" element={<AIMentor />} />
                <Route path="/revision-history" element={<RevisionHistory />} />
                <Route path="/agent-activity" element={<Navigate to="/revision-history" replace />} />
                <Route path="/mock-interviews" element={<MockInterviews />} />
                <Route path="/settings" element={<Settings />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Route>
            </Routes>
          </BrowserRouter>
        </CareerProvider>
      </AuthProvider>
    </ThemeProvider>
  )
}
