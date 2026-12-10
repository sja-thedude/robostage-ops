import type { ReactNode } from 'react'

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="animate-rise mb-6 flex flex-col gap-4 sm:mb-8 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-semibold sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1.5 max-w-2xl text-ink-2">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

export function StatCard({ label, value, tone = 'default', icon, sub, delay = 0 }: { label: string; value: ReactNode; tone?: 'default' | 'ok' | 'warn' | 'bad' | 'accent'; icon?: ReactNode; sub?: ReactNode; delay?: number }) {
  const ring = { default: '', ok: 'text-ok', warn: 'text-warn', bad: 'text-bad', accent: 'text-accent-ink' }[tone]
  return (
    <div className="card animate-rise p-5 transition-[transform,box-shadow] duration-300 hover:-translate-y-0.5 hover:shadow-lift" style={{ animationDelay: `${delay}ms` }}>
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-ink-2">{label}</p>
        {icon && <span className={ring}>{icon}</span>}
      </div>
      <p className={`mt-2 font-display text-2xl font-semibold tracking-tight sm:text-[1.7rem] ${ring}`}>{value}</p>
      {sub && <p className="mt-1 text-xs text-ink-3">{sub}</p>}
    </div>
  )
}
