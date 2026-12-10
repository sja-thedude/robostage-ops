import { Link } from 'react-router-dom'
import { useI18n } from '../../i18n'
import { Logo } from './Logo'
import { Icon } from '../ui/Icon'

export function SiteFooter() {
  const { t } = useI18n()
  const year = new Date().getFullYear()
  return (
    <footer className="relative mt-24 overflow-hidden border-t border-line bg-raised">
      <div className="container-x grid gap-12 py-16 md:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
        <div>
          <Logo />
          <p className="mt-4 max-w-xs text-ink-2">{t('footer.tagline')}</p>
        </div>
        <div>
          <h2 className="eyebrow">{t('footer.product')}</h2>
          <ul className="mt-4 space-y-1">
            {[['/#packages', t('nav.packages')], ['/#rentals', t('nav.rentals')], ['/#robots', t('nav.robots')], ['/#book', t('nav.book')]].map(([href, label]) => (
              <li key={href}><Link to={href} className="inline-flex min-h-11 items-center text-ink-2 transition-colors hover:text-ink">{label}</Link></li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="eyebrow">{t('footer.company')}</h2>
          <ul className="mt-4 space-y-1">
            <li><Link to="/console" className="inline-flex min-h-11 items-center text-ink-2 transition-colors hover:text-ink">{t('nav.console')}</Link></li>
            <li><Link to="/console/api" className="inline-flex min-h-11 items-center text-ink-2 transition-colors hover:text-ink">{t('console.tabs.api')}</Link></li>
            <li><Link to="/about" className="inline-flex min-h-11 items-center text-ink-2 transition-colors hover:text-ink">{t('nav.about')}</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="eyebrow">{t('footer.contact')}</h2>
          <ul className="mt-4 space-y-3 text-ink-2">
            <li className="flex gap-3"><Icon name="pin" className="mt-0.5 size-5 shrink-0 text-ink-3" />{t('footer.address')}</li>
            <li><a href="mailto:hello@robostage.example" className="flex min-h-11 items-center gap-3 transition-colors hover:text-ink"><Icon name="mail" className="size-5 shrink-0 text-ink-3" />hello@robostage.example</a></li>
            <li className="flex gap-3"><Icon name="clock" className="mt-0.5 size-5 shrink-0 text-ink-3" />{t('footer.hours')}</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-line">
        <div className="container-x flex flex-col gap-2 py-6 text-sm text-ink-3 sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} {t('footer.rights')}</p>
          <p>{t('common.sampleData')}</p>
        </div>
      </div>
    </footer>
  )
}
