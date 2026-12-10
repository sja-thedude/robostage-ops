import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useI18n, type MsgKey } from '../../i18n'
import { usePageMeta } from '../../lib/usePageMeta'
import { FleetProvider, useFleet } from '../../state/fleet'
import { Logo } from '../../components/layout/Logo'
import { CurrencyToggle, LangToggle, ThemeToggle } from '../../components/layout/Toggles'
import { Icon } from '../../components/ui/Icon'

const TABS = [
  { to: 'live', icon: 'map', key: 'console.tabs.live' },
  { to: 'bookings', icon: 'calendar', key: 'console.tabs.bookings' },
  { to: 'rentals', icon: 'box', key: 'console.tabs.rentals' },
  { to: 'payments', icon: 'card', key: 'console.tabs.payments' },
  { to: 'reports', icon: 'chart', key: 'console.tabs.reports' },
  { to: 'api', icon: 'code', key: 'console.tabs.api' },
] as const

function ConnPill() {
  const { conn } = useFleet()
  const { t } = useI18n()
  const map = {
    connecting: { cls: 'bg-warn-soft text-warn', label: t('live.connecting') },
    connected: { cls: 'bg-ok-soft text-ok', label: t('live.connected') },
    error: { cls: 'bg-bad-soft text-bad', label: t('live.offline') },
  }[conn]
  return (
    <span className={`hidden items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors duration-500 md:inline-flex ${map.cls}`} role="status">
      <span className="relative inline-flex size-2">
        {conn !== 'error' && <span className="absolute inset-0 animate-ping rounded-full bg-current opacity-60" />}
        <span className="relative inline-flex size-2 rounded-full bg-current" />
      </span>
      {map.label}
    </span>
  )
}

function TabBar() {
  const { t } = useI18n()
  const loc = useLocation()
  const navRef = useRef<HTMLDivElement>(null)
  const [ind, setInd] = useState({ left: 0, width: 0 })

  useEffect(() => {
    const el = navRef.current?.querySelector<HTMLAnchorElement>('a[aria-current="page"]')
    if (el) {
      setInd({ left: el.offsetLeft, width: el.offsetWidth })
      el.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' })
    }
  }, [loc.pathname, t])

  return (
    <div ref={navRef} className="no-scrollbar relative -mb-px flex gap-1 overflow-x-auto" role="navigation" aria-label={t('console.title')}>
      {TABS.map((tab) => (
        <NavLink
          key={tab.to}
          to={tab.to}
          className={({ isActive }) =>
            `flex min-h-12 shrink-0 items-center gap-2 rounded-t-lg px-3.5 text-sm font-semibold transition-colors duration-200 ${isActive ? 'text-ink' : 'text-ink-3 hover:text-ink'}`
          }
        >
          <Icon name={tab.icon} className="size-4.5" />
          {t(tab.key as MsgKey)}
        </NavLink>
      ))}
      <span aria-hidden="true" className="absolute bottom-0 h-0.5 rounded-full bg-accent transition-all duration-300 ease-out" style={{ left: ind.left, width: ind.width }} />
    </div>
  )
}

export default function ConsoleLayout() {
  const { t } = useI18n()
  usePageMeta('meta.consoleTitle')
  return (
    <FleetProvider>
      <div className="min-h-dvh bg-bg">
        <a href="#console-main" className="sr-only z-50 rounded-full bg-accent px-4 py-2 font-semibold text-on-accent focus:not-sr-only focus:fixed focus:left-4 focus:top-4">
          {t('common.skip')}
        </a>
        <header className="sticky top-0 z-40 border-b border-line bg-bg/85 backdrop-blur-xl">
          <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6">
            <div className="flex min-w-0 items-center gap-4">
              <Logo to="/console/live" />
              <span className="hidden h-6 w-px bg-line lg:block" />
              <span className="hidden truncate text-sm text-ink-2 lg:block">{t('console.venue')}</span>
            </div>
            <div className="flex items-center gap-2">
              <ConnPill />
              <LangToggle />
              <div className="hidden sm:block"><CurrencyToggle /></div>
              <ThemeToggle />
              <Link to="/" className="hidden min-h-11 items-center gap-2 rounded-full px-3 text-sm font-semibold text-ink-2 transition hover:bg-sunken hover:text-ink md:inline-flex">
                <Icon name="external" className="size-4" />
                {t('nav.site')}
              </Link>
            </div>
          </div>
          <div className="mx-auto max-w-[1440px] px-2 sm:px-4">
            <TabBar />
          </div>
        </header>
        <main id="console-main" className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 sm:py-8">
          <Outlet />
        </main>
        <footer className="mx-auto flex max-w-[1440px] flex-col gap-2 px-4 pb-8 pt-2 text-xs text-ink-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>{t('common.sampleData')}</p>
          <p className="flex items-center gap-2">
            <span className="grid size-6 place-items-center rounded-full bg-accent-soft font-mono text-[10px] font-bold text-accent-ink">LH</span>
            {t('console.operator')}: {t('console.operatorName')}
          </p>
        </footer>
      </div>
    </FleetProvider>
  )
}
