import { useMemo, useState } from 'react'
import { useI18n, translate } from '../../i18n'
import { useStore } from '../../state/store'
import { useToast } from '../../state/toast'
import { toCsv, downloadCsv } from '../../lib/csv'
import { DAY } from '../../lib/dates'
import { robotName, ROBOTS } from '../../data/seed'
import type { EventType } from '../../models'
import { Button } from '../../components/ui/Button'
import { Icon } from '../../components/ui/Icon'
import { Segmented } from '../../components/ui/Segmented'
import { AnimatedNumber } from '../../components/ui/AnimatedNumber'
import { PageHeader, StatCard } from './PageHeader'
import { ROBOT_COLOR } from './LiveShow'

const AVAILABLE_HOURS_PER_DAY = 10
const EVENT_TYPES: EventType[] = ['mall', 'exhibition', 'corporate', 'wedding', 'birthday', 'concert']

export default function Reports() {
  const { t, tk, tp, money, month, num, pct, locale } = useI18n()
  const { bookings, ready } = useStore()
  const toast = useToast()
  const [view, setView] = useState<'chart' | 'table'>('chart')
  const [hover, setHover] = useState<number | null>(null)

  const data = useMemo(() => {
    const now = new Date()
    const months = Array.from({ length: 6 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1)
      return { key: `${d.getFullYear()}-${d.getMonth()}`, date: d, revenue: 0, count: 0 }
    })
    const earned = bookings.filter((b) => b.status === 'completed' || b.status === 'confirmed')
    for (const b of earned) {
      const d = new Date(b.start)
      const m = months.find((x) => x.key === `${d.getFullYear()}-${d.getMonth()}`)
      if (m) { m.revenue += b.totalAed; m.count += 1 }
    }
    const byType = EVENT_TYPES.map((et) => ({ et, count: bookings.filter((b) => b.eventType === et && b.status !== 'cancelled').length })).sort((a, b) => b.count - a.count)

    const since = Date.now() - 30 * DAY
    const until = Date.now()
    const available = 30 * AVAILABLE_HOURS_PER_DAY
    const utilization = ROBOTS.map((r) => {
      let hours = 0
      for (const b of earned) {
        if (!b.robotIds.includes(r.id)) continue
        const s = Math.max(Date.parse(b.start), since)
        const e = Math.min(Date.parse(b.end), until)
        if (e <= s) continue
        // Cap each calendar day at the available operating hours.
        hours += Math.min((e - s) / 3_600_000, Math.ceil((e - s) / DAY) * AVAILABLE_HOURS_PER_DAY)
      }
      // Setup and pack-down: two crew hours per booking day on top of show time.
      const sessions = earned.filter((b) => b.robotIds.includes(r.id) && Date.parse(b.start) >= since && Date.parse(b.start) <= until).length
      hours += sessions * 2
      return { id: r.id, hours: Math.round(Math.min(hours, available)), ratio: Math.min(hours / available, 1) }
    })

    const rated = bookings.filter((b) => b.rating)
    const avgRating = rated.length ? rated.reduce((a, b) => a + (b.rating ?? 0), 0) / rated.length : 0
    const totalRevenue = months.reduce((a, m) => a + m.revenue, 0)
    const totalCount = months.reduce((a, m) => a + m.count, 0)
    return { months, byType, utilization, avgRating, ratedCount: rated.length, totalRevenue, avgBooking: totalCount ? totalRevenue / totalCount : 0, available }
  }, [bookings])

  const maxRev = Math.max(...data.months.map((m) => m.revenue), 1)
  const niceMax = Math.ceil(maxRev / 20000) * 20000
  const maxType = Math.max(...data.byType.map((x) => x.count), 1)

  const exportCsv = () => {
    const k = (key: string) => translate(locale, `reports.csv.${key}`)
    const headers = ['ref', 'customer', 'eventType', 'kind', 'start', 'end', 'robots', 'venue', 'guests', 'status', 'total'].map(k)
    const fmt = (iso: string) => {
      const d = new Date(iso)
      const p = (n: number) => String(n).padStart(2, '0')
      return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
    }
    const rows = [...bookings]
      .sort((a, b) => Date.parse(a.start) - Date.parse(b.start))
      .map((b) => [b.ref, b.customer, tk(`eventTypes.${b.eventType}`), tk(`kinds.${b.kind}`), fmt(b.start), fmt(b.end), b.robotIds.map(robotName).join(' + '), b.venue, b.guests, tk(`bookingStatus.${b.status}`), b.totalAed])
    downloadCsv(`robostage-bookings-${new Date().toISOString().slice(0, 10)}.csv`, toCsv(headers, rows))
    toast(t('reports.exported'))
  }

  if (!ready) {
    return (
      <div aria-busy="true">
        <div className="skeleton mb-8 h-12 w-1/3" />
        <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">{[0, 1, 2, 3].map((i) => <div key={i} className="skeleton h-28" />)}</div>
        <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]"><div className="skeleton h-96" /><div className="skeleton h-96" /></div>
      </div>
    )
  }

  const fullStars = Math.round(data.avgRating)

  return (
    <div>
      <PageHeader title={t('reports.title')} subtitle={t('reports.subtitle')} actions={<Button icon="download" onClick={exportCsv}>{t('reports.export')}</Button>} />

      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label={t('reports.totalRevenue')} value={<AnimatedNumber value={data.totalRevenue} format={(n) => money(n)} duration={900} />} tone="accent" icon={<Icon name="chart" />} />
        <StatCard label={t('reports.avgBooking')} value={<AnimatedNumber value={data.avgBooking} format={(n) => money(n)} duration={900} />} icon={<Icon name="card" />} delay={60} />
        <StatCard
          label={t('reports.rating')}
          value={<span className="flex items-baseline gap-2">{num(data.avgRating, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}<span className="text-base text-ink-3">/ 5</span></span>}
          icon={<span className="flex text-accent" aria-hidden="true">{[1, 2, 3, 4, 5].map((s) => <Icon key={s} name="star" className={`size-4 ${s <= fullStars ? '' : 'opacity-25'}`} />)}</span>}
          sub={tp('units.reviews', data.ratedCount)}
          delay={120}
        />
        <StatCard label={t('console.tabs.bookings')} value={tp('units.bookings', bookings.filter((b) => b.status !== 'cancelled').length)} icon={<Icon name="calendar" />} delay={180} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        {/* Revenue by month */}
        <section className="card animate-rise p-5 sm:p-6" style={{ animationDelay: '120ms' }} aria-labelledby="rev-title">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 id="rev-title" className="text-lg font-semibold">{t('reports.revenue')}</h2>
              <p className="text-sm text-ink-3">{t('reports.revenueNote')}</p>
            </div>
            <Segmented size="sm" label={t('reports.revenue')} value={view} onChange={setView} options={[{ value: 'chart', label: t('reports.viewChart') }, { value: 'table', label: t('reports.viewTable') }]} />
          </div>
          {view === 'chart' ? (
            <div className="relative mt-6" onMouseLeave={() => setHover(null)}>
              <svg viewBox="0 0 600 280" className="h-auto w-full overflow-visible" role="img" aria-label={t('reports.revenue')}>
                {[0, 0.25, 0.5, 0.75, 1].map((f) => (
                  <g key={f}>
                    <line x1="56" x2="600" y1={240 - f * 220} y2={240 - f * 220} stroke="var(--line)" strokeDasharray={f === 0 ? undefined : '3 4'} />
                    <text x="48" y={244 - f * 220} textAnchor="end" className="fill-ink-3 font-mono text-[11px]">
                      {num(niceMax * f, { notation: 'compact', maximumFractionDigits: 0 })}
                    </text>
                  </g>
                ))}
                {data.months.map((m, i) => {
                  const slot = 544 / data.months.length
                  const w = Math.min(54, slot - 24)
                  const x = 56 + slot * i + (slot - w) / 2
                  const h = Math.max(2, (m.revenue / niceMax) * 220)
                  const active = hover === i
                  return (
                    <g key={m.key} onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} onBlur={() => setHover(null)} tabIndex={0} role="graphics-symbol" aria-label={`${month(m.date)}: ${money(m.revenue)}`} className="cursor-default outline-none">
                      <rect x={56 + slot * i} y="10" width={slot} height="250" fill="transparent" />
                      {active && <rect x={56 + slot * i + 4} y="14" width={slot - 8} height="226" rx="10" fill="var(--bg-sunken)" />}
                      <path
                        className="bar-y"
                        style={{ animationDelay: `${i * 80}ms` }}
                        d={`M${x} 240 V${240 - h + 4} a4 4 0 0 1 4 -4 H${x + w - 4} a4 4 0 0 1 4 4 V240 Z`}
                        fill="var(--chart)"
                        opacity={hover === null || active ? 1 : 0.45}
                      />
                      <text x={x + w / 2} y="262" textAnchor="middle" className={`font-sans text-[12px] ${active ? 'fill-ink font-semibold' : 'fill-ink-3'}`}>{month(m.date)}</text>
                    </g>
                  )
                })}
              </svg>
              {hover !== null && (
                <div
                  className="animate-fade pointer-events-none absolute top-0 z-10 -translate-x-1/2 rounded-xl border border-line bg-raised px-3 py-2 text-sm shadow-lift"
                  style={{ left: `${((56 + (544 / data.months.length) * (hover + 0.5)) / 600) * 100}%` }}
                >
                  <p className="font-semibold">{month(data.months[hover].date)} {data.months[hover].date.getFullYear()}</p>
                  <p className="font-mono">{money(data.months[hover].revenue)}</p>
                  <p className="text-xs text-ink-3">{tp('units.bookings', data.months[hover].count)}</p>
                </div>
              )}
            </div>
          ) : (
            <div className="animate-fade mt-6 overflow-hidden rounded-xl border border-line">
              <table className="w-full text-sm">
                <thead className="bg-sunken/60 text-left text-xs uppercase tracking-wider text-ink-3">
                  <tr><th scope="col" className="px-4 py-2.5">{t('reports.month')}</th><th scope="col" className="px-4 py-2.5 text-right">{t('reports.count')}</th><th scope="col" className="px-4 py-2.5 text-right">{t('reports.amount')}</th></tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {data.months.map((m) => (
                    <tr key={m.key}><td className="px-4 py-2.5">{month(m.date)} {m.date.getFullYear()}</td><td className="px-4 py-2.5 text-right font-mono">{m.count}</td><td className="px-4 py-2.5 text-right font-mono font-semibold">{money(m.revenue)}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Bookings by type */}
        <section className="card animate-rise p-5 sm:p-6" style={{ animationDelay: '180ms' }} aria-labelledby="type-title">
          <h2 id="type-title" className="text-lg font-semibold">{t('reports.byType')}</h2>
          <ul className="mt-6 space-y-4">
            {data.byType.map((x, i) => (
              <li key={x.et} title={`${tk(`eventTypes.${x.et}`)}: ${x.count}`}>
                <div className="mb-1.5 flex items-center justify-between text-sm">
                  <span className="font-medium">{tk(`eventTypes.${x.et}`)}</span>
                  <span className="font-mono font-semibold tabular-nums">{x.count}</span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-sunken">
                  <div className="bar-x h-full rounded-full" style={{ width: `${(x.count / maxType) * 100}%`, background: 'var(--chart)', animationDelay: `${200 + i * 70}ms` }} />
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* Utilization */}
        <section className="card animate-rise p-5 sm:p-6 lg:col-span-2" style={{ animationDelay: '240ms' }} aria-labelledby="util-title">
          <h2 id="util-title" className="text-lg font-semibold">{t('reports.utilization')}</h2>
          <p className="text-sm text-ink-3">{t('reports.utilizationNote')}</p>
          <ul className="mt-6 grid gap-6 md:grid-cols-3">
            {data.utilization.map((u, i) => (
              <li key={u.id} className="rounded-2xl border border-line p-5">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 font-semibold"><span className="size-3 rounded-full" style={{ background: ROBOT_COLOR[u.id] }} />{robotName(u.id)}</span>
                  <span className="font-display text-2xl font-semibold">{pct(u.ratio)}</span>
                </div>
                <div className="mt-4 h-3 overflow-hidden rounded-full bg-sunken" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(u.ratio * 100)} aria-label={robotName(u.id)}>
                  <div className="bar-x h-full rounded-full" style={{ width: `${u.ratio * 100}%`, background: ROBOT_COLOR[u.id], animationDelay: `${300 + i * 100}ms` }} />
                </div>
                <p className="mt-2 font-mono text-xs text-ink-3">{t('reports.hoursBooked', { booked: num(u.hours), total: num(data.available) })}</p>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  )
}
