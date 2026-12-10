import type { ReactNode } from 'react'
import { EmptyArt } from '../art/EmptyArt'

export function EmptyState({ title, text, action, art = 'search' }: { title: string; text: string; action?: ReactNode; art?: 'search' | 'box' | 'invoice' | 'offline' }) {
  return (
    <div className="animate-fade flex flex-col items-center px-6 py-14 text-center">
      <EmptyArt kind={art} className="mb-6 h-32 w-44" />
      <h3 className="text-lg font-semibold">{title}</h3>
      <p className="mt-2 max-w-sm text-ink-2">{text}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}
