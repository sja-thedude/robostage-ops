import type { Booking, RobotId } from '../models'

export interface Conflict {
  bookingId: string
  otherId: string
  robotId: RobotId
}

type Slot = Pick<Booking, 'id' | 'robotIds' | 'start' | 'end' | 'status'>

export function overlaps(aStart: string, aEnd: string, bStart: string, bEnd: string): boolean {
  const a0 = Date.parse(aStart), a1 = Date.parse(aEnd)
  const b0 = Date.parse(bStart), b1 = Date.parse(bEnd)
  if ([a0, a1, b0, b1].some(Number.isNaN)) return false
  // Touching edges (one ends exactly when the next starts) is not a conflict.
  return a0 < b1 && b0 < a1
}

/** Every pair of active bookings that holds the same robot at the same time. */
export function findConflicts(bookings: Slot[]): Conflict[] {
  const active = bookings.filter((b) => b.status !== 'cancelled' && b.status !== 'completed')
  const out: Conflict[] = []
  for (let i = 0; i < active.length; i++) {
    for (let j = i + 1; j < active.length; j++) {
      const a = active[i], b = active[j]
      if (!overlaps(a.start, a.end, b.start, b.end)) continue
      for (const r of a.robotIds) {
        if (b.robotIds.includes(r)) {
          out.push({ bookingId: a.id, otherId: b.id, robotId: r })
          out.push({ bookingId: b.id, otherId: a.id, robotId: r })
        }
      }
    }
  }
  return out
}

/** Conflicts a draft booking would create against existing ones. */
export function conflictsFor(draft: Slot, bookings: Slot[]): Conflict[] {
  return findConflicts([draft, ...bookings.filter((b) => b.id !== draft.id)]).filter(
    (c) => c.bookingId === draft.id,
  )
}

export function conflictMap(bookings: Slot[]): Map<string, Conflict[]> {
  const map = new Map<string, Conflict[]>()
  for (const c of findConflicts(bookings)) {
    const list = map.get(c.bookingId) ?? []
    list.push(c)
    map.set(c.bookingId, list)
  }
  return map
}
