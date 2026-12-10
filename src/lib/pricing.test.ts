import { describe, expect, it } from 'vitest'
import { calculateEstimate, clampUnits, isWeekend, convertFromAed, AED_PER_USD } from './pricing'

describe('calculateEstimate', () => {
  it('prices a single Spotlight show on a weekday with VAT and deposit', () => {
    // 2026-12-09 is a Wednesday.
    const e = calculateEstimate({ kind: 'package', packageId: 'spotlight', units: 1, guests: 100, date: '2026-12-09' })
    expect(e.valid).toBe(true)
    expect(e.base).toBe(3500)
    expect(e.weekendSurcharge).toBe(0)
    expect(e.subtotal).toBe(3500)
    expect(e.vat).toBe(175)
    expect(e.total).toBe(3675)
    expect(e.deposit).toBe(919)
  })

  it('charges 60% for each extra performance of a package', () => {
    const e = calculateEstimate({ kind: 'package', packageId: 'showcase', units: 2, guests: 50, date: '2026-12-09' })
    expect(e.base).toBe(Math.round(7900 * 1.6))
  })

  it('adds a 15% weekend surcharge on Saturday and Sunday', () => {
    // 2026-12-12 is a Saturday.
    const e = calculateEstimate({ kind: 'package', packageId: 'spotlight', units: 1, guests: 50, date: '2026-12-12' })
    expect(e.weekendSurcharge).toBe(525)
    expect(e.subtotal).toBe(4025)
  })

  it('applies the robot rate factor to rentals', () => {
    const orbit = calculateEstimate({ kind: 'rental', rentalPeriod: 'daily', units: 2, robotId: 'orbit-2', guests: 10, date: '2026-12-09' })
    expect(orbit.base).toBe(4800)
    expect(orbit.robotAdjustment).toBe(960)
    const echo = calculateEstimate({ kind: 'rental', rentalPeriod: 'daily', units: 2, robotId: 'echo-3', guests: 10, date: '2026-12-09' })
    expect(echo.robotAdjustment).toBe(-720)
  })

  it('adds crowd safety staff above 300 guests only', () => {
    const at300 = calculateEstimate({ kind: 'package', packageId: 'spotlight', units: 1, guests: 300, date: '2026-12-09' })
    const at301 = calculateEstimate({ kind: 'package', packageId: 'spotlight', units: 1, guests: 301, date: '2026-12-09' })
    expect(at300.crowdStaff).toBe(0)
    expect(at301.crowdStaff).toBe(650)
  })

  it('enforces the 2 hour minimum on hourly rentals', () => {
    const e = calculateEstimate({ kind: 'rental', rentalPeriod: 'hourly', units: 1, robotId: 'nova-1', guests: 10, date: '2026-12-09' })
    expect(e.base).toBe(900)
  })

  it('returns an invalid estimate when a rental has no robot', () => {
    const e = calculateEstimate({ kind: 'rental', rentalPeriod: 'hourly', units: 3, robotId: 'any', guests: 10 })
    expect(e.valid).toBe(false)
    expect(e.total).toBe(0)
  })
})

describe('helpers', () => {
  it('detects UAE weekend days', () => {
    expect(isWeekend('2026-12-12')).toBe(true)
    expect(isWeekend('2026-12-13')).toBe(true)
    expect(isWeekend('2026-12-11')).toBe(false)
    expect(isWeekend('not-a-date')).toBe(false)
  })

  it('clamps units to the allowed range', () => {
    expect(clampUnits('package', undefined, 0)).toBe(1)
    expect(clampUnits('package', undefined, 9)).toBe(4)
    expect(clampUnits('rental', 'weekly', 20)).toBe(8)
  })

  it('converts AED to USD at the pegged rate', () => {
    expect(convertFromAed(AED_PER_USD * 100, 'USD')).toBeCloseTo(100)
    expect(convertFromAed(500, 'AED')).toBe(500)
  })
})
