import { lazy, Suspense, useEffect } from 'react'
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import { useI18n } from './i18n'
import { SiteHeader } from './components/layout/SiteHeader'
import { SiteFooter } from './components/layout/SiteFooter'
import Landing from './pages/Landing'

const About = lazy(() => import('./pages/About'))
const NotFound = lazy(() => import('./pages/NotFound'))
const ConsoleLayout = lazy(() => import('./pages/console/ConsoleLayout'))
const LiveShow = lazy(() => import('./pages/console/LiveShow'))
const Bookings = lazy(() => import('./pages/console/Bookings'))
const Rentals = lazy(() => import('./pages/console/Rentals'))
const Payments = lazy(() => import('./pages/console/Payments'))
const Reports = lazy(() => import('./pages/console/Reports'))
const RobotApi = lazy(() => import('./pages/console/RobotApi'))

function ScrollManager() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (hash) {
      const id = decodeURIComponent(hash.slice(1))
      let tries = 0
      const go = () => {
        const el = document.getElementById(id)
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
        else if (tries++ < 20) setTimeout(go, 50)
      }
      go()
    } else if (!pathname.startsWith('/console/') || pathname === '/console') {
      window.scrollTo({ top: 0 })
    }
  }, [pathname, hash])
  return null
}

function PageFallback() {
  return (
    <div className="container-x space-y-4 py-16" aria-busy="true">
      <div className="skeleton h-10 w-1/3" />
      <div className="skeleton h-5 w-2/3" />
      <div className="grid gap-4 pt-6 sm:grid-cols-3">
        <div className="skeleton h-40" />
        <div className="skeleton h-40" />
        <div className="skeleton h-40" />
      </div>
    </div>
  )
}

function PublicLayout() {
  const { t } = useI18n()
  return (
    <>
      <a href="#main" className="sr-only z-50 rounded-full bg-accent px-4 py-2 font-semibold text-on-accent focus:not-sr-only focus:fixed focus:left-4 focus:top-4">
        {t('common.skip')}
      </a>
      <SiteHeader />
      <main id="main">
        <Suspense fallback={<PageFallback />}>
          <Outlet />
        </Suspense>
      </main>
      <SiteFooter />
    </>
  )
}

export default function App() {
  return (
    <>
      <ScrollManager />
      <Routes>
        <Route element={<PublicLayout />}>
          <Route index element={<Landing />} />
          <Route path="about" element={<About />} />
          <Route path="*" element={<NotFound />} />
        </Route>
        <Route
          path="console"
          element={
            <Suspense fallback={<PageFallback />}>
              <ConsoleLayout />
            </Suspense>
          }
        >
          <Route index element={<Navigate to="live" replace />} />
          <Route path="live" element={<LiveShow />} />
          <Route path="bookings" element={<Bookings />} />
          <Route path="rentals" element={<Rentals />} />
          <Route path="payments" element={<Payments />} />
          <Route path="reports" element={<Reports />} />
          <Route path="api" element={<RobotApi />} />
        </Route>
      </Routes>
    </>
  )
}
