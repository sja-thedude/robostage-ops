import { useEffect } from 'react'
import { useI18n, type MsgKey } from '../i18n'

/** Localised document title and meta description per page. */
export function usePageMeta(titleKey: MsgKey, descKey: MsgKey = 'meta.description', raw = false) {
  const { t } = useI18n()
  useEffect(() => {
    const title = t(titleKey)
    document.title = raw ? title : `${title} · RoboStage Ops`
    document.querySelector('meta[name="description"]')?.setAttribute('content', t(descKey))
  }, [t, titleKey, descKey, raw])
}
