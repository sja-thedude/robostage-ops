import { useMemo, useState } from 'react'
import { useI18n } from '../../i18n'
import { useStore } from '../../state/store'
import { useToast } from '../../state/toast'
import type { Invoice, InvoiceStatus } from '../../models'
import { Badge, type Tone } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Icon } from '../../components/ui/Icon'
import { EmptyState } from '../../components/ui/EmptyState'
import { Segmented } from '../../components/ui/Segmented'
import { AnimatedNumber } from '../../components/ui/AnimatedNumber'
import { PageHeader, StatCard } from './PageHeader'

const TONE: Record<InvoiceStatus, Tone> = { paid: 'ok', pending: 'warn', overdue: 'bad', refunded: 'idle' }

export default function Payments() {
  const { t, tk, money, date } = useI18n()
  const { invoices, ready, markInvoicePaid } = useStore()
  const toast = useToast()
  const [filter, setFilter] = useState<'all' | InvoiceStatus>('all')
  const [paying, setPaying] = useState<string | null>(null)

  const totals = useMemo(() => {
    const sum = (f: (i: Invoice) => number) => invoices.reduce((a, i) => a + f(i), 0)
    return {
      collected: sum((i) => (i.status === 'paid' ? i.amountAed : i.depositPaid && i.status !== 'refunded' ? i.depositAed : 0)),
      outstanding: sum((i) => (i.status === 'pending' || i.status === 'overdue' ? i.amountAed - (i.depositPaid ? i.depositAed : 0) : 0)),
      overdue: sum((i) => (i.status === 'overdue' ? i.amountAed - (i.depositPaid ? i.depositAed : 0) : 0)),
      deposits: sum((i) => (i.depositPaid && (i.status === 'pending' || i.status === 'overdue') ? i.depositAed : 0)),
      refunds: sum((i) => i.refundAed),
    }
  }, [invoices])

  const rows = useMemo(
    () => invoices.filter((i) => filter === 'all' || i.status === filter).sort((a, b) => {
      const rank: Record<InvoiceStatus, number> = { overdue: 0, pending: 1, paid: 2, refunded: 3 }
      return rank[a.status] - rank[b.status] || Date.parse(a.dueAt) - Date.parse(b.dueAt)
    }),
    [invoices, filter],
  )

  const pay = async (i: Invoice) => {
    setPaying(i.id)
    await markInvoicePaid(i.id)
    setPaying(null)
    toast(t('payments.toastPaid', { number: i.number }))
  }

  const fmt = (n: number) => money(n)

  return (
    <div>
      <PageHeader title={t('payments.title')} subtitle={t('payments.subtitle')} />
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-5">
        <StatCard label={t('payments.collected')} value={ready ? <AnimatedNumber value={totals.collected} format={fmt} /> : '·'} tone="ok" icon={<Icon name="check" />} />
        <StatCard label={t('payments.outstanding')} value={ready ? <AnimatedNumber value={totals.outstanding} format={fmt} /> : '·'} tone="warn" icon={<Icon name="clock" />} delay={50} />
        <StatCard label={t('payments.overdueTotal')} value={ready ? <AnimatedNumber value={totals.overdue} format={fmt} /> : '·'} tone="bad" icon={<Icon name="alert" />} delay={100} />
        <StatCard label={t('payments.deposits')} value={ready ? <AnimatedNumber value={totals.deposits} format={fmt} /> : '·'} icon={<Icon name="shield" />} delay={150} />
        <StatCard label={t('payments.refunds')} value={ready ? <AnimatedNumber value={totals.refunds} format={fmt} /> : '·'} icon={<Icon name="refresh" />} delay={200} />
      </div>

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="no-scrollbar -mx-1 overflow-x-auto px-1">
          <Segmented
            label={t('bookings.filterStatus')}
            value={filter}
            onChange={setFilter}
            options={[{ value: 'all', label: t('common.all') }, ...(['overdue', 'pending', 'paid', 'refunded'] as const).map((s) => ({ value: s, label: tk(`payments.status.${s}`) }))]}
          />
        </div>
        <p className="flex items-center gap-2 text-xs text-ink-3"><Icon name="info" className="size-4" />{t('payments.simulated')}</p>
      </div>

      {!ready ? (
        <div className="card space-y-3 p-4" aria-busy="true">{Array.from({ length: 6 }, (_, i) => <div key={i} className="skeleton h-14" />)}</div>
      ) : rows.length === 0 ? (
        <div className="card"><EmptyState art="invoice" title={t('payments.emptyTitle')} text={t('payments.emptyText')} /></div>
      ) : (
        <div className="card overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="hidden border-b border-line bg-sunken/60 text-xs uppercase tracking-wider text-ink-3 md:table-header-group">
              <tr>
                <th scope="col" className="px-4 py-3 font-semibold">{t('payments.colNumber')}</th>
                <th scope="col" className="px-4 py-3 font-semibold">{t('payments.colCustomer')}</th>
                <th scope="col" className="px-4 py-3 font-semibold">{t('payments.colDue')}</th>
                <th scope="col" className="px-4 py-3 text-right font-semibold">{t('payments.colAmount')}</th>
                <th scope="col" className="px-4 py-3 font-semibold">{t('payments.colDeposit')}</th>
                <th scope="col" className="px-4 py-3 font-semibold">{t('payments.colStatus')}</th>
                <th scope="col" className="px-4 py-3"><span className="sr-only">{t('common.actions')}</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((i, idx) => (
                <tr key={i.id} className="animate-fade grid grid-cols-2 gap-x-4 gap-y-1 p-4 transition-colors hover:bg-sunken/50 md:table-row md:p-0" style={{ animationDelay: `${idx * 30}ms` }}>
                  <td className="md:px-4 md:py-3.5">
                    <span className="font-mono text-xs font-semibold">{i.number}</span>
                    <span className="block text-xs text-ink-3">{i.bookingRef}</span>
                  </td>
                  <td className="col-start-1 row-start-2 font-semibold md:px-4 md:py-3.5">{i.customer}</td>
                  <td className="col-start-1 text-ink-2 md:px-4 md:py-3.5">
                    <span className="md:hidden">{t('payments.colDue')}: </span>{date(i.dueAt)}
                    <span className="hidden text-xs text-ink-3 md:block">{t('payments.colIssued')} {date(i.issuedAt, { day: 'numeric', month: 'short' })}</span>
                  </td>
                  <td className="col-start-2 row-start-1 text-right font-mono font-semibold md:px-4 md:py-3.5">
                    {money(i.amountAed)}
                    {i.refundAed > 0 && <span className="block text-xs font-normal text-ink-3">{t('payments.refundOf', { amount: money(i.refundAed) })}</span>}
                  </td>
                  <td className="text-ink-2 md:px-4 md:py-3.5">
                    <span className="font-mono text-xs">{money(i.depositAed)}</span>{' '}
                    <span className={`text-xs font-semibold ${i.depositPaid ? 'text-ok' : 'text-warn'}`}>{i.depositPaid ? t('payments.depositPaid') : t('payments.depositDue')}</span>
                  </td>
                  <td className="col-start-2 row-start-2 justify-self-end md:px-4 md:py-3.5"><Badge tone={TONE[i.status]} dot pulse={i.status === 'overdue'}>{tk(`payments.status.${i.status}`)}</Badge></td>
                  <td className="col-span-2 pt-2 md:px-4 md:py-3.5 md:text-right">
                    {(i.status === 'pending' || i.status === 'overdue') && (
                      <Button size="sm" variant={i.status === 'overdue' ? 'primary' : 'secondary'} className="min-h-11 w-full md:min-h-9 md:w-auto" icon="card" loading={paying === i.id} onClick={() => pay(i)}>
                        {paying === i.id ? t('payments.processing') : t('payments.markPaid')}
                      </Button>
                    )}
                    {i.status === 'paid' && i.paidAt && <span className="text-xs text-ink-3">{date(i.paidAt, { day: 'numeric', month: 'short' })}</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
