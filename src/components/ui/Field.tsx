import type { ReactNode } from 'react'
import { Icon } from './Icon'

export function Field({ id, label, error, hint, optional, children, className = '' }: { id: string; label: string; error?: string; hint?: string; optional?: string; children: ReactNode; className?: string }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 flex items-baseline justify-between gap-2 text-sm font-medium text-ink">
        <span>{label}</span>
        {optional && <span className="text-xs font-normal text-ink-3">{optional}</span>}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="animate-fade mt-1.5 flex items-center gap-1.5 text-sm text-bad">
          <Icon name="alert" className="size-4 shrink-0" />
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-sm text-ink-3">{hint}</p>
      ) : null}
    </div>
  )
}
