import type { BookingKind, PackageId, RentalPeriod, RobotId } from '../models'

export const VAT_RATE = 0.05
export const WEEKEND_SURCHARGE = 0.15
export const DEPOSIT_RATE = 0.25
export const LARGE_CROWD_GUESTS = 300
export const CROWD_STAFF_FEE_AED = 650
export const AED_PER_USD = 3.6725

export interface PackageDef {
  id: PackageId
  priceAed: number
  minutes: number
  robots: number
}

export const PACKAGES: Record<PackageId, PackageDef> = {
  spotlight: { id: 'spotlight', priceAed: 3500, minutes: 30, robots: 1 },
  showcase: { id: 'showcase', priceAed: 7900, minutes: 60, robots: 2 },
  grand: { id: 'grand', priceAed: 14500, minutes: 90, robots: 3 },
}

export const RENTAL_RATES_AED: Record<RentalPeriod, number> = {
  hourly: 450,
  daily: 2400,
  weekly: 11000,
}

export const RENTAL_MIN_UNITS: Record<RentalPeriod, number> = { hourly: 2, daily: 1, weekly: 1 }
export const RENTAL_MAX_UNITS: Record<RentalPeriod, number> = { hourly: 12, daily: 6, weekly: 8 }
export const PACKAGE_MAX_SETS = 4

export const ROBOT_RATE_FACTOR: Record<RobotId, number> = {
  'nova-1': 1,
  'orbit-2': 1.2,
  'echo-3': 0.85,
}

export interface EstimateInput {
  kind: BookingKind
  packageId?: PackageId
  rentalPeriod?: RentalPeriod
  units: number
  robotId?: RobotId | 'any'
  guests: number
  /** ISO date (YYYY-MM-DD). Saturday and Sunday are weekend days in the UAE. */
  date?: string
}

export interface Estimate {
  base: number
  robotAdjustment: number
  weekendSurcharge: number
  crowdStaff: number
  subtotal: number
  vat: number
  total: number
  deposit: number
  valid: boolean
}

const round = (n: number) => Math.round(n)

export function isWeekend(date?: string): boolean {
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return false
  const [y, m, d] = date.split('-').map(Number)
  const day = new Date(Date.UTC(y, m - 1, d)).getUTCDay()
  return day === 0 || day === 6
}

export function clampUnits(kind: BookingKind, period: RentalPeriod | undefined, units: number): number {
  const n = Number.isFinite(units) ? Math.floor(units) : 0
  if (kind === 'package') return Math.min(Math.max(n, 1), PACKAGE_MAX_SETS)
  const p = period ?? 'hourly'
  return Math.min(Math.max(n, RENTAL_MIN_UNITS[p]), RENTAL_MAX_UNITS[p])
}

const EMPTY: Estimate = {
  base: 0, robotAdjustment: 0, weekendSurcharge: 0, crowdStaff: 0,
  subtotal: 0, vat: 0, total: 0, deposit: 0, valid: false,
}

/** Live price estimate in AED. Pure, so the form, the console and tests share it. */
export function calculateEstimate(input: EstimateInput): Estimate {
  let base = 0
  let robotAdjustment = 0

  if (input.kind === 'package') {
    if (!input.packageId) return EMPTY
    const units = clampUnits('package', undefined, input.units)
    // Each extra set on the same day is 60% of the package price.
    base = PACKAGES[input.packageId].priceAed * (1 + 0.6 * (units - 1))
  } else {
    if (!input.rentalPeriod || !input.robotId || input.robotId === 'any') return EMPTY
    const units = clampUnits('rental', input.rentalPeriod, input.units)
    base = RENTAL_RATES_AED[input.rentalPeriod] * units
    robotAdjustment = base * (ROBOT_RATE_FACTOR[input.robotId] - 1)
  }

  const weekendSurcharge = isWeekend(input.date) ? (base + robotAdjustment) * WEEKEND_SURCHARGE : 0
  const crowdStaff = input.guests > LARGE_CROWD_GUESTS ? CROWD_STAFF_FEE_AED : 0
  const subtotal = round(base + robotAdjustment + weekendSurcharge + crowdStaff)
  const vat = round(subtotal * VAT_RATE)
  const total = subtotal + vat

  return {
    base: round(base),
    robotAdjustment: round(robotAdjustment),
    weekendSurcharge: round(weekendSurcharge),
    crowdStaff,
    subtotal,
    vat,
    total,
    deposit: round(total * DEPOSIT_RATE),
    valid: true,
  }
}

export function convertFromAed(aed: number, currency: 'AED' | 'USD'): number {
  return currency === 'AED' ? aed : aed / AED_PER_USD
}
