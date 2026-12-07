import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { supabase, isSupabaseConfigured } from './lib/supabase'
import { RegistrationPage } from './pages/RegistrationPage'
import { recordAnalytics } from './lib/analytics'

const AdminPage = lazy(() => import('./pages/AdminPage').then((module) => ({ default: module.AdminPage })))
const BureauPage = lazy(() => import('./pages/BureauPage').then((module) => ({ default: module.BureauPage })))
const DebatePage = lazy(() => import('./pages/DebatePage').then((module) => ({ default: module.DebatePage })))
const TimerPage = lazy(() => import('./pages/TimerPage').then((module) => ({ default: module.TimerPage })))
const GalleryPage = lazy(() => import('./pages/GalleryPage').then((module) => ({ default: module.GalleryPage })))

function RouteLoading() {
  return <main className="route-loading" role="status">Chargement de la page…</main>
}

export default function App() {
  const [route, setRoute] = useState(window.location.pathname)
  const [session, setSession] = useState(null)

  useEffect(() => {
    if (!supabase) return undefined
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => setSession(nextSession))
    return () => listener.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (route.startsWith('/admin')) return
    const page = ['/', '/galerie', '/le-debat', '/chrono', '/bureau'].includes(route) ? route : '/'
    void recordAnalytics('page_view', page, { oncePerSession: true })
  }, [route])

  useEffect(() => {
    const onPopState = () => setRoute(window.location.pathname)
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  const navigate = (path) => {
    window.history.pushState({}, '', path)
    setRoute(path)
    window.scrollTo({ top: 0, behavior: 'auto' })
  }
  const goHome = () => navigate('/')
  const goBureau = () => navigate('/bureau')
  const goDebate = () => navigate('/le-debat')
  const goTimer = () => navigate('/chrono')

  if (route.startsWith('/admin')) {
    return <Suspense fallback={<RouteLoading />}><AdminPage session={session} onHome={goHome} isConfigured={isSupabaseConfigured} /></Suspense>
  }
  if (route.startsWith('/bureau')) {
    return <Suspense fallback={<RouteLoading />}><BureauPage onHome={goHome} onDebate={goDebate} onTimer={goTimer} /></Suspense>
  }
  if (route.startsWith('/le-debat')) {
    return <Suspense fallback={<RouteLoading />}><DebatePage onHome={goHome} onBureau={goBureau} onTimer={goTimer} /></Suspense>
  }
  if (route.startsWith('/chrono')) {
    return <Suspense fallback={<RouteLoading />}><TimerPage onHome={goHome} onBureau={goBureau} onDebate={goDebate} /></Suspense>
  }
  if (route.startsWith('/galerie')) {
    return <Suspense fallback={<RouteLoading />}><GalleryPage onHome={goHome} /></Suspense>
  }
  return <RegistrationPage onBureau={goBureau} onDebate={goDebate} onTimer={goTimer} />
}
