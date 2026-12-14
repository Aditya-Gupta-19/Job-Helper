import { useState } from 'react'
import { Routes, Route, Navigate, Outlet } from 'react-router-dom'
import { useAuthContext } from './context/AuthContext'
import ErrorBoundary from './components/ErrorBoundary'
import PageLayout from './components/layout/PageLayout'
import Landing from './pages/Landing'
import Login from './pages/Login'
import Onboarding from './pages/Onboarding'
import Home from './pages/Home'
import Jobs from './pages/Jobs'
import JobDetail from './pages/JobDetail'
import Recruiters from './pages/Recruiters'
import Dashboard from './pages/Dashboard'
import Settings from './pages/Settings'
import Profile from './pages/Profile'
import { WifiOff } from 'lucide-react'

function LoadingScreen() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-surface">
      <div className="animate-spin rounded-full h-10 w-10 border-4 border-brand border-t-transparent" />
    </div>
  )
}

function ConnectionError() {
  const { retrySettings } = useAuthContext()
  const [retrying, setRetrying] = useState(false)

  const handleRetry = async () => {
    setRetrying(true)
    await retrySettings()
    setRetrying(false)
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-surface px-4">
      <div className="text-center max-w-sm">
        <div className="w-14 h-14 rounded-2xl bg-error/10 flex items-center justify-center mx-auto mb-4">
          <WifiOff className="w-7 h-7 text-error" />
        </div>
        <h2 className="text-lg font-bold text-brand-dark">Connection Error</h2>
        <p className="mt-2 text-sm text-text-secondary">
          Unable to reach the server. Make sure the backend is running and try again.
        </p>
        <button
          onClick={handleRetry}
          disabled={retrying}
          className="mt-6 h-10 px-6 bg-brand text-white text-sm font-semibold rounded-xl hover:bg-brand-hover transition disabled:opacity-50 cursor-pointer"
        >
          {retrying ? 'Retrying...' : 'Retry'}
        </button>
      </div>
    </div>
  )
}

function LandingRoute() {
  const { user, settings, loading, settingsError } = useAuthContext()
  if (loading) return <LoadingScreen />
  if (user && settingsError) return <ConnectionError />
  if (user && settings?.onboarding_done) return <Navigate to="/home" replace />
  if (user && settings && !settings.onboarding_done) return <Navigate to="/onboarding" replace />
  return <Landing />
}

function LoginRoute() {
  const { user, settings, loading, settingsError } = useAuthContext()
  if (loading) return <LoadingScreen />
  if (user && settingsError) return <ConnectionError />
  if (user && settings?.onboarding_done) return <Navigate to="/home" replace />
  if (user && settings && !settings.onboarding_done) return <Navigate to="/onboarding" replace />
  return <Login />
}

function ProtectedRoute() {
  const { user, settings, loading, settingsError } = useAuthContext()
  if (loading) return <LoadingScreen />
  if (!user) return <Navigate to="/login" replace />
  if (settingsError) return <ConnectionError />
  if (!settings?.onboarding_done) return <Navigate to="/onboarding" replace />
  return <PageLayout><Outlet /></PageLayout>
}

function OnboardingRoute() {
  const { user, settings, loading, settingsError } = useAuthContext()
  if (loading) return <LoadingScreen />
  if (!user) return <Navigate to="/login" replace />
  if (settingsError) return <ConnectionError />
  if (settings?.onboarding_done) return <Navigate to="/home" replace />
  return <Outlet />
}

export default function App() {
  return (
    <ErrorBoundary>
    <Routes>
      <Route path="/" element={<LandingRoute />} />
      <Route path="/login" element={<LoginRoute />} />
      <Route element={<OnboardingRoute />}>
        <Route path="/onboarding" element={<Onboarding />} />
      </Route>
      <Route element={<ProtectedRoute />}>
        <Route path="/home" element={<Home />} />
        <Route path="/jobs" element={<Jobs />} />
        <Route path="/jobs/:id" element={<JobDetail />} />
        <Route path="/recruiters" element={<Recruiters />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/settings" element={<Settings />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    </ErrorBoundary>
  )
}
