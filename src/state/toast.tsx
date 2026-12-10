import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'
import { Icon } from '../components/ui/Icon'

type Tone = 'success' | 'info' | 'error'
interface Toast { id: number; text: string; tone: Tone }

const ToastContext = createContext<((text: string, tone?: Tone) => void) | null>(null)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const push = useCallback((text: string, tone: Tone = 'success') => {
    const id = Date.now() + Math.random()
    setToasts((t) => [...t.slice(-2), { id, text, tone }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3800)
  }, [])

  return (
    <ToastContext.Provider value={push}>
      {children}
      <div aria-live="polite" role="status" className="pointer-events-none fixed inset-x-0 bottom-4 z-[60] flex flex-col items-center gap-2 px-4 sm:bottom-6">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="animate-rise pointer-events-auto flex max-w-md items-center gap-3 rounded-2xl border border-line bg-raised px-4 py-3 text-sm font-medium text-ink shadow-lift"
          >
            <span
              className={
                'grid size-7 shrink-0 place-items-center rounded-full ' +
                (t.tone === 'success' ? 'bg-ok-soft text-ok' : t.tone === 'error' ? 'bg-bad-soft text-bad' : 'bg-info-soft text-info')
              }
            >
              <Icon name={t.tone === 'success' ? 'check' : t.tone === 'error' ? 'alert' : 'info'} className="size-4" />
            </span>
            {t.text}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used inside ToastProvider')
  return ctx
}
