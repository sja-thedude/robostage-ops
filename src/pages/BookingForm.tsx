import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useI18n, type MsgKey } from '../i18n'
import { calculateEstimate, clampUnits, PACKAGES, RENTAL_MAX_UNITS, RENTAL_MIN_UNITS, PACKAGE_MAX_SETS } from '../lib/pricing'
import { DAY, localDateString, makeRef } from '../lib/dates'
import { ROBOTS } from '../data/seed'
import { useStore } from '../state/store'
import type { Booking, BookingKind, EventType, PackageId, RentalPeriod, RobotId } from '../models'
import { Field } from '../components/ui/Field'
import { Button } from '../components/ui/Button'
import { Icon } from '../components/ui/Icon'
import { RobotArt } from '../components/art/Robots'
import { TicketArt } from '../components/art/Scenes'
import { AnimatedNumber } from '../components/ui/AnimatedNumber'

export interface BookingPreset {
  kind: BookingKind
  packageId?: PackageId
  rentalPeriod?: RentalPeriod
  nonce?: number
}

interface FormState {
  eventType: EventType | ''
  date: string
  time: string
  venue: string
  guests: string
  kind: BookingKind
  packageId: PackageId
  rentalPeriod: RentalPeriod
  units: number
  robotId: RobotId | 'any'
  name: string
  email: string
  phone: string
  notes: string
}

type Errors = Partial<Record<keyof FormState, MsgKey>>

const EVENT_TYPES: EventType[] = ['mall', 'exhibition', 'corporate', 'wedding', 'birthday', 'concert']

const initial: FormState = {
  eventType: '',
  date: '',
  time: '18:00',
  venue: '',
  guests: '150',
  kind: 'package',
  packageId: 'showcase',
  rentalPeriod: 'hourly',
  units: 1,
  robotId: 'any',
  name: '',
  email: '',
  phone: '',
  notes: '',
}

function tomorrow() {
  return localDateString(new Date(Date.now() + DAY))
}

export function validate(f: FormState): Errors {
  const e: Errors = {}
  if (!f.eventType) e.eventType = 'booking.errors.required'
  if (!f.date) e.date = 'booking.errors.required'
  else if (f.date < tomorrow()) e.date = 'booking.errors.datePast'
  if (!f.time) e.time = 'booking.errors.required'
  if (!f.venue.trim()) e.venue = 'booking.errors.required'
  const g = Number(f.guests)
  if (!f.guests || !Number.isInteger(g) || g < 1 || g > 5000) e.guests = 'booking.errors.guests'
  if (f.kind === 'rental' && f.robotId === 'any') e.robotId = 'booking.errors.required'
  if (f.name.trim().length < 2) e.name = f.name.trim() ? 'booking.errors.name' : 'booking.errors.required'
  if (!f.email.trim()) e.email = 'booking.errors.required'
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email.trim())) e.email = 'booking.errors.email'
  if (!f.phone.trim()) e.phone = 'booking.errors.required'
  else if (f.phone.replace(/\D/g, '').length < 8) e.phone = 'booking.errors.phone'
  return e
}

export function BookingForm({ preset }: { preset: BookingPreset | null }) {
  const { t, tk, tp, money, date: fmtDate, locale } = useI18n()
  const { upsertBooking } = useStore()
  const [f, setF] = useState<FormState>(initial)
  const [touched, setTouched] = useState<Partial<Record<keyof FormState, boolean>>>({})
  const [submitted, setSubmitted] = useState(false)
  const [sending, setSending] = useState(false)
  const [submitError, setSubmitError] = useState(false)
  const [done, setDone] = useState<{ ref: string; form: FormState; total: number } | null>(null)
  const [copied, setCopied] = useState(false)
  const summaryRef = useRef<HTMLDivElement>(null)
  const doneRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!preset) return
    setDone(null)
    setF((s) => ({
      ...s,
      kind: preset.kind,
      packageId: preset.packageId ?? s.packageId,
      rentalPeriod: preset.rentalPeriod ?? s.rentalPeriod,
      units: clampUnits(preset.kind, preset.rentalPeriod ?? s.rentalPeriod, preset.kind === 'rental' ? RENTAL_MIN_UNITS[preset.rentalPeriod ?? s.rentalPeriod] : 1),
      robotId: preset.kind === 'rental' && s.robotId === 'any' ? 'nova-1' : s.robotId,
    }))
  }, [preset])

  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => setF((s) => ({ ...s, [k]: v }))
  const errors = useMemo(() => validate(f), [f])
  const show = (k: keyof FormState) => (submitted || touched[k] ? errors[k] : undefined)
  const blur = (k: keyof FormState) => () => setTouched((s) => ({ ...s, [k]: true }))

  const estimate = useMemo(
    () =>
      calculateEstimate({
        kind: f.kind,
        packageId: f.packageId,
        rentalPeriod: f.rentalPeriod,
        units: f.units,
        robotId: f.robotId,
        guests: Number(f.guests) || 0,
        date: f.date,
      }),
    [f],
  )

  const unitsKey = f.kind === 'package' ? 'units.sets' : f.rentalPeriod === 'hourly' ? 'units.hours' : f.rentalPeriod === 'daily' ? 'units.days' : 'units.weeks'
  const minU = f.kind === 'package' ? 1 : RENTAL_MIN_UNITS[f.rentalPeriod]
  const maxU = f.kind === 'package' ? PACKAGE_MAX_SETS : RENTAL_MAX_UNITS[f.rentalPeriod]

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setSubmitted(true)
    setSubmitError(false)
    if (Object.keys(errors).length) {
      summaryRef.current?.focus()
      const first = Object.keys(errors)[0]
      document.getElementById(`bf-${first}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return
    }
    setSending(true)
    await new Promise((r) => setTimeout(r, 1300))
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setSending(false)
      setSubmitError(true)
      return
    }
    const ref = makeRef()
    const start = new Date(`${f.date}T${f.time}`)
    const hours = f.kind === 'package' ? (PACKAGES[f.packageId].minutes / 60) * f.units + 0.5 * (f.units - 1) : f.rentalPeriod === 'hourly' ? f.units : f.rentalPeriod === 'daily' ? 10 + 24 * (f.units - 1) : 24 * 7 * f.units - 14
    const robotIds: RobotId[] =
      f.kind === 'package' && f.packageId === 'grand'
        ? ['nova-1', 'orbit-2', 'echo-3']
        : f.robotId !== 'any'
          ? f.kind === 'package' && f.packageId === 'showcase'
            ? [f.robotId, f.robotId === 'orbit-2' ? 'nova-1' : 'orbit-2']
            : [f.robotId]
          : f.kind === 'package' && f.packageId === 'showcase'
            ? ['nova-1', 'orbit-2']
            : ['nova-1']
    const b: Booking = {
      id: `bk-web-${Date.now()}`,
      ref,
      customer: f.name.trim(),
      email: f.email.trim(),
      phone: f.phone.trim(),
      eventType: f.eventType as EventType,
      kind: f.kind,
      packageId: f.kind === 'package' ? f.packageId : undefined,
      rentalPeriod: f.kind === 'rental' ? f.rentalPeriod : undefined,
      units: f.units,
      robotIds,
      venue: f.venue.trim(),
      city: 'Dubai',
      guests: Number(f.guests),
      start: start.toISOString(),
      end: new Date(start.getTime() + hours * 3_600_000).toISOString(),
      status: 'request',
      totalAed: estimate.total,
      notes: f.notes.trim() || undefined,
      createdAt: new Date().toISOString(),
    }
    upsertBooking(b)
    setSending(false)
    setDone({ ref, form: f, total: estimate.total })
    requestAnimationFrame(() => {
      doneRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      doneRef.current?.focus()
    })
  }

  const reset = () => {
    setF(initial)
    setTouched({})
    setSubmitted(false)
    setDone(null)
  }

  if (done) {
    const d = done.form
    return (
      <div ref={doneRef} tabIndex={-1} className="animate-pop grid gap-8 overflow-hidden rounded-[2rem] border border-line bg-bg p-6 outline-none sm:p-10 lg:grid-cols-[1fr_1.2fr] lg:p-14">
        <div className="flex flex-col items-center justify-center text-center lg:items-start lg:text-left">
          <TicketArt label={t('booking.done.imgAlt')} className="w-56 sm:w-64" />
          <h3 className="mt-6 text-3xl font-bold">{t('booking.done.title')}</h3>
          <p className="mt-3 max-w-md text-ink-2">{t('booking.done.text', { name: d.name.split(' ')[0], email: d.email })}</p>
          <div className="mt-6 inline-flex items-center gap-3 rounded-2xl border border-dashed border-accent bg-accent-soft py-2 pl-5 pr-2">
            <span className="text-left">
              <span className="block text-xs font-medium text-accent-ink">{t('booking.done.ref')}</span>
              <span className="block font-mono text-xl font-bold tracking-wider">{done.ref}</span>
            </span>
            <Button
              variant="ghost"
              size="sm"
              icon={copied ? 'check' : 'copy'}
              className="min-h-11"
              onClick={() => {
                navigator.clipboard?.writeText(done.ref).catch(() => {})
                setCopied(true)
                setTimeout(() => setCopied(false), 1800)
              }}
            >
              {copied ? t('booking.done.copied') : t('booking.done.copy')}
            </Button>
          </div>
        </div>
        <div className="grid gap-6">
          <div className="card p-6">
            <h4 className="font-semibold">{t('booking.done.summary')}</h4>
            <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2.5 text-sm">
              <dt className="text-ink-3">{t('booking.eventType')}</dt><dd>{tk(`eventTypes.${d.eventType}`)}</dd>
              <dt className="text-ink-3">{t('booking.date')}</dt><dd>{fmtDate(`${d.date}T${d.time}`, { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', hour12: false })}</dd>
              <dt className="text-ink-3">{t('booking.venue')}</dt><dd>{d.venue}</dd>
              <dt className="text-ink-3">{t('booking.guests')}</dt><dd>{tp('units.guests', Number(d.guests))}</dd>
              <dt className="text-ink-3">{t('booking.kind')}</dt>
              <dd>{d.kind === 'package' ? `${tk(`packages.${d.packageId}.name`)}, ${tp('units.sets', d.units)}` : `${tk(`periods.${d.rentalPeriod}`)}, ${tp(unitsKey, d.units)}`}</dd>
              <dt className="text-ink-3">{t('booking.robot')}</dt><dd>{d.robotId === 'any' ? t('booking.robotAny') : ROBOTS.find((r) => r.id === d.robotId)?.name}</dd>
              <dt className="font-semibold">{t('booking.lineTotal')}</dt><dd className="font-display font-bold">{money(done.total)} <span className="font-sans text-xs font-normal text-ink-3">{t('common.incVat')}</span></dd>
            </dl>
          </div>
          <div className="card p-6">
            <h4 className="font-semibold">{t('booking.done.next')}</h4>
            <ol className="mt-4 space-y-3">
              {(['n1', 'n2', 'n3'] as const).map((k, i) => (
                <li key={k} className="animate-rise flex gap-3 text-sm" style={{ animationDelay: `${200 + i * 120}ms` }}>
                  <span className="grid size-6 shrink-0 place-items-center rounded-full bg-accent font-mono text-xs font-bold text-on-accent">{i + 1}</span>
                  <span className="text-ink-2">{t(`booking.done.${k}`)}</span>
                </li>
              ))}
            </ol>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button variant="secondary" icon="refresh" onClick={reset}>{t('booking.done.another')}</Button>
            <Link to="/console/bookings" className="inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold text-accent-ink transition hover:bg-accent-soft">
              <Icon name="terminal" className="size-4" />
              {t('booking.done.console')}
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const hasErrors = submitted && Object.keys(errors).length > 0
  const inputProps = (k: keyof FormState) => ({
    id: `bf-${k}`,
    'aria-invalid': show(k) ? true : undefined,
    'aria-describedby': show(k) ? `bf-${k}-error` : undefined,
    onBlur: blur(k),
  })

  return (
    <form onSubmit={onSubmit} noValidate className="grid items-start gap-8 lg:grid-cols-[1.5fr_1fr]">
      <div className="space-y-6">
        <div ref={summaryRef} tabIndex={-1} aria-live="assertive" className="outline-none">
          {hasErrors && (
            <div className="animate-rise flex items-center gap-3 rounded-2xl border border-bad/30 bg-bad-soft px-5 py-4 text-sm font-medium text-bad">
              <Icon name="alert" className="size-5 shrink-0" />
              {t('booking.errorSummary')}
            </div>
          )}
          {submitError && (
            <div className="animate-rise flex items-center gap-3 rounded-2xl border border-bad/30 bg-bad-soft px-5 py-4 text-sm font-medium text-bad">
              <Icon name="wifiOff" className="size-5 shrink-0" />
              {t('booking.submitError')}
            </div>
          )}
        </div>

        {/* 1. Event */}
        <fieldset className="card p-6 sm:p-8">
          <legend className="sr-only">{t('booking.sectionEvent')}</legend>
          <SectionTitle n={1} label={t('booking.sectionEvent')} />
          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <Field id="bf-eventType" label={t('booking.eventType')} error={show('eventType') && t(show('eventType')!)} className="sm:col-span-2">
              <div className="relative">
                <select {...inputProps('eventType')} className="field appearance-none pr-10" value={f.eventType} onChange={(e) => set('eventType', e.target.value as EventType)}>
                  <option value="" disabled>{' '}</option>
                  {EVENT_TYPES.map((et) => <option key={et} value={et}>{tk(`eventTypes.${et}`)}</option>)}
                </select>
                <Icon name="chevronDown" className="pointer-events-none absolute right-3.5 top-1/2 size-5 -translate-y-1/2 text-ink-3" />
              </div>
            </Field>
            <Field id="bf-date" label={t('booking.date')} error={show('date') && t(show('date')!)}>
              <input {...inputProps('date')} type="date" lang={locale} min={tomorrow()} className="field" value={f.date} onChange={(e) => set('date', e.target.value)} />
            </Field>
            <Field id="bf-time" label={t('booking.time')} error={show('time') && t(show('time')!)}>
              <input {...inputProps('time')} type="time" step={900} className="field" value={f.time} onChange={(e) => set('time', e.target.value)} />
            </Field>
            <Field id="bf-venue" label={t('booking.venue')} error={show('venue') && t(show('venue')!)}>
              <input {...inputProps('venue')} className="field" autoComplete="off" placeholder={t('booking.venuePh')} value={f.venue} onChange={(e) => set('venue', e.target.value)} />
            </Field>
            <Field id="bf-guests" label={t('booking.guests')} error={show('guests') && t(show('guests')!)}>
              <input {...inputProps('guests')} type="number" inputMode="numeric" min={1} max={5000} className="field" value={f.guests} onChange={(e) => set('guests', e.target.value)} />
            </Field>
          </div>
        </fieldset>

        {/* 2. Show or rental */}
        <fieldset className="card p-6 sm:p-8">
          <legend className="sr-only">{t('booking.sectionShow')}</legend>
          <SectionTitle n={2} label={t('booking.sectionShow')} />
          <p className="mt-6 text-sm font-medium">{t('booking.kind')}</p>
          <div role="radiogroup" aria-label={t('booking.kind')} className="mt-2 grid gap-3 sm:grid-cols-2">
            {(['package', 'rental'] as const).map((k) => {
              const on = f.kind === k
              return (
                <button
                  key={k}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => setF((s) => ({ ...s, kind: k, units: k === 'package' ? 1 : RENTAL_MIN_UNITS[s.rentalPeriod], robotId: k === 'rental' && s.robotId === 'any' ? 'nova-1' : s.robotId }))}
                  className={`flex min-h-20 items-center gap-4 rounded-2xl border-2 p-4 text-left transition-all duration-300 ${on ? 'border-accent bg-accent-soft/60 shadow-card' : 'border-line hover:border-line-strong'}`}
                >
                  <span className={`grid size-11 shrink-0 place-items-center rounded-xl transition-colors duration-300 ${on ? 'bg-accent text-on-accent' : 'bg-sunken text-ink-2'}`}>
                    <Icon name={k === 'package' ? 'sparkles' : 'calendar'} />
                  </span>
                  <span>
                    <span className="block font-semibold">{t(k === 'package' ? 'booking.kindPackage' : 'booking.kindRental')}</span>
                    <span className="block text-sm text-ink-2">{t(k === 'package' ? 'booking.kindPackageHint' : 'booking.kindRentalHint')}</span>
                  </span>
                </button>
              )
            })}
          </div>

          <div key={f.kind} className="animate-fade mt-6 grid gap-5 sm:grid-cols-2">
            {f.kind === 'package' ? (
              <Field id="bf-packageId" label={t('booking.package')}>
                <div className="relative">
                  <select id="bf-packageId" className="field appearance-none pr-10" value={f.packageId} onChange={(e) => set('packageId', e.target.value as PackageId)}>
                    {(Object.keys(PACKAGES) as PackageId[]).map((p) => (
                      <option key={p} value={p}>{tk(`packages.${p}.name`)} · {money(PACKAGES[p].priceAed)}</option>
                    ))}
                  </select>
                  <Icon name="chevronDown" className="pointer-events-none absolute right-3.5 top-1/2 size-5 -translate-y-1/2 text-ink-3" />
                </div>
              </Field>
            ) : (
              <Field id="bf-rentalPeriod" label={t('booking.period')}>
                <div className="relative">
                  <select
                    id="bf-rentalPeriod"
                    className="field appearance-none pr-10"
                    value={f.rentalPeriod}
                    onChange={(e) => {
                      const p = e.target.value as RentalPeriod
                      setF((s) => ({ ...s, rentalPeriod: p, units: clampUnits('rental', p, s.units) }))
                    }}
                  >
                    {(['hourly', 'daily', 'weekly'] as const).map((p) => <option key={p} value={p}>{tk(`periods.${p}`)}</option>)}
                  </select>
                  <Icon name="chevronDown" className="pointer-events-none absolute right-3.5 top-1/2 size-5 -translate-y-1/2 text-ink-3" />
                </div>
              </Field>
            )}
            <Field id="bf-units" label={f.kind === 'package' ? t('booking.sets') : t('booking.duration')}>
              <div className="flex items-center gap-2">
                <button type="button" aria-label={t('common.decrease')} disabled={f.units <= minU} onClick={() => set('units', f.units - 1)} className="grid size-11 shrink-0 place-items-center rounded-xl border border-line bg-raised text-xl transition hover:border-line-strong disabled:opacity-40">−</button>
                <output id="bf-units" aria-live="polite" className="field flex items-center justify-center font-semibold">{tp(unitsKey, f.units)}</output>
                <button type="button" aria-label={t('common.increase')} disabled={f.units >= maxU} onClick={() => set('units', f.units + 1)} className="grid size-11 shrink-0 place-items-center rounded-xl border border-line bg-raised text-xl transition hover:border-line-strong disabled:opacity-40">+</button>
              </div>
            </Field>
          </div>

          <p className="mt-6 text-sm font-medium" id="bf-robotId">{t('booking.robot')}</p>
          {f.kind === 'package' && f.packageId === 'grand' ? (
            <p className="animate-fade mt-2 flex items-center gap-3 rounded-2xl bg-sunken px-4 py-3 text-sm text-ink-2">
              <Icon name="sparkles" className="size-5 text-accent-ink" />
              {t('booking.robotIncluded')}
            </p>
          ) : (
            <div role="radiogroup" aria-labelledby="bf-robotId" className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {(f.kind === 'package' ? (['any', ...ROBOTS.map((r) => r.id)] as const) : ROBOTS.map((r) => r.id)).map((id) => {
                const on = f.robotId === id
                return (
                  <button
                    key={id}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => set('robotId', id)}
                    className={`group flex flex-col items-center gap-1 rounded-2xl border-2 p-3 text-sm font-semibold transition-all duration-300 ${on ? 'border-accent bg-accent-soft/60 shadow-card' : 'border-line hover:-translate-y-0.5 hover:border-line-strong'}`}
                  >
                    {id === 'any' ? (
                      <span className="grid h-16 place-items-center"><Icon name="sparkles" className="size-8 text-ink-3" /></span>
                    ) : (
                      <RobotArt id={id} live={on} className="h-16 w-auto transition-transform duration-300 group-hover:scale-110" />
                    )}
                    {id === 'any' ? t('booking.robotAny') : ROBOTS.find((r) => r.id === id)!.name}
                  </button>
                )
              })}
            </div>
          )}
          {show('robotId') && <p className="mt-2 text-sm text-bad">{t(show('robotId')!)}</p>}
        </fieldset>

        {/* 3. Contact */}
        <fieldset className="card p-6 sm:p-8">
          <legend className="sr-only">{t('booking.sectionContact')}</legend>
          <SectionTitle n={3} label={t('booking.sectionContact')} />
          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <Field id="bf-name" label={t('booking.name')} error={show('name') && t(show('name')!)} className="sm:col-span-2">
              <input {...inputProps('name')} className="field" autoComplete="name" placeholder={t('booking.namePh')} value={f.name} onChange={(e) => set('name', e.target.value)} />
            </Field>
            <Field id="bf-email" label={t('booking.email')} error={show('email') && t(show('email')!)}>
              <input {...inputProps('email')} type="email" inputMode="email" autoComplete="email" className="field" placeholder={t('booking.emailPh')} value={f.email} onChange={(e) => set('email', e.target.value)} />
            </Field>
            <Field id="bf-phone" label={t('booking.phone')} error={show('phone') && t(show('phone')!)}>
              <input {...inputProps('phone')} type="tel" inputMode="tel" autoComplete="tel" className="field" placeholder={t('booking.phonePh')} value={f.phone} onChange={(e) => set('phone', e.target.value)} />
            </Field>
            <Field id="bf-notes" label={t('booking.notes')} optional={t('common.optional')} className="sm:col-span-2">
              <textarea id="bf-notes" rows={3} className="field resize-y" placeholder={t('booking.notesPh')} value={f.notes} onChange={(e) => set('notes', e.target.value)} />
            </Field>
          </div>
        </fieldset>
      </div>

      {/* Estimate */}
      <aside className="lg:sticky lg:top-24" aria-label={t('booking.estimate')}>
        <div className="relative overflow-hidden rounded-[1.75rem] bg-stage p-6 text-white shadow-lift ring-1 ring-white/10 sm:p-8">
          <div className="pointer-events-none absolute -top-20 left-1/2 h-56 w-56 -translate-x-1/2 rounded-full bg-accent/25 blur-3xl" />
          <div className="relative">
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-accent">{t('booking.estimate')}</p>
            {estimate.valid ? (
              <>
                <p className="mt-4 font-display text-4xl font-bold tracking-tight sm:text-5xl" aria-live="polite">
                  <AnimatedNumber value={estimate.total} format={(n) => money(n)} />
                </p>
                <p className="mt-1 text-sm text-white/60">{t('common.incVat')}</p>
                <dl className="mt-6 space-y-2.5 border-t border-white/10 pt-5 text-sm">
                  <Line label={t('booking.lineBase')} value={money(estimate.base)} />
                  {estimate.robotAdjustment !== 0 && <Line label={t('booking.lineRobot')} value={`${estimate.robotAdjustment > 0 ? '+' : '−'}${money(Math.abs(estimate.robotAdjustment))}`} />}
                  {estimate.weekendSurcharge > 0 && <Line label={t('booking.lineWeekend')} value={`+${money(estimate.weekendSurcharge)}`} />}
                  {estimate.crowdStaff > 0 && <Line label={t('booking.lineCrowd')} value={`+${money(estimate.crowdStaff)}`} />}
                  <Line label={t('booking.lineVat')} value={money(estimate.vat)} />
                </dl>
                <div className="mt-5 flex items-center justify-between rounded-2xl bg-white/5 px-4 py-3 text-sm ring-1 ring-white/10">
                  <span className="text-white/70">{t('booking.lineDeposit')}</span>
                  <span className="font-mono font-semibold text-accent">{money(estimate.deposit)}</span>
                </div>
              </>
            ) : (
              <p className="mt-4 text-white/70">{t('booking.estimateEmpty')}</p>
            )}
            <Button type="submit" size="lg" className="mt-7 w-full" loading={sending} iconRight={sending ? undefined : 'arrowRight'}>
              {sending ? t('booking.submitting') : t('booking.submit')}
            </Button>
            <p className="mt-4 flex items-start gap-2 text-xs text-white/50">
              <Icon name="shield" className="size-4 shrink-0" />
              {t('booking.estimateNote')}
            </p>
          </div>
        </div>
      </aside>
    </form>
  )
}

function SectionTitle({ n, label }: { n: number; label: string }) {
  return (
    <h3 className="flex items-center gap-3 text-lg font-semibold">
      <span className="grid size-8 place-items-center rounded-full bg-ink font-mono text-sm font-bold text-bg">{n}</span>
      {label}
    </h3>
  )
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <div className="animate-fade flex items-center justify-between gap-4">
      <dt className="text-white/65">{label}</dt>
      <dd className="font-mono">{value}</dd>
    </div>
  )
}
