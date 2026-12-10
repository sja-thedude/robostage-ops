export const DAY = 86_400_000

export function startOfToday(now = Date.now()): Date {
  const d = new Date(now)
  d.setHours(0, 0, 0, 0)
  return d
}

/** Local date+time from a day offset and hour, as ISO string. */
export function at(dayOffset: number, hour: number, minute = 0, base = startOfToday()): string {
  const d = new Date(base.getTime() + dayOffset * DAY)
  d.setHours(hour, minute, 0, 0)
  return d.toISOString()
}

export function toLocalInput(iso: string): string {
  const d = new Date(iso)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export function fromLocalInput(v: string): string {
  const d = new Date(v)
  return Number.isNaN(d.getTime()) ? '' : d.toISOString()
}

export function localDateString(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function daysBetween(fromIso: string | number, toIso: string | number): number {
  const a = startOfToday(new Date(fromIso).getTime()).getTime()
  const b = startOfToday(new Date(toIso).getTime()).getTime()
  return Math.round((b - a) / DAY)
}

export function makeRef(prefix = 'RS'): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let s = ''
  for (let i = 0; i < 6; i++) s += chars[Math.floor(Math.random() * chars.length)]
  return `${prefix}-${s.slice(0, 3)}-${s.slice(3)}`
}
