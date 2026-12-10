import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { useI18n } from '../../i18n'
import { Logo } from './Logo'
import { CurrencyToggle, LangToggle, ThemeToggle } from './Toggles'
import { ButtonLink } from '../ui/Button'
import { Icon } from '../ui/Icon'

export function SiteHeader() {
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const loc = useLocation()

  useEffect(() => setOpen(false), [loc.pathname, loc.hash])
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [open])

  const links = [
    { href: '/#packages', label: t('nav.packages') },
    { href: '/#rentals', label: t('nav.rentals') },
    { href: '/#robots', label: t('nav.robots') },
    { href: '/#faq', label: t('nav.faq') },
  ]

  return (
    <header className={`sticky top-0 z-40 transition-[background-color,box-shadow,border-color] duration-300 ${scrolled || open ? 'border-b border-line bg-bg/80 shadow-[0_8px_30px_-20px_rgb(0_0_0/0.25)] backdrop-blur-xl' : 'border-b border-transparent'}`}>
      <div className="container-x flex h-16 items-center justify-between gap-4 sm:h-18">
        <Logo />
        <nav aria-label="Primary" className="hidden items-center gap-1 lg:flex">
          {links.map((l) => (
            <Link key={l.href} to={l.href} className="relative rounded-full px-3.5 py-2 text-sm font-medium text-ink-2 transition-colors hover:text-ink after:absolute after:inset-x-3.5 after:bottom-1 after:h-px after:origin-left after:scale-x-0 after:bg-accent after:transition-transform after:duration-300 hover:after:scale-x-100">
              {l.label}
            </Link>
          ))}
          <NavLink to="/about" className={({ isActive }) => `rounded-full px-3.5 py-2 text-sm font-medium transition-colors hover:text-ink ${isActive ? 'text-ink' : 'text-ink-2'}`}>
            {t('nav.about')}
          </NavLink>
        </nav>
        <div className="flex items-center gap-2">
          <LangToggle />
          <div className="hidden items-center gap-2 sm:flex">
            <CurrencyToggle />
            <ThemeToggle />
          </div>
          <span className="hidden md:contents">
            <ButtonLink to="/console" variant="secondary" size="sm" icon="terminal" className="min-h-11">
              {t('nav.console')}
            </ButtonLink>
          </span>
          <span className="hidden xl:contents">
            <ButtonLink to="/#book" size="sm" className="min-h-11">
              {t('nav.book')}
            </ButtonLink>
          </span>
          <button
            type="button"
            className="grid size-11 place-items-center rounded-full border border-line bg-raised lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? t('common.closeMenu') : t('common.openMenu')}
            onClick={() => setOpen((o) => !o)}
          >
            <Icon name={open ? 'x' : 'menu'} />
          </button>
        </div>
      </div>
      {open && (
        <div id="mobile-nav" className="animate-fade fixed inset-x-0 top-16 bottom-0 z-40 overflow-y-auto border-t border-line bg-bg px-5 pb-10 pt-6 lg:hidden">
          <nav aria-label="Mobile" className="flex flex-col">
            {[...links, { href: '/about', label: t('nav.about') }].map((l, i) => (
              <Link key={l.href} to={l.href} className="animate-rise flex min-h-14 items-center justify-between border-b border-line font-display text-xl font-semibold" style={{ animationDelay: `${i * 50}ms` }}>
                {l.label}
                <Icon name="arrowRight" className="size-5 text-ink-3" />
              </Link>
            ))}
          </nav>
          <div className="mt-6 flex items-center gap-3">
            <CurrencyToggle />
            <ThemeToggle />
          </div>
          <div className="mt-8 grid gap-3">
            <ButtonLink to="/#book" size="lg">{t('nav.book')}</ButtonLink>
            <ButtonLink to="/console" size="lg" variant="secondary" icon="terminal">{t('nav.console')}</ButtonLink>
          </div>
        </div>
      )}
    </header>
  )
}
