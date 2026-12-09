import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import Layout from './components/Layout'
import { AuthProvider, useAuth } from './context/AuthContext'
import { CareerProvider } from './context/CareerContext'
import AIMentor from './pages/AIMentor'
import AgentActivity from './pages/AgentActivity'
import CareerSearch from './pages/CareerSearch'
import DailyStudyPlanner from './pages/DailyStudyPlanner'
import Dashboard from './pages/Dashboard'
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
      <div className="flex min-h-screen items-center justify-center bg-[#070b14] text-sm text-slate-400">
        Verifying session...
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  return children
}

export default function App() {
  return (
    <AuthProvider>
      <CareerProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Login />} />
            <Route
              element={
                <RequireAuth>
                  <Layout />
                </RequireAuth>
              }
            >
              <Route path="/" element={<Dashboard />} />
              <Route path="/career-search" element={<CareerSearch />} />
              <Route path="/profile" element={<StudentProfile />} />
              <Route path="/roadmap" element={<Roadmap />} />
              <Route path="/skill-graph" element={<SkillGraph />} />
              <Route path="/skill-gap" element={<SkillGapAnalysis />} />
              <Route path="/learning-resources" element={<LearningResources />} />
              <Route path="/study-planner" element={<DailyStudyPlanner />} />
              <Route path="/skill-assessment" element={<SkillAssessment />} />
              <Route path="/progress-tracker" element={<ProgressTracker />} />
              <Route path="/ai-mentor" element={<AIMentor />} />
              <Route path="/agent-activity" element={<AgentActivity />} />
              <Route path="/revision-history" element={<RevisionHistory />} />
              <Route path="/mock-interviews" element={<MockInterviews />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </CareerProvider>
    </AuthProvider>
  )
}
