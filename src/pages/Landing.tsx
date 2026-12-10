import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { useI18n, type MsgKey } from '../i18n'
import { usePageMeta } from '../lib/usePageMeta'
import { HeroStage } from '../components/art/HeroStage'
import { SceneArt, StepArt, VanArt } from '../components/art/Scenes'
import { RobotArt } from '../components/art/Robots'
import { Reveal } from '../components/ui/Reveal'
import { ButtonLink, Button } from '../components/ui/Button'
import { Icon } from '../components/ui/Icon'
import { PACKAGES, RENTAL_RATES_AED } from '../lib/pricing'
import { ROBOTS } from '../data/seed'
import { BookingForm, type BookingPreset } from './BookingForm'
import { DemoVideoModal, DEMO_POSTER } from '../components/DemoVideo'
import type { PackageId, RentalPeriod } from '../models'

function SectionHead({ eyebrow, title, subtitle, center = false }: { eyebrow: string; title: string; subtitle?: string; center?: boolean }) {
  return (
    <Reveal className={center ? 'mx-auto max-w-2xl text-center' : 'max-w-2xl'}>
      <p className="eyebrow">{eyebrow}</p>
      <h2 className="mt-3 text-3xl font-semibold sm:text-4xl lg:text-[2.75rem]">{title}</h2>
      {subtitle && <p className="mt-4 text-lg text-ink-2">{subtitle}</p>}
    </Reveal>
  )
}

export default function Landing() {
  const { t, money, tp, num } = useI18n()
  usePageMeta('meta.title', 'meta.description', true)
  const [preset, setPreset] = useState<BookingPreset | null>(null)
  const [demoOpen, setDemoOpen] = useState(false)
  const { hash } = useLocation()

  // Deep link: /#video (or /?lang=ru#video) opens the demo player.
  useEffect(() => {
    if (hash === '#video' || hash === '#demo') {
      const t = setTimeout(() => setDemoOpen(true), 500)
      return () => clearTimeout(t)
    }
  }, [hash])

  const closeDemo = () => {
    setDemoOpen(false)
    if (window.location.hash === '#video' || window.location.hash === '#demo') {
      window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search)
    }
  }

  const choose = (p: BookingPreset) => {
    setPreset({ ...p, nonce: Date.now() })
    document.getElementById('book')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const marquee = (['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const).map((k) => t(`marquee.${k}` as MsgKey))

  return (
    <>
      {/* HERO */}
      <section className="relative overflow-hidden">
        <div className="grain pointer-events-none absolute inset-0 opacity-60 [mask-image:radial-gradient(ellipse_at_top,black,transparent_70%)]" />
        <div className="pointer-events-none absolute -top-40 right-[-10%] size-[42rem] rounded-full bg-accent/20 blur-3xl dark:bg-accent/10" />
        <div className="container-x relative grid items-center gap-12 pb-16 pt-10 sm:pt-16 lg:grid-cols-[1.05fr_1fr] lg:gap-16 lg:pb-24 lg:pt-20">
          <div>
            <p className="eyebrow animate-rise">{t('hero.eyebrow')}</p>
            <h1 className="animate-rise mt-5 text-[2.6rem] font-bold leading-[1.02] sm:text-6xl lg:text-[4.4rem]" style={{ animationDelay: '80ms' }}>
              {t('hero.title')}
            </h1>
            <p className="animate-rise mt-6 max-w-xl text-lg text-ink-2 sm:text-xl" style={{ animationDelay: '160ms' }}>
              {t('hero.subtitle')}
            </p>
            <div className="animate-rise mt-9 flex flex-wrap gap-3" style={{ animationDelay: '240ms' }}>
              <ButtonLink to="/#book" size="lg" iconRight="arrowRight">{t('hero.ctaBook')}</ButtonLink>
              <Button size="lg" variant="secondary" icon="play" onClick={() => setDemoOpen(true)}>{t('demo.watch')}</Button>
            </div>
            <dl className="animate-rise mt-12 grid max-w-lg grid-cols-3 gap-6 border-t border-line pt-8" style={{ animationDelay: '320ms' }}>
              {([1, 2, 3] as const).map((n) => (
                <div key={n}>
                  <dt className="sr-only">{t(`hero.stat${n}Label` as MsgKey)}</dt>
                  <dd className="font-display text-2xl font-semibold sm:text-3xl">{t(`hero.stat${n}Value` as MsgKey)}</dd>
                  <dd className="mt-1 text-sm text-ink-3">{t(`hero.stat${n}Label` as MsgKey)}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="animate-pop" style={{ animationDelay: '200ms' }}>
            <HeroStage label={t('hero.imgAlt')} liveBadge={t('hero.liveBadge')} />
          </div>
        </div>
      </section>

      {/* MARQUEE */}
      <div className="relative overflow-hidden border-y border-line bg-raised py-5" aria-hidden="true">
        <div className="animate-marquee flex w-max gap-10 whitespace-nowrap">
          {[...marquee, ...marquee].map((m, i) => (
            <span key={i} className="flex items-center gap-10 font-display text-lg font-medium text-ink-2">
              {m}
              <Icon name="sparkles" className="size-4 text-accent" />
            </span>
          ))}
        </div>
      </div>

      {/* DEMO */}
      <section id="video" className="container-x scroll-mt-24 pt-24">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[1.25fr_1fr] lg:gap-16">
          <Reveal>
            <button
              type="button"
              onClick={() => setDemoOpen(true)}
              className="group relative block w-full overflow-hidden rounded-[1.75rem] bg-stage shadow-lift ring-1 ring-white/10"
              aria-label={`${t('demo.watch')} (${t('demo.length')})`}
            >
              <img src={DEMO_POSTER} alt={t('demo.posterAlt')} loading="lazy" width={1280} height={720} className="aspect-video w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]" />
              <span className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
              <span className="absolute inset-0 grid place-items-center">
                <span className="relative grid size-20 place-items-center rounded-full bg-accent text-on-accent shadow-[0_10px_40px_-6px_var(--accent)] transition-transform duration-300 group-hover:scale-110 sm:size-24">
                  <span className="absolute inset-0 animate-pulse-ring rounded-full bg-accent" />
                  <Icon name="play" className="relative size-8 translate-x-0.5 sm:size-10" />
                </span>
              </span>
              <span className="absolute bottom-4 left-4 flex gap-2 font-mono text-xs font-bold">
                <span className="rounded-full bg-accent px-3 py-1.5 text-on-accent">RU</span>
                <span className="rounded-full bg-white/15 px-3 py-1.5 text-white backdrop-blur">EN</span>
              </span>
              <span className="absolute bottom-4 right-4 rounded-full bg-black/60 px-3 py-1.5 font-mono text-xs font-bold text-white backdrop-blur">{t('demo.length')}</span>
            </button>
          </Reveal>
          <Reveal delay={120}>
            <p className="eyebrow">{t('demo.eyebrow')}</p>
            <h2 className="mt-3 text-3xl font-semibold sm:text-4xl">{t('demo.title')}</h2>
            <p className="mt-4 text-lg text-ink-2">{t('demo.text')}</p>
            <ol className="mt-6 space-y-3">
              {(['p1', 'p2'] as const).map((k, i) => (
                <li key={k} className="flex gap-4 rounded-2xl border border-line bg-raised p-4">
                  <span className={`grid size-9 shrink-0 place-items-center rounded-full font-mono text-sm font-bold ${i === 0 ? 'bg-accent text-on-accent' : 'bg-sunken text-ink'}`}>{i + 1}</span>
                  <span>
                    <span className="block font-semibold">{t(`demo.${k}Title` as MsgKey)}</span>
                    <span className="block text-sm text-ink-2">{t(`demo.${k}Text` as MsgKey)}</span>
                  </span>
                </li>
              ))}
            </ol>
            <p className="mt-6 text-sm font-semibold">{t('demo.covers')}</p>
            <ul className="mt-2 grid gap-2 text-sm text-ink-2 sm:grid-cols-2">
              {(['c1', 'c2', 'c3', 'c4'] as const).map((k) => (
                <li key={k} className="flex gap-2"><Icon name="check" className="mt-0.5 size-4 shrink-0 text-accent-ink" />{t(`demo.${k}` as MsgKey)}</li>
              ))}
            </ul>
            <div className="mt-7 flex flex-wrap items-center gap-4">
              <Button icon="play" onClick={() => setDemoOpen(true)}>{t('demo.watch')}</Button>
              <span className="text-xs text-ink-3">{t('demo.note')}</span>
            </div>
          </Reveal>
        </div>
      </section>

      {/* USE CASES */}
      <section id="services" className="container-x scroll-mt-24 py-24">
        <SectionHead eyebrow={t('useCases.eyebrow')} title={t('useCases.title')} subtitle={t('useCases.subtitle')} />
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {(['mall', 'exhibition', 'corporate', 'party'] as const).map((k, i) => (
            <Reveal key={k} delay={i * 90} className="card group overflow-hidden transition-[transform,box-shadow] duration-500 hover:-translate-y-1.5 hover:shadow-lift">
              <div className="overflow-hidden">
                <SceneArt kind={k} label={t(`useCases.${k}.alt` as MsgKey)} className="aspect-[16/10] w-full transition-transform duration-700 group-hover:scale-[1.04]" />
              </div>
              <div className="p-5">
                <h3 className="text-lg font-semibold">{t(`useCases.${k}.title` as MsgKey)}</h3>
                <p className="mt-2 text-ink-2">{t(`useCases.${k}.text` as MsgKey)}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* PACKAGES */}
      <section id="packages" className="scroll-mt-20 bg-raised py-24">
        <div className="container-x">
          <SectionHead center eyebrow={t('packages.eyebrow')} title={t('packages.title')} subtitle={t('packages.subtitle')} />
          <div className="mt-14 grid items-stretch gap-6 lg:grid-cols-3">
            {(Object.keys(PACKAGES) as PackageId[]).map((id, i) => {
              const pkg = PACKAGES[id]
              const featured = id === 'showcase'
              return (
                <Reveal key={id} delay={i * 110} className={`relative flex flex-col rounded-3xl p-8 transition-[transform,box-shadow] duration-500 hover:-translate-y-1.5 ${featured ? 'bg-stage text-white shadow-lift ring-1 ring-white/10 lg:-my-4 lg:py-12' : 'border border-line bg-bg hover:shadow-lift'}`}>
                  {featured && (
                    <>
                      <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-3xl">
                        <div className="absolute -top-24 left-1/2 h-72 w-48 -translate-x-1/2 rotate-0 bg-gradient-to-b from-accent/40 to-transparent blur-2xl" />
                      </div>
                      <span className="absolute -top-3.5 left-8 rounded-full bg-accent px-3 py-1 text-xs font-bold text-on-accent shadow-lg">{t('packages.popular')}</span>
                    </>
                  )}
                  <div className="relative">
                    <div className="flex items-center justify-between">
                      <h3 className="text-2xl font-semibold">{t(`packages.${id}.name` as MsgKey)}</h3>
                      <div className="flex -space-x-2">
                        {Array.from({ length: pkg.robots }, (_, r) => (
                          <span key={r} className={`grid size-9 place-items-center rounded-full ring-2 ${featured ? 'bg-white/10 ring-stage' : 'bg-accent-soft ring-bg'}`}>
                            <Icon name="robot" className={`size-4.5 ${featured ? 'text-accent' : 'text-accent-ink'}`} />
                          </span>
                        ))}
                      </div>
                    </div>
                    <p className={`mt-2 ${featured ? 'text-white/70' : 'text-ink-2'}`}>{t(`packages.${id}.tagline` as MsgKey)}</p>
                    <p className="mt-7 flex items-baseline gap-2">
                      <span className="font-display text-4xl font-bold tracking-tight">{money(pkg.priceAed)}</span>
                      <span className={featured ? 'text-white/60' : 'text-ink-3'}>{t('packages.perShow')}</span>
                    </p>
                    <p className={`mt-1 text-sm ${featured ? 'text-white/50' : 'text-ink-3'}`}>{t('common.exVat')} · {tp('units.minutes', pkg.minutes)}</p>
                    <ul className="mt-8 space-y-3.5">
                      {(['f1', 'f2', 'f3', 'f4'] as const).map((f) => (
                        <li key={f} className="flex gap-3">
                          <span className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-full ${featured ? 'bg-accent text-on-accent' : 'bg-accent-soft text-accent-ink'}`}>
                            <Icon name="check" className="size-3.5" strokeWidth={3} />
                          </span>
                          <span className={featured ? 'text-white/85' : 'text-ink-2'}>{t(`packages.${id}.${f}` as MsgKey)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="relative mt-auto pt-10">
                    <Button className="w-full" variant={featured ? 'primary' : 'secondary'} iconRight="arrowRight" onClick={() => choose({ kind: 'package', packageId: id })}>
                      {t('packages.choose')}
                    </Button>
                  </div>
                </Reveal>
              )
            })}
          </div>
        </div>
      </section>

      {/* RENTALS */}
      <section id="rentals" className="container-x scroll-mt-20 py-24">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-2 lg:gap-20">
          <div>
            <SectionHead eyebrow={t('rentals.eyebrow')} title={t('rentals.title')} subtitle={t('rentals.subtitle')} />
            <Reveal delay={120}>
              <VanArt label={t('rentals.imgAlt')} className="mt-10 w-full max-w-lg" />
            </Reveal>
          </div>
          <div className="grid grid-cols-1 gap-4">
            {(Object.keys(RENTAL_RATES_AED) as RentalPeriod[]).map((p, i) => (
              <Reveal key={p} delay={i * 100}>
                <button
                  type="button"
                  onClick={() => choose({ kind: 'rental', rentalPeriod: p })}
                  className="card group flex w-full items-center gap-5 p-6 text-left transition-[transform,box-shadow,border-color] duration-300 hover:-translate-y-1 hover:border-accent hover:shadow-lift"
                >
                  <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-accent-soft text-accent-ink transition-transform duration-500 group-hover:rotate-[-8deg] group-hover:scale-110">
                    <Icon name={p === 'hourly' ? 'clock' : p === 'daily' ? 'calendar' : 'truck'} className="size-6" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-lg font-semibold">{t(`rentals.${p}.name` as MsgKey)}</span>
                    <span className="mt-0.5 block text-sm text-ink-2">{t(`rentals.${p}.note` as MsgKey)}</span>
                  </span>
                  <span className="text-right">
                    <span className="block font-display text-xl font-bold sm:text-2xl">{money(RENTAL_RATES_AED[p])}</span>
                    <span className="block text-sm text-ink-3">{t(p === 'hourly' ? 'rentals.perHour' : p === 'daily' ? 'rentals.perDay' : 'rentals.perWeek')}</span>
                  </span>
                </button>
              </Reveal>
            ))}
            <Reveal delay={320}><p className="px-1 text-sm text-ink-3">{t('rentals.footnote')}</p></Reveal>
          </div>
        </div>
      </section>

      {/* STEPS */}
      <section className="relative overflow-hidden bg-stage py-24 text-white">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_-20%,rgb(255_178_36/0.22),transparent_60%)]" />
        <div className="container-x relative">
          <Reveal className="mx-auto max-w-2xl text-center">
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-accent">{t('steps.eyebrow')}</p>
            <h2 className="mt-3 text-3xl font-semibold sm:text-4xl lg:text-[2.75rem]">{t('steps.title')}</h2>
          </Reveal>
          <ol className="relative mt-16 grid gap-10 md:grid-cols-3 md:gap-8">
            <svg className="pointer-events-none absolute left-[16%] right-[16%] top-16 hidden h-4 w-[68%] md:block" aria-hidden="true" preserveAspectRatio="none" viewBox="0 0 100 4">
              <line x1="0" y1="2" x2="100" y2="2" stroke="#ffb224" strokeOpacity="0.5" strokeWidth="0.4" className="route-dash" vectorEffect="non-scaling-stroke" />
            </svg>
            {([1, 2, 3] as const).map((n, i) => (
              <Reveal as="li" key={n} delay={i * 140} className="relative text-center">
                <div className="relative mx-auto w-40 [--accent-soft:rgb(255_178_36/0.14)] [--bg-raised:#1f1c2e] [--line-strong:#3b3750] [--ink:#f4f1ec] [--bg-sunken:#2a2640]">
                  <StepArt step={n} className="w-full" />
                  <span className="absolute -right-1 top-1 grid size-9 place-items-center rounded-full bg-accent font-display text-sm font-bold text-on-accent shadow-lg">{n}</span>
                </div>
                <h3 className="mt-6 text-xl font-semibold">{t(`steps.s${n}.title` as MsgKey)}</h3>
                <p className="mx-auto mt-2 max-w-xs text-white/70">{t(`steps.s${n}.text` as MsgKey)}</p>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      {/* ROBOTS */}
      <section id="robots" className="container-x scroll-mt-20 py-24">
        <SectionHead eyebrow={t('robots.eyebrow')} title={t('robots.title')} subtitle={t('robots.subtitle')} />
        <div className="mt-12 grid gap-6 lg:grid-cols-3">
          {ROBOTS.map((r, i) => {
            const key = r.id === 'nova-1' ? 'nova' : r.id === 'orbit-2' ? 'orbit' : 'echo'
            return (
              <Reveal key={r.id} delay={i * 110} className="card group overflow-hidden transition-[transform,box-shadow] duration-500 hover:-translate-y-1.5 hover:shadow-lift">
                <div className="relative grid h-72 place-items-end overflow-hidden bg-stage pt-6">
                  <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,rgb(255_178_36/0.35),transparent_65%)] opacity-70 transition-opacity duration-500 group-hover:opacity-100" />
                  <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/40 to-transparent" />
                  <span className="absolute left-5 top-5 font-mono text-xs font-semibold uppercase tracking-widest text-white/60">{r.model}</span>
                  <RobotArt id={r.id} title={t(`robots.${key}.alt` as MsgKey)} className="relative h-60 w-auto transition-transform duration-700 group-hover:scale-105" />
                </div>
                <div className="p-6">
                  <div className="flex items-baseline justify-between gap-3">
                    <h3 className="text-2xl font-semibold">{r.name}</h3>
                    <span className="text-sm font-semibold text-accent-ink">{t(`robots.${key}.role` as MsgKey)}</span>
                  </div>
                  <p className="mt-3 text-ink-2">{t(`robots.${key}.text` as MsgKey)}</p>
                  <dl className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line text-sm">
                    {[
                      [t('robots.height'), t('robots.cm', { n: r.spec.heightCm })],
                      [t('robots.weight'), t('robots.kg', { n: r.spec.weightKg })],
                      [t('robots.battery'), t('robots.hours', { n: num(r.spec.batteryHours) })],
                      [t('robots.speed'), t('robots.kmh', { n: num(r.spec.speedKmh) })],
                    ].map(([k, v]) => (
                      <div key={k} className="bg-raised px-4 py-3">
                        <dt className="text-ink-3">{k}</dt>
                        <dd className="mt-0.5 font-mono font-semibold">{v}</dd>
                      </div>
                    ))}
                  </dl>
                  <p className="mt-5 text-sm"><span className="font-semibold">{t('robots.bestFor')}:</span> <span className="text-ink-2">{t(`robots.${key}.best` as MsgKey)}</span></p>
                </div>
              </Reveal>
            )
          })}
        </div>
      </section>

      {/* BOOKING */}
      <section id="book" className="scroll-mt-16 border-y border-line bg-raised py-24">
        <div className="container-x">
          <SectionHead eyebrow={t('booking.eyebrow')} title={t('booking.title')} subtitle={t('booking.subtitle')} />
          <div className="mt-12">
            <BookingForm preset={preset} />
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="container-x scroll-mt-20 py-24">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.6fr]">
          <SectionHead eyebrow={t('faq.eyebrow')} title={t('faq.title')} />
          <div className="divide-y divide-line border-y border-line">
            {([1, 2, 3, 4, 5, 6] as const).map((n, i) => (
              <Reveal key={n} delay={i * 60}>
                <details className="group py-2 [&_summary::-webkit-details-marker]:hidden">
                  <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-6 rounded-lg py-3 text-lg font-semibold transition-colors hover:text-accent-ink">
                    {t(`faq.q${n}` as MsgKey)}
                    <span className="grid size-9 shrink-0 place-items-center rounded-full border border-line transition-transform duration-300 group-open:rotate-45 group-open:border-accent group-open:bg-accent group-open:text-on-accent">
                      <Icon name="plus" className="size-4" />
                    </span>
                  </summary>
                  <p className="animate-fade pb-5 pr-12 text-ink-2">{t(`faq.a${n}` as MsgKey)}</p>
                </details>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <DemoVideoModal open={demoOpen} onClose={closeDemo} />

      {/* CTA */}
      <section className="container-x">
        <Reveal className="relative overflow-hidden rounded-[2rem] bg-accent px-8 py-14 text-on-accent sm:px-14">
          <div className="pointer-events-none absolute -right-16 -top-16 size-72 rounded-full bg-white/25 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-24 right-24 size-64 rounded-full border-[28px] border-black/5" />
          <div className="relative flex flex-col items-start gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="text-3xl font-bold sm:text-4xl">{t('cta.title')}</h2>
              <p className="mt-3 text-lg opacity-80">{t('cta.text')}</p>
            </div>
            <ButtonLink to="/#book" size="lg" iconRight="arrowRight" className="!bg-stage !text-white !shadow-none hover:!bg-black">
              {t('cta.button')}
            </ButtonLink>
          </div>
        </Reveal>
      </section>
    </>
  )
}
