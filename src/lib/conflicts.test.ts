import { describe, expect, it } from 'vitest'
import { conflictMap, conflictsFor, findConflicts, overlaps } from './conflicts'
import type { Booking } from '../models'

type Slot = Pick<Booking, 'id' | 'robotIds' | 'start' | 'end' | 'status'>
const slot = (id: string, robotIds: Slot['robotIds'], start: string, end: string, status: Slot['status'] = 'confirmed'): Slot => ({ id, robotIds, start, end, status })

describe('overlaps', () => {
  it('detects overlapping intervals', () => {
    expect(overlaps('2026-12-20T10:00Z', '2026-12-20T12:00Z', '2026-12-20T11:00Z', '2026-12-20T13:00Z')).toBe(true)
  })
  it('treats back-to-back bookings as no conflict', () => {
    expect(overlaps('2026-12-20T10:00Z', '2026-12-20T12:00Z', '2026-12-20T12:00Z', '2026-12-20T13:00Z')).toBe(false)
  })
  it('ignores invalid dates', () => {
    expect(overlaps('nope', '2026-12-20T12:00Z', '2026-12-20T11:00Z', '2026-12-20T13:00Z')).toBe(false)
  })
})

describe('findConflicts', () => {
  it('flags the same robot booked twice at the same time, both ways', () => {
    const c = findConflicts([
      slot('a', ['nova-1'], '2026-12-20T10:00Z', '2026-12-20T12:00Z'),
      slot('b', ['nova-1', 'echo-3'], '2026-12-20T11:00Z', '2026-12-20T13:00Z'),
    ])
    expect(c).toEqual([
      { bookingId: 'a', otherId: 'b', robotId: 'nova-1' },
      { bookingId: 'b', otherId: 'a', robotId: 'nova-1' },
    ])
  })

  it('does not flag different robots at the same time', () => {
    expect(findConflicts([
      slot('a', ['nova-1'], '2026-12-20T10:00Z', '2026-12-20T12:00Z'),
      slot('b', ['orbit-2'], '2026-12-20T10:00Z', '2026-12-20T12:00Z'),
    ])).toHaveLength(0)
  })

  it('ignores cancelled and completed bookings', () => {
    expect(findConflicts([
      slot('a', ['nova-1'], '2026-12-20T10:00Z', '2026-12-20T12:00Z'),
      slot('b', ['nova-1'], '2026-12-20T10:00Z', '2026-12-20T12:00Z', 'cancelled'),
      slot('c', ['nova-1'], '2026-12-20T10:00Z', '2026-12-20T12:00Z', 'completed'),
    ])).toHaveLength(0)
  })

  it('reports one entry per shared robot', () => {
    const map = conflictMap([
      slot('a', ['nova-1', 'orbit-2'], '2026-12-20T10:00Z', '2026-12-20T12:00Z'),
      slot('b', ['nova-1', 'orbit-2'], '2026-12-20T11:00Z', '2026-12-20T12:30Z'),
    ])
    expect(map.get('a')).toHaveLength(2)
  })
})

describe('conflictsFor', () => {
  it('checks a draft without flagging itself when editing', () => {
    const existing = [slot('a', ['echo-3'], '2026-12-20T09:00Z', '2026-12-22T19:00Z'), slot('d', ['echo-3'], '2026-12-25T09:00Z', '2026-12-25T10:00Z')]
    const draft = slot('d', ['echo-3'], '2026-12-21T16:00Z', '2026-12-21T18:00Z', 'request')
    expect(conflictsFor(draft, existing)).toEqual([{ bookingId: 'd', otherId: 'a', robotId: 'echo-3' }])
  })
})
