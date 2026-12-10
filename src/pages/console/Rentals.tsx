import { useMemo } from 'react'
import { useI18n } from '../../i18n'
import { useStore } from '../../state/store'
import { useToast } from '../../state/toast'
import { daysBetween } from '../../lib/dates'
import { robotName, ROBOTS } from '../../data/seed'
import type { Rental } from '../../models'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Icon } from '../../components/ui/Icon'
import { EmptyState } from '../../components/ui/EmptyState'
import { RobotArt } from '../../components/art/Robots'
import { PageHeader, StatCard } from './PageHeader'

export default function Rentals() {
  const { t, tk, tp, date } = useI18n()
  const { rentals, ready, markReturned } = useStore()
  const toast = useToast()
  const now = Date.now()

  const { active, returned, overdue, dueSoon, outIds } = useMemo(() => {
    const active = rentals.filter((r) => r.state !== 'returned').sort((a, b) => Date.parse(a.dueDate) - Date.parse(b.dueDate))
    const returned = rentals.filter((r) => r.state === 'returned').sort((a, b) => Date.parse(b.returnedDate ?? b.dueDate) - Date.parse(a.returnedDate ?? a.dueDate))
    const out = active.filter((r) => r.state === 'out')
    const overdue = out.filter((r) => Date.parse(r.dueDate) < now)
    const dueSoon = out.filter((r) => { const d = Date.parse(r.dueDate) - now; return d >= 0 && d <= 48 * 3_600_000 })
    return { active, returned, overdue, dueSoon, outIds: new Set(out.map((r) => r.robotId)) }
  }, [rentals, now])

  const dueLabel = (r: Rental) => {
    const d = daysBetween(now, r.dueDate)
    if (Date.parse(r.dueDate) < now && r.state === 'out') return { text: tp('units.overdueDays', Math.max(1, -d)), tone: 'bad' as const }
    if (d === 0) return { text: t('rentalsTab.dueToday'), tone: 'warn' as const }
    return { text: tp('units.dueInDays', d), tone: 'idle' as const }
  }

  return (
    <div>
      <PageHeader title={t('rentalsTab.title')} subtitle={t('rentalsTab.subtitle')} />

      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label={t('rentalsTab.out')} value={ready ? outIds.size : '·'} icon={<Icon name="truck" />} />
        <StatCard label={t('rentalsTab.overdue')} value={ready ? overdue.length : '·'} tone={overdue.length ? 'bad' : 'default'} icon={<Icon name="alert" />} delay={60} />
        <StatCard label={t('rentalsTab.dueSoon')} value={ready ? dueSoon.length : '·'} tone={dueSoon.length ? 'warn' : 'default'} icon={<Icon name="clock" />} delay={120} />
        <StatCard label={t('rentalsTab.available')} value={ready ? ROBOTS.length - outIds.size : '·'} tone="ok" icon={<Icon name="home" />} delay={180} />
      </div>

      {ready && overdue.length > 0 && (
        <div className="mb-6 space-y-2">
          {overdue.map((r) => (
            <div key={r.id} role="alert" className="animate-rise flex flex-col gap-3 rounded-2xl border border-bad/30 bg-bad-soft px-5 py-4 sm:flex-row sm:items-center">
              <span className="relative grid size-10 shrink-0 place-items-center rounded-full bg-bad text-white dark:text-[#1a0508]">
                <span className="absolute inset-0 animate-ping rounded-full bg-bad opacity-30" />
                <Icon name="alert" className="relative size-5" />
              </span>
              <div className="flex-1">
                <p className="font-semibold text-bad">{t('rentalsTab.overdueAlert', { robot: robotName(r.robotId), customer: r.customer })}</p>
                <p className="text-sm text-ink-2">{dueLabel(r).text} · {r.location}</p>
              </div>
              <div className="flex gap-2">
                <a href={`tel:${r.contact.replace(/\s/g, '')}`} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-bad/30 px-4 text-sm font-semibold text-bad transition hover:bg-bad hover:text-white"><Icon name="phone" className="size-4" />{t('rentalsTab.call')}</a>
                <Button size="sm" variant="secondary" className="min-h-11" icon="check" onClick={() => { markReturned(r.id); toast(t('rentalsTab.toastReturned', { robot: robotName(r.robotId) })) }}>{t('rentalsTab.markReturned')}</Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {!ready ? (
        <div className="card space-y-3 p-4" aria-busy="true">{Array.from({ length: 4 }, (_, i) => <div key={i} className="skeleton h-20" />)}</div>
      ) : active.length === 0 ? (
        <div className="card"><EmptyState art="box" title={t('rentalsTab.emptyTitle')} text={t('rentalsTab.emptyText')} /></div>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {active.map((r, i) => {
            const due = dueLabel(r)
            const late = due.tone === 'bad'
            return (
              <li key={r.id} className={`card animate-rise overflow-hidden transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-lift ${late ? 'border-bad/50' : ''}`} style={{ animationDelay: `${i * 70}ms` }}>
                <div className="flex items-center gap-4 border-b border-line p-4">
                  <div className="grid size-16 shrink-0 place-items-end overflow-hidden rounded-2xl bg-stage">
                    <RobotArt id={r.robotId} live={r.state === 'out'} className="h-14 w-auto" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{robotName(r.robotId)}</p>
                    <p className="font-mono text-xs text-ink-3">{r.bookingRef}</p>
                  </div>
                  <Badge tone={r.state === 'out' ? (late ? 'bad' : 'info') : 'idle'} dot pulse={late}>{tk(`rentalsTab.state.${r.state}`)}</Badge>
                </div>
                <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 p-4 text-sm">
                  <dt className="text-ink-3">{t('rentalsTab.colCustomer')}</dt><dd className="font-medium">{r.customer}</dd>
                  <dt className="text-ink-3">{t('rentalsTab.colLocation')}</dt><dd>{r.location}</dd>
                  <dt className="text-ink-3">{t('rentalsTab.colOut')}</dt><dd>{date(r.outDate)}</dd>
                  <dt className="text-ink-3">{t('rentalsTab.colDue')}</dt>
                  <dd className="flex flex-wrap items-center gap-2">{date(r.dueDate)}<Badge tone={due.tone}>{due.text}</Badge></dd>
                </dl>
                {r.state === 'out' && (
                  <div className="flex gap-2 border-t border-line p-4">
                    <a href={`tel:${r.contact.replace(/\s/g, '')}`} className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full border border-line text-sm font-semibold transition hover:border-line-strong hover:bg-sunken"><Icon name="phone" className="size-4" />{t('rentalsTab.call')}</a>
                    <Button variant="secondary" icon="check" className="flex-1" onClick={() => { markReturned(r.id); toast(t('rentalsTab.toastReturned', { robot: robotName(r.robotId) })) }}>{t('rentalsTab.markReturned')}</Button>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}

      {ready && returned.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-3 text-lg font-semibold">{t('rentalsTab.history')}</h2>
          <ul className="card divide-y divide-line">
            {returned.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3 text-sm">
                <span className="font-semibold">{robotName(r.robotId)}</span>
                <span className="text-ink-2">{r.customer}</span>
                <span className="ml-auto flex items-center gap-2 text-ink-3">{date(r.returnedDate ?? r.dueDate)}<Badge tone="ok">{tk('rentalsTab.state.returned')}</Badge></span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
