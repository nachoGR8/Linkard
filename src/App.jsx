import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import RequireAuth from './components/RequireAuth'

const LandingPage = lazy(() => import('./pages/LandingPage'))
const AuthPage = lazy(() => import('./pages/AuthPage'))
const CreateCardPage = lazy(() => import('./pages/CreateCardPage'))
const DashboardPage = lazy(() => import('./pages/DashboardPage'))
const CardPublicPage = lazy(() => import('./pages/CardPublicPage'))

export default function App() {
  return (
    <Layout>
      <Suspense fallback={<div className="text-sm text-slate-600">Cargando…</div>}>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route
            path="/create"
            element={
              <RequireAuth>
                <CreateCardPage />
              </RequireAuth>
            }
          />
          <Route
            path="/dashboard"
            element={
              <RequireAuth>
                <DashboardPage />
              </RequireAuth>
            }
          />
          <Route path="/card/:slug" element={<CardPublicPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </Layout>
  )
}
