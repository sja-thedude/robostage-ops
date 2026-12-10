import { useI18n } from '../i18n'
import { usePageMeta } from '../lib/usePageMeta'
import { LostArt } from '../components/art/Scenes'
import { ButtonLink } from '../components/ui/Button'

export default function NotFound() {
  const { t } = useI18n()
  usePageMeta('meta.notFoundTitle')
  return (
    <section className="container-x flex flex-col items-center py-24 text-center">
      <LostArt className="animate-pop w-72" />
      <p className="eyebrow mt-8">404</p>
      <h1 className="mt-3 text-4xl font-bold">{t('notFound.title')}</h1>
      <p className="mt-3 text-lg text-ink-2">{t('notFound.text')}</p>
      <ButtonLink to="/" size="lg" icon="home" className="mt-8">{t('notFound.home')}</ButtonLink>
    </section>
  )
}
