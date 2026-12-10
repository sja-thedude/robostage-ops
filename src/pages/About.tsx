import { useI18n, type MsgKey } from '../i18n'
import { usePageMeta } from '../lib/usePageMeta'
import { DeskArt } from '../components/art/Scenes'
import { Reveal } from '../components/ui/Reveal'
import { Icon } from '../components/ui/Icon'

const LINKS = [
  { href: 'https://www.linkedin.com/in/sja-thedude', label: 'about.linkedin', text: 'linkedin.com/in/sja-thedude', icon: 'linkedin' },
  { href: 'https://sja.sjapathway.com', label: 'about.site', text: 'sja.sjapathway.com', icon: 'globe' },
  { href: 'https://github.com/sja-thedude', label: 'about.github', text: 'github.com/sja-thedude', icon: 'github' },
] as const

const STACK = ['React 19', 'TypeScript', 'Vite', 'Tailwind CSS 4', 'React Router', 'Vitest', 'Intl API', 'Cloudflare Pages']

export default function About() {
  const { t } = useI18n()
  usePageMeta('meta.aboutTitle')
  return (
    <section className="container-x py-16 sm:py-24">
      <div className="grid items-center gap-12 lg:grid-cols-[1.2fr_1fr]">
        <div>
          <p className="eyebrow animate-rise">{t('about.eyebrow')}</p>
          <h1 className="animate-rise mt-4 text-4xl font-bold sm:text-5xl" style={{ animationDelay: '80ms' }}>{t('about.title')}</h1>
          <p className="animate-rise mt-6 max-w-2xl text-lg text-ink-2" style={{ animationDelay: '160ms' }}>{t('about.intro')}</p>
        </div>
        <DeskArt label={t('about.imgAlt')} className="animate-pop w-full" />
      </div>

      <div className="mt-16 grid gap-6 lg:grid-cols-3">
        <Reveal className="card p-8 lg:col-span-1">
          <p className="eyebrow">{t('about.builtBy')}</p>
          <div className="mt-5 flex items-center gap-4">
            <span className="grid size-16 shrink-0 place-items-center rounded-2xl bg-stage font-display text-xl font-bold text-accent">SJA</span>
            <div>
              <h2 className="text-xl font-semibold">{t('about.name')}</h2>
              <p className="text-ink-2">{t('about.role')}</p>
            </div>
          </div>
          <h3 className="eyebrow mt-8">{t('about.links')}</h3>
          <ul className="mt-3 space-y-2">
            {LINKS.map((l) => (
              <li key={l.href}>
                <a href={l.href} target="_blank" rel="noopener noreferrer" className="group flex min-h-12 items-center gap-3 rounded-xl border border-line px-4 transition hover:-translate-y-0.5 hover:border-accent hover:shadow-card">
                  <Icon name={l.icon} className="size-5 text-ink-3 transition-colors group-hover:text-accent-ink" />
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs text-ink-3">{t(l.label as MsgKey)}</span>
                    <span className="block truncate text-sm font-semibold">{l.text}</span>
                  </span>
                  <Icon name="external" className="size-4 text-ink-3" />
                </a>
              </li>
            ))}
          </ul>
        </Reveal>
        <Reveal delay={100} className="card p-8">
          <p className="eyebrow">{t('about.what')}</p>
          <ul className="mt-5 space-y-4">
            {(['w1', 'w2', 'w3', 'w4', 'w5'] as const).map((k) => (
              <li key={k} className="flex gap-3">
                <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-accent-soft text-accent-ink"><Icon name="check" className="size-3.5" strokeWidth={3} /></span>
                <span className="text-ink-2">{t(`about.${k}` as MsgKey)}</span>
              </li>
            ))}
          </ul>
        </Reveal>
        <Reveal delay={200} className="card p-8">
          <p className="eyebrow">{t('about.stack')}</p>
          <ul className="mt-5 flex flex-wrap gap-2">
            {STACK.map((s) => (
              <li key={s} className="rounded-full border border-line bg-sunken px-3 py-1.5 font-mono text-xs font-semibold">{s}</li>
            ))}
          </ul>
          <p className="mt-8 flex items-start gap-2 rounded-2xl bg-sunken p-4 text-sm text-ink-2">
            <Icon name="info" className="size-5 shrink-0 text-ink-3" />
            {t('common.sampleData')}
          </p>
        </Reveal>
      </div>
    </section>
  )
}
