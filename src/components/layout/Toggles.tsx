import { useI18n, type Locale } from '../../i18n'
import { useTheme } from '../../state/theme'
import { Icon } from '../ui/Icon'
import type { Currency } from '../../models'

export function LangToggle({ onDark = false }: { onDark?: boolean }) {
  const { locale, setLocale, t } = useI18n()
  const opts: { v: Locale; label: string; full: string }[] = [
    { v: 'en', label: t('common.lang.en'), full: t('common.lang.enFull') },
    { v: 'ru', label: t('common.lang.ru'), full: t('common.lang.ruFull') },
  ]
  return (
    <div role="group" aria-label={t('common.lang.label')} className={`relative inline-flex items-center rounded-full border p-1 ${onDark ? 'border-white/15 bg-white/5' : 'border-line bg-sunken'}`}>
      <span
        aria-hidden="true"
        className="absolute top-1 bottom-1 w-[calc(50%-4px)] rounded-full bg-accent shadow-sm transition-transform duration-300 ease-out"
        style={{ transform: locale === 'en' ? 'translateX(0)' : 'translateX(100%)' }}
      />
      {opts.map((o) => (
        <button
          key={o.v}
          type="button"
          lang={o.v}
          aria-pressed={locale === o.v}
          aria-label={o.full}
          onClick={() => setLocale(o.v)}
          className={`relative z-10 min-h-9 min-w-11 rounded-full px-2.5 font-mono text-xs font-bold tracking-wider transition-colors duration-300 ${locale === o.v ? 'text-on-accent' : onDark ? 'text-white/70 hover:text-white' : 'text-ink-3 hover:text-ink'}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function CurrencyToggle() {
  const { currency, setCurrency, t } = useI18n()
  const opts: Currency[] = ['AED', 'USD']
  return (
    <label className="relative inline-flex items-center">
      <span className="sr-only">{t('common.currency.label')}</span>
      <select
        value={currency}
        onChange={(e) => setCurrency(e.target.value as Currency)}
        className="min-h-11 cursor-pointer appearance-none rounded-full border border-line bg-raised py-1 pl-3.5 pr-8 font-mono text-xs font-bold tracking-wider text-ink transition hover:border-line-strong"
      >
        {opts.map((c) => <option key={c} value={c}>{c}</option>)}
      </select>
      <Icon name="chevronDown" className="pointer-events-none absolute right-2.5 size-4 text-ink-3" />
    </label>
  )
}

export function ThemeToggle() {
  const { theme, toggle } = useTheme()
  const { t } = useI18n()
  const dark = theme === 'dark'
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? t('common.theme.toLight') : t('common.theme.toDark')}
      title={dark ? t('common.theme.toLight') : t('common.theme.toDark')}
      className="relative grid size-11 place-items-center overflow-hidden rounded-full border border-line bg-raised text-ink transition hover:border-line-strong hover:shadow-card"
    >
      <Icon name="sun" className={`absolute size-5 transition-all duration-500 ${dark ? 'rotate-90 scale-0 opacity-0' : 'rotate-0 scale-100 opacity-100'}`} />
      <Icon name="moon" className={`absolute size-5 transition-all duration-500 ${dark ? 'rotate-0 scale-100 opacity-100' : '-rotate-90 scale-0 opacity-0'}`} />
    </button>
  )
}
