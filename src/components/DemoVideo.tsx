import { useI18n } from '../i18n'
import { Modal } from './ui/Modal'

export const DEMO_SRC = '/demo/robostage-demo.mp4'
export const DEMO_POSTER = '/demo/poster.jpg'

export function DemoVideoModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useI18n()
  return (
    <Modal open={open} onClose={onClose} size="lg" title={t('demo.videoTitle')}>
      <div className="-mx-6 -my-5 bg-black">
        <video className="block aspect-video w-full" controls autoPlay playsInline preload="metadata" poster={DEMO_POSTER}>
          <source src={DEMO_SRC} type="video/mp4" />
          <p className="p-6 text-white">
            {t('demo.unsupported')} <a className="underline" href={DEMO_SRC} download>{t('demo.download')}</a>
          </p>
        </video>
      </div>
    </Modal>
  )
}
