import { Link } from 'react-router-dom'
import { useI18n } from '../../i18n'

export function LogoMark({ className = 'size-9' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect width="64" height="64" rx="18" fill="var(--stage)" />
      <path d="M14 54 L28 14 h8 L50 54 Z" fill="var(--accent)" opacity=".25" />
      <rect x="20" y="22" width="24" height="20" rx="8" fill="#f6f3ee" />
      <circle cx="27" cy="32" r="3" fill="#14121f" />
      <circle cx="37" cy="32" r="3" fill="#14121f" />
      <rect x="30" y="12" width="4" height="8" rx="2" fill="var(--accent)" />
      <circle cx="32" cy="11" r="3.5" fill="var(--accent)" />
      <rect x="24" y="45" width="16" height="5" rx="2.5" fill="#f6f3ee" opacity=".55" />
    </svg>
  )
}

export function Logo({ to = '/', suffix = true }: { to?: string; suffix?: boolean }) {
  const { t } = useI18n()
  return (
    <Link to={to} className="group flex min-h-11 items-center gap-2.5 rounded-xl" aria-label={`${t('common.appName')} ${t('common.appSuffix')}`}>
      <LogoMark className="size-9 transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-105" />
      <span className="font-display text-[1.05rem] font-semibold tracking-tight">
        {t('common.appName')}
        {suffix && <span className="ml-1.5 rounded-md bg-accent px-1.5 py-0.5 align-[2px] font-mono text-[0.65rem] font-bold uppercase tracking-wider text-on-accent">{t('common.appSuffix')}</span>}
      </span>
    </Link>
  )
}
