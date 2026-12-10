import { useMemo, useState } from 'react'
import { useI18n } from '../../i18n'
import { useStore } from '../../state/store'
import { useToast } from '../../state/toast'
import { conflictMap, conflictsFor } from '../../lib/conflicts'
import { calculateEstimate, PACKAGES } from '../../lib/pricing'
import { fromLocalInput, localDateString, makeRef, toLocalInput, at } from '../../lib/dates'
import { robotName, ROBOTS } from '../../data/seed'
import type { Booking, BookingKind, BookingStatus, EventType, PackageId, RentalPeriod, RobotId } from '../../models'
import { Badge, type Tone } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Icon } from '../../components/ui/Icon'
import { Modal } from '../../components/ui/Modal'
import { EmptyState } from '../../components/ui/EmptyState'
import { Field } from '../../components/ui/Field'
import { PageHeader } from './PageHeader'
import { ROBOT_COLOR } from './LiveShow'

export const BOOKING_TONE: Record<BookingStatus, Tone> = { request: 'warn', confirmed: 'ok', completed: 'idle', cancelled: 'bad' }
const STATUSES: BookingStatus[] = ['request', 'confirmed', 'completed', 'cancelled']
const EVENT_TYPES: EventType[] = ['mall', 'exhibition', 'corporate', 'wedding', 'birthday', 'concert']

function Select({ value, onChange, children, label, id }: { value: string; onChange: (v: string) => void; children: React.ReactNode; label: string; id?: string }) {
  return (
    <label className="relative block">
      <span className="sr-only">{label}</span>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className="field appearance-none pr-10">
        {children}
      </select>
      <Icon name="chevronDown" className="pointer-events-none absolute right-3.5 top-1/2 size-5 -translate-y-1/2 text-ink-3" />
    </label>
  )
}

export function RobotChips({ ids }: { ids: RobotId[] }) {
  return (
    <span className="flex flex-wrap gap-1">
      {ids.map((id) => (
        <span key={id} className="inline-flex items-center gap-1.5 rounded-full border border-line bg-raised px-2 py-0.5 text-xs font-semibold">
          <span className="size-2 rounded-full" style={{ background: ROBOT_COLOR[id] }} />
          {robotName(id)}
        </span>
      ))}
    </span>
  )
}

export default function Bookings() {
  const { t, tk, tp, money, dateTime, date } = useI18n()
  const { bookings, ready, upsertBooking, setBookingStatus } = useStore()
  const toast = useToast()
  const [q, setQ] = useState('')
  const [status, setStatus] = useState<'all' | BookingStatus>('all')
  const [kind, setKind] = useState<'all' | BookingKind>('all')
  const [when, setWhen] = useState<'upcoming' | 'past' | 'all'>('upcoming')
  const [editing, setEditing] = useState<Booking | 'new' | null>(null)
  const [cancelling, setCancelling] = useState<Booking | null>(null)

  const conflicts = useMemo(() => conflictMap(bookings), [bookings])
  const byId = useMemo(() => new Map(bookings.map((b) => [b.id, b])), [bookings])

  const rows = useMemo(() => {
    const now = Date.now()
    const needle = q.trim().toLowerCase()
    return bookings
      .filter((b) => (status === 'all' ? true : b.status === status))
      .filter((b) => (kind === 'all' ? true : b.kind === kind))
      .filter((b) => (when === 'all' ? true : when === 'upcoming' ? Date.parse(b.end) >= now : Date.parse(b.end) < now))
      .filter((b) => !needle || [b.ref, b.customer, b.venue, b.city].some((s) => s.toLowerCase().includes(needle)))
      .sort((a, b) => (when === 'past' ? Date.parse(b.start) - Date.parse(a.start) : Date.parse(a.start) - Date.parse(b.start)))
  }, [bookings, q, status, kind, when])

  const conflictCount = useMemo(() => new Set([...conflicts.keys()]).size, [conflicts])
  const filtered = q || status !== 'all' || kind !== 'all' || when !== 'upcoming'

  const clear = () => { setQ(''); setStatus('all'); setKind('all'); setWhen('upcoming') }

  const confirm = (b: Booking) => {
    setBookingStatus(b.id, 'confirmed')
    toast(t('bookings.toastConfirmed', { ref: b.ref }))
  }

  return (
    <div>
      <PageHeader
        title={t('bookings.title')}
        subtitle={t('bookings.subtitle')}
        actions={<Button icon="plus" onClick={() => setEditing('new')}>{t('bookings.new')}</Button>}
      />

      {conflictCount > 0 && (
        <div role="alert" className="animate-rise mb-5 flex items-center gap-3 rounded-2xl border border-bad/30 bg-bad-soft px-5 py-3.5 text-sm font-semibold text-bad">
          <Icon name="alert" className="size-5 shrink-0" />
          <span className="flex-1">{t('bookings.conflictBanner')}</span>
          <span className="rounded-full bg-bad px-2.5 py-0.5 text-xs text-white dark:text-[#1a0508]">{tp('units.conflicts', conflictCount)}</span>
        </div>
      )}

      <div className="card animate-rise mb-5 grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-[1.6fr_repeat(3,1fr)]" style={{ animationDelay: '60ms' }}>
        <label className="relative block sm:col-span-2 lg:col-span-1">
          <span className="sr-only">{t('common.search')}</span>
          <Icon name="search" className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-ink-3" />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('bookings.searchPh')} className="field pl-11" />
        </label>
        <Select label={t('bookings.filterWhen')} value={when} onChange={(v) => setWhen(v as typeof when)}>
          <option value="upcoming">{t('bookings.whenUpcoming')}</option>
          <option value="past">{t('bookings.whenPast')}</option>
          <option value="all">{t('bookings.whenAll')}</option>
        </Select>
        <Select label={t('bookings.filterStatus')} value={status} onChange={(v) => setStatus(v as typeof status)}>
          <option value="all">{t('bookings.filterStatus')}: {t('common.all')}</option>
          {STATUSES.map((s) => <option key={s} value={s}>{tk(`bookingStatus.${s}`)}</option>)}
        </Select>
        <Select label={t('bookings.filterType')} value={kind} onChange={(v) => setKind(v as typeof kind)}>
          <option value="all">{t('bookings.filterType')}: {t('common.all')}</option>
          <option value="package">{t('kinds.package')}</option>
          <option value="rental">{t('kinds.rental')}</option>
        </Select>
      </div>

      <p className="mb-3 px-1 text-sm text-ink-3" aria-live="polite">{ready ? tp('units.results', rows.length) : ' '}</p>

      {!ready ? (
        <div className="card space-y-3 p-4" aria-busy="true">
          {Array.from({ length: 6 }, (_, i) => <div key={i} className="skeleton h-14" />)}
        </div>
      ) : rows.length === 0 ? (
        <div className="card">
          <EmptyState title={t('bookings.emptyTitle')} text={t('bookings.emptyText')} action={filtered ? <Button variant="secondary" onClick={clear}>{t('bookings.clearFilters')}</Button> : undefined} />
        </div>
      ) : (
        <>
          {/* Desktop table */}
          <div className="card hidden overflow-hidden lg:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line bg-sunken/60 text-xs uppercase tracking-wider text-ink-3">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">{t('bookings.colRef')}</th>
                  <th scope="col" className="px-4 py-3 font-semibold">{t('bookings.colCustomer')}</th>
                  <th scope="col" className="px-4 py-3 font-semibold">{t('bookings.colWhen')}</th>
                  <th scope="col" className="px-4 py-3 font-semibold">{t('bookings.colRobots')}</th>
                  <th scope="col" className="px-4 py-3 font-semibold">{t('bookings.colStatus')}</th>
                  <th scope="col" className="px-4 py-3 text-right font-semibold">{t('bookings.colTotal')}</th>
                  <th scope="col" className="px-4 py-3 text-right font-semibold"><span className="sr-only">{t('common.actions')}</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((b, i) => {
                  const c = conflicts.get(b.id)
                  return (
                    <tr key={b.id} className={`animate-fade transition-colors hover:bg-sunken/50 ${c ? 'bg-bad-soft/40' : ''}`} style={{ animationDelay: `${Math.min(i, 12) * 25}ms` }}>
                      <td className="px-4 py-3.5 align-top">
                        <span className="font-mono text-xs font-semibold">{b.ref}</span>
                        <span className="mt-1 block text-xs text-ink-3">{tk(`kinds.${b.kind}`)} · {b.kind === 'package' ? tk(`packages.${b.packageId}.name`) : tk(`periods.${b.rentalPeriod}`)}</span>
                      </td>
                      <td className="px-4 py-3.5 align-top">
                        <span className="font-semibold">{b.customer}</span>
                        <span className="mt-0.5 block text-xs text-ink-3">{tk(`eventTypes.${b.eventType}`)} · {b.venue}</span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 align-top">
                        <span className="font-medium">{dateTime(b.start)}</span>
                        <span className="mt-0.5 block text-xs text-ink-3">{date(b.end, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false })}</span>
                      </td>
                      <td className="px-4 py-3.5 align-top">
                        <RobotChips ids={b.robotIds} />
                        {c && (
                          <span className="mt-1.5 flex flex-col gap-0.5">
                            {c.map((x) => (
                              <span key={x.otherId + x.robotId} className="inline-flex items-center gap-1 text-xs font-semibold text-bad">
                                <Icon name="alert" className="size-3.5" />
                                {t('bookings.conflictDetail', { robot: robotName(x.robotId), ref: byId.get(x.otherId)?.ref ?? '' })}
                              </span>
                            ))}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 align-top">
                        <div className="flex flex-col items-start gap-1">
                          <Badge tone={BOOKING_TONE[b.status]}>{tk(`bookingStatus.${b.status}`)}</Badge>
                          {c && <Badge tone="bad" dot pulse>{t('bookings.conflict')}</Badge>}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-right align-top font-mono font-semibold">{money(b.totalAed)}</td>
                      <td className="px-4 py-3.5 align-top">
                        <RowActions b={b} onEdit={() => setEditing(b)} onConfirm={() => confirm(b)} onCancel={() => setCancelling(b)} />
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <ul className="grid grid-cols-[minmax(0,1fr)] gap-3 lg:hidden">
            {rows.map((b, i) => {
              const c = conflicts.get(b.id)
              return (
                <li key={b.id} className={`card animate-rise min-w-0 p-4 ${c ? 'border-bad/50' : ''}`} style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-mono text-xs font-semibold text-ink-3">{b.ref}</p>
                      <p className="mt-0.5 truncate font-semibold">{b.customer}</p>
                      <p className="truncate text-sm text-ink-2">{tk(`eventTypes.${b.eventType}`)} · {b.venue}</p>
                    </div>
                    <Badge tone={BOOKING_TONE[b.status]}>{tk(`bookingStatus.${b.status}`)}</Badge>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm">
                    <span className="flex items-center gap-1.5 text-ink-2"><Icon name="calendar" className="size-4" />{dateTime(b.start)}</span>
                    <span className="font-mono font-semibold">{money(b.totalAed)}</span>
                  </div>
                  <div className="mt-3"><RobotChips ids={b.robotIds} /></div>
                  {c && c.map((x) => (
                    <p key={x.otherId + x.robotId} className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-bad">
                      <Icon name="alert" className="size-4" />
                      {t('bookings.conflictDetail', { robot: robotName(x.robotId), ref: byId.get(x.otherId)?.ref ?? '' })}
                    </p>
                  ))}
                  <div className="mt-3 border-t border-line pt-3">
                    <RowActions b={b} onEdit={() => setEditing(b)} onConfirm={() => confirm(b)} onCancel={() => setCancelling(b)} wide />
                  </div>
                </li>
              )
            })}
          </ul>
        </>
      )}

      {editing && (
        <BookingEditor
          key={editing === 'new' ? 'new' : editing.id}
          booking={editing === 'new' ? null : editing}
          all={bookings}
          onClose={() => setEditing(null)}
          onSave={(b, isNew) => {
            upsertBooking(b)
            setEditing(null)
            toast(t(isNew ? 'bookings.toastCreated' : 'bookings.toastUpdated', { ref: b.ref }))
          }}
        />
      )}

      <Modal
        open={!!cancelling}
        onClose={() => setCancelling(null)}
        size="sm"
        title={cancelling ? t('bookings.cancelTitle', { ref: cancelling.ref }) : ''}
        footer={
          <>
            <Button variant="secondary" onClick={() => setCancelling(null)}>{t('bookings.cancelKeep')}</Button>
            <Button
              variant="danger"
              onClick={() => {
                if (!cancelling) return
                setBookingStatus(cancelling.id, 'cancelled')
                toast(t('bookings.toastCancelled', { ref: cancelling.ref }), 'info')
                setCancelling(null)
              }}
            >
              {t('bookings.cancelAction')}
            </Button>
          </>
        }
      >
        <p className="text-ink-2">{t('bookings.cancelText')}</p>
      </Modal>
    </div>
  )
}

function RowActions({ b, onEdit, onConfirm, onCancel, wide }: { b: Booking; onEdit: () => void; onConfirm: () => void; onCancel: () => void; wide?: boolean }) {
  const { t } = useI18n()
  const active = b.status === 'request' || b.status === 'confirmed'
  return (
    <div className={`flex items-center gap-1 ${wide ? 'flex-wrap' : 'justify-end'}`}>
      {b.status === 'request' && (
        <Button size="sm" variant="secondary" icon="check" className="min-h-11 lg:min-h-9" onClick={onConfirm}>{t('bookings.confirmAction')}</Button>
      )}
      <button type="button" onClick={onEdit} className="grid size-11 place-items-center rounded-full text-ink-2 transition hover:bg-sunken hover:text-ink lg:size-9" aria-label={`${t('common.edit')} ${b.ref}`} title={t('common.edit')}>
        <Icon name="edit" className="size-4.5" />
      </button>
      {active && (
        <button type="button" onClick={onCancel} className="grid size-11 place-items-center rounded-full text-ink-2 transition hover:bg-bad-soft hover:text-bad lg:size-9" aria-label={`${t('bookings.cancelAction')} ${b.ref}`} title={t('bookings.cancelAction')}>
          <Icon name="x" className="size-4.5" />
        </button>
      )}
    </div>
  )
}

interface Draft {
  customer: string
  email: string
  phone: string
  eventType: EventType
  kind: BookingKind
  packageId: PackageId
  rentalPeriod: RentalPeriod
  units: number
  robotIds: RobotId[]
  venue: string
  city: string
  guests: string
  start: string
  end: string
  status: BookingStatus
  notes: string
}

function BookingEditor({ booking, all, onClose, onSave }: { booking: Booking | null; all: Booking[]; onClose: () => void; onSave: (b: Booking, isNew: boolean) => void }) {
  const { t, tk, money } = useI18n()
  const [d, setD] = useState<Draft>(() =>
    booking
      ? {
          customer: booking.customer, email: booking.email, phone: booking.phone, eventType: booking.eventType, kind: booking.kind,
          packageId: booking.packageId ?? 'spotlight', rentalPeriod: booking.rentalPeriod ?? 'hourly', units: booking.units,
          robotIds: booking.robotIds, venue: booking.venue, city: booking.city, guests: String(booking.guests),
          start: toLocalInput(booking.start), end: toLocalInput(booking.end), status: booking.status, notes: booking.notes ?? '',
        }
      : {
          customer: '', email: '', phone: '', eventType: 'mall', kind: 'package', packageId: 'spotlight', rentalPeriod: 'hourly', units: 1,
          robotIds: ['nova-1'], venue: '', city: 'Dubai', guests: '100', start: toLocalInput(at(3, 18)), end: toLocalInput(at(3, 19)), status: 'request', notes: '',
        },
  )
  const [tried, setTried] = useState(false)
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((s) => ({ ...s, [k]: v }))

  const startIso = fromLocalInput(d.start)
  const endIso = fromLocalInput(d.end)
  const errors: Partial<Record<keyof Draft, string>> = {}
  if (d.customer.trim().length < 2) errors.customer = t('booking.errors.name')
  if (d.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.email)) errors.email = t('booking.errors.email')
  if (!d.venue.trim()) errors.venue = t('booking.errors.required')
  if (!startIso) errors.start = t('booking.errors.required')
  if (!endIso) errors.end = t('booking.errors.required')
  else if (startIso && Date.parse(endIso) <= Date.parse(startIso)) errors.end = t('bookings.endBeforeStart')
  if (!d.robotIds.length) errors.robotIds = t('bookings.pickRobot')
  const g = Number(d.guests)
  if (!Number.isInteger(g) || g < 1 || g > 5000) errors.guests = t('booking.errors.guests')

  const total = calculateEstimate({
    kind: d.kind, packageId: d.packageId, rentalPeriod: d.rentalPeriod, units: d.units, robotId: d.robotIds[0], guests: g || 0,
    date: startIso ? localDateString(new Date(startIso)) : undefined,
  }).total

  const draftId = booking?.id ?? 'draft'
  const clashes = startIso && endIso && !errors.end ? conflictsFor({ id: draftId, robotIds: d.robotIds, start: startIso, end: endIso, status: d.status }, all) : []
  const show = (k: keyof Draft) => (tried ? errors[k] : undefined)

  const save = () => {
    setTried(true)
    if (Object.keys(errors).length) return
    const b: Booking = {
      id: booking?.id ?? `bk-ops-${Date.now()}`,
      ref: booking?.ref ?? makeRef(),
      customer: d.customer.trim(), email: d.email.trim(), phone: d.phone.trim(), eventType: d.eventType, kind: d.kind,
      packageId: d.kind === 'package' ? d.packageId : undefined, rentalPeriod: d.kind === 'rental' ? d.rentalPeriod : undefined,
      units: d.units, robotIds: d.robotIds, venue: d.venue.trim(), city: d.city, guests: g, start: startIso, end: endIso,
      status: d.status, totalAed: total, notes: d.notes.trim() || undefined, rating: booking?.rating, createdAt: booking?.createdAt ?? new Date().toISOString(),
    }
    onSave(b, !booking)
  }

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title={booking ? t('bookings.editTitle', { ref: booking.ref }) : t('bookings.createTitle')}
      footer={
        <>
          <span className="mr-auto self-center text-sm text-ink-2">{t('booking.lineTotal')}: <strong className="font-mono text-ink">{money(total)}</strong></span>
          <Button variant="secondary" onClick={onClose}>{t('common.cancel')}</Button>
          <Button icon="check" onClick={save}>{booking ? t('common.save') : t('common.create')}</Button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {clashes.length > 0 && (
          <div role="alert" className="animate-fade flex items-start gap-3 rounded-2xl border border-bad/30 bg-bad-soft px-4 py-3 text-sm font-medium text-bad sm:col-span-2">
            <Icon name="alert" className="mt-0.5 size-5 shrink-0" />
            <span>{clashes.map((c) => t('bookings.draftConflict', { robot: robotName(c.robotId), ref: all.find((b) => b.id === c.otherId)?.ref ?? '' })).join(' ')}</span>
          </div>
        )}
        <Field id="be-customer" label={t('bookings.customer')} error={show('customer')}>
          <input id="be-customer" className="field" aria-invalid={!!show('customer') || undefined} value={d.customer} onChange={(e) => set('customer', e.target.value)} />
        </Field>
        <Field id="be-event" label={t('booking.eventType')}>
          <Select id="be-event" label={t('booking.eventType')} value={d.eventType} onChange={(v) => set('eventType', v as EventType)}>
            {EVENT_TYPES.map((e) => <option key={e} value={e}>{tk(`eventTypes.${e}`)}</option>)}
          </Select>
        </Field>
        <Field id="be-email" label={t('booking.email')} error={show('email')} optional={t('common.optional')}>
          <input id="be-email" type="email" className="field" value={d.email} onChange={(e) => set('email', e.target.value)} />
        </Field>
        <Field id="be-phone" label={t('booking.phone')} optional={t('common.optional')}>
          <input id="be-phone" type="tel" className="field" value={d.phone} onChange={(e) => set('phone', e.target.value)} />
        </Field>
        <Field id="be-kind" label={t('bookings.filterType')}>
          <Select id="be-kind" label={t('bookings.filterType')} value={d.kind} onChange={(v) => setD((s) => ({ ...s, kind: v as BookingKind, units: v === 'rental' && s.rentalPeriod === 'hourly' ? Math.max(2, s.units) : s.units }))}>
            <option value="package">{t('kinds.package')}</option>
            <option value="rental">{t('kinds.rental')}</option>
          </Select>
        </Field>
        {d.kind === 'package' ? (
          <Field id="be-pkg" label={t('booking.package')}>
            <Select id="be-pkg" label={t('booking.package')} value={d.packageId} onChange={(v) => setD((s) => ({ ...s, packageId: v as PackageId, robotIds: v === 'grand' ? ['nova-1', 'orbit-2', 'echo-3'] : s.robotIds.slice(0, PACKAGES[v as PackageId].robots) }))}>
              {(Object.keys(PACKAGES) as PackageId[]).map((p) => <option key={p} value={p}>{tk(`packages.${p}.name`)}</option>)}
            </Select>
          </Field>
        ) : (
          <Field id="be-period" label={t('booking.period')}>
            <Select id="be-period" label={t('booking.period')} value={d.rentalPeriod} onChange={(v) => set('rentalPeriod', v as RentalPeriod)}>
              {(['hourly', 'daily', 'weekly'] as const).map((p) => <option key={p} value={p}>{tk(`periods.${p}`)}</option>)}
            </Select>
          </Field>
        )}
        <Field id="be-start" label={t('bookings.start')} error={show('start')}>
          <input id="be-start" type="datetime-local" className="field" value={d.start} onChange={(e) => set('start', e.target.value)} />
        </Field>
        <Field id="be-end" label={t('bookings.end')} error={show('end') ?? (!tried ? errors.end : undefined)}>
          <input id="be-end" type="datetime-local" className="field" aria-invalid={!!errors.end || undefined} value={d.end} onChange={(e) => set('end', e.target.value)} />
        </Field>
        <Field id="be-units" label={d.kind === 'package' ? t('booking.sets') : t('booking.duration')}>
          <input id="be-units" type="number" min={1} max={12} className="field" value={d.units} onChange={(e) => set('units', Math.max(1, Math.min(12, Number(e.target.value) || 1)))} />
        </Field>
        <Field id="be-guests" label={t('booking.guests')} error={show('guests')}>
          <input id="be-guests" type="number" min={1} className="field" value={d.guests} onChange={(e) => set('guests', e.target.value)} />
        </Field>
        <Field id="be-venue" label={t('booking.venue')} error={show('venue')} className="sm:col-span-2">
          <input id="be-venue" className="field" value={d.venue} onChange={(e) => set('venue', e.target.value)} />
        </Field>
        <fieldset className="sm:col-span-2">
          <legend className="mb-1.5 text-sm font-medium">{t('bookings.robots')}</legend>
          <div className="flex flex-wrap gap-2">
            {ROBOTS.map((r) => {
              const on = d.robotIds.includes(r.id)
              return (
                <label key={r.id} className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-full border-2 px-4 text-sm font-semibold transition-all has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent ${on ? 'border-accent bg-accent-soft/60' : 'border-line hover:border-line-strong'}`}>
                  <input type="checkbox" className="sr-only" checked={on} onChange={() => set('robotIds', on ? d.robotIds.filter((x) => x !== r.id) : [...d.robotIds, r.id])} />
                  <span className="size-2.5 rounded-full" style={{ background: ROBOT_COLOR[r.id] }} />
                  {r.name}
                  {on && <Icon name="check" className="size-4" />}
                </label>
              )
            })}
          </div>
          {show('robotIds') && <p className="mt-1.5 text-sm text-bad">{show('robotIds')}</p>}
        </fieldset>
        <Field id="be-status" label={t('bookings.status')}>
          <Select id="be-status" label={t('bookings.status')} value={d.status} onChange={(v) => set('status', v as BookingStatus)}>
            {STATUSES.map((s) => <option key={s} value={s}>{tk(`bookingStatus.${s}`)}</option>)}
          </Select>
        </Field>
        <Field id="be-notes" label={t('booking.notes')} optional={t('common.optional')}>
          <input id="be-notes" className="field" value={d.notes} onChange={(e) => set('notes', e.target.value)} />
        </Field>
      </div>
    </Modal>
  )
}
