import type { Booking, EventType, Invoice, Rental, Robot, RobotId, Waypoint } from '../models'
import { at, DAY, startOfToday } from '../lib/dates'
import { calculateEstimate } from '../lib/pricing'

/** Venue map frame: 1000 x 600 units, 50 units = 1 metre. */
export const MAP_W = 1000
export const MAP_H = 600
export const UNITS_PER_METRE = 50

export const WAYPOINTS: Waypoint[] = [
  { id: 'stage', x: 500, y: 110, kind: 'stage' },
  { id: 'entrance', x: 500, y: 560, kind: 'entrance' },
  { id: 'atrium', x: 500, y: 320, kind: 'zone' },
  { id: 'fountain', x: 300, y: 300, kind: 'zone' },
  { id: 'foodcourt', x: 820, y: 420, kind: 'zone' },
  { id: 'gallery', x: 180, y: 460, kind: 'zone' },
  { id: 'kiosk', x: 760, y: 200, kind: 'zone' },
  { id: 'dockA', x: 90, y: 110, kind: 'dock' },
  { id: 'dockB', x: 910, y: 110, kind: 'dock' },
  { id: 'dockC', x: 910, y: 540, kind: 'dock' },
]

export const waypointById = (id: string) => WAYPOINTS.find((w) => w.id === id)

export const ROBOTS: Robot[] = [
  {
    id: 'nova-1',
    name: 'Nova-1',
    model: 'Humanoid host H2',
    spec: { heightCm: 140, weightKg: 52, batteryHours: 6, speedKmh: 3, rateFactor: 1 },
    dockId: 'dockA',
    route: ['entrance', 'atrium', 'stage', 'fountain', 'gallery', 'atrium'],
  },
  {
    id: 'orbit-2',
    name: 'Orbit-2',
    model: 'Performer P5',
    spec: { heightCm: 120, weightKg: 38, batteryHours: 3.5, speedKmh: 5, rateFactor: 1.2 },
    dockId: 'dockB',
    route: ['stage', 'kiosk', 'foodcourt', 'atrium', 'stage'],
  },
  {
    id: 'echo-3',
    name: 'Echo-3',
    model: 'Promo kiosk K3',
    spec: { heightCm: 130, weightKg: 45, batteryHours: 9, speedKmh: 2.5, rateFactor: 0.85 },
    dockId: 'dockC',
    route: ['foodcourt', 'entrance', 'gallery', 'fountain', 'atrium'],
  },
]

export const robotName = (id: RobotId) => ROBOTS.find((r) => r.id === id)?.name ?? id

/** Small deterministic PRNG so sample history is stable between reloads. */
function mulberry32(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const CUSTOMERS = [
  ['Marina Volkova', 'Volkova Events'],
  ['Omar Haddad', 'Haddad Retail Group'],
  ['Priya Raman', 'Expo Bridge'],
  ['Daniel Brooks', 'Brooks & Co'],
  ['Aisha Al Mansoori', 'Al Mansoori Weddings'],
  ['Sergey Orlov', 'Orlov Tech'],
  ['Fatima Khalil', 'City Walk Mall'],
  ['Leo Martins', 'Pulse Concerts'],
  ['Elena Petrova', 'Petrova Private'],
  ['Hassan Qureshi', 'Marina Gate Mall'],
  ['Sophie Laurent', 'Laurent Luxe'],
  ['Yusuf Demir', 'Demir Exhibitions'],
] as const

const VENUES: [string, string][] = [
  ['Dubai Hills Mall, Atrium', 'Dubai'],
  ['Dubai World Trade Centre, Hall 4', 'Dubai'],
  ['Atlantis, Ballroom', 'Dubai'],
  ['Yas Mall, Central Court', 'Abu Dhabi'],
  ['ADNEC, Hall 9', 'Abu Dhabi'],
  ['Private villa, Emirates Hills', 'Dubai'],
  ['Coca-Cola Arena, Foyer', 'Dubai'],
  ['City Walk, Plaza', 'Dubai'],
  ['Sharjah Expo Centre', 'Sharjah'],
]

const EVENT_TYPES: EventType[] = ['mall', 'exhibition', 'corporate', 'wedding', 'birthday', 'concert']
const ROBOT_IDS: RobotId[] = ['nova-1', 'orbit-2', 'echo-3']

function priceFor(b: Pick<Booking, 'kind' | 'packageId' | 'rentalPeriod' | 'units' | 'robotIds' | 'guests' | 'start'>) {
  const d = new Date(b.start)
  const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  return calculateEstimate({
    kind: b.kind,
    packageId: b.packageId,
    rentalPeriod: b.rentalPeriod,
    units: b.units,
    robotId: b.robotIds[0],
    guests: b.guests,
    date,
  }).total
}

let seq = 0
function mk(partial: Omit<Booking, 'id' | 'totalAed' | 'createdAt' | 'email' | 'phone'> & { email?: string; phone?: string }): Booking {
  seq += 1
  const slug = partial.customer.toLowerCase().split(' ')[0]
  const b: Booking = {
    id: `bk-${seq}`,
    email: partial.email ?? `${slug}@example.com`,
    phone: partial.phone ?? `+971 50 ${String(100 + seq * 37).slice(-3)} ${String(4000 + seq * 113).slice(-4)}`,
    createdAt: new Date(Date.parse(partial.start) - 14 * DAY).toISOString(),
    totalAed: 0,
    ...partial,
  }
  b.totalAed = priceFor(b)
  return b
}

function upcomingBookings(): Booking[] {
  return [
    mk({ ref: 'RS-7KD-2QM', customer: 'Fatima Khalil', eventType: 'mall', kind: 'package', packageId: 'showcase', units: 2, robotIds: ['nova-1', 'orbit-2'], venue: 'City Walk, Plaza', city: 'Dubai', guests: 600, start: at(0, 17), end: at(0, 20), status: 'confirmed', notes: 'National Day weekend crowd. Two sets, 17:00 and 19:00.' }),
    mk({ ref: 'RS-4HN-8WP', customer: 'Priya Raman', eventType: 'exhibition', kind: 'rental', rentalPeriod: 'daily', units: 3, robotIds: ['echo-3'], venue: 'Dubai World Trade Centre, Hall 4', city: 'Dubai', guests: 2500, start: at(1, 9), end: at(3, 19), status: 'confirmed' }),
    mk({ ref: 'RS-9TB-3ZR', customer: 'Aisha Al Mansoori', eventType: 'wedding', kind: 'package', packageId: 'grand', units: 1, robotIds: ['nova-1', 'orbit-2', 'echo-3'], venue: 'Atlantis, Ballroom', city: 'Dubai', guests: 420, start: at(2, 20), end: at(2, 22), status: 'confirmed', notes: 'Cake moment at 21:30. Arabic and Russian voice lines.' }),
    // Double-booked with the exhibition rental above: Echo-3 on day 2.
    mk({ ref: 'RS-2MX-6FV', customer: 'Hassan Qureshi', eventType: 'mall', kind: 'package', packageId: 'spotlight', units: 2, robotIds: ['echo-3'], venue: 'Marina Gate Mall', city: 'Dubai', guests: 250, start: at(2, 16), end: at(2, 18), status: 'request' }),
    mk({ ref: 'RS-5QA-7LC', customer: 'Sergey Orlov', eventType: 'corporate', kind: 'package', packageId: 'showcase', units: 1, robotIds: ['nova-1', 'orbit-2'], venue: 'Yas Mall, Central Court', city: 'Abu Dhabi', guests: 180, start: at(4, 19), end: at(4, 20, 30), status: 'confirmed' }),
    mk({ ref: 'RS-8ZK-1JD', customer: 'Elena Petrova', eventType: 'birthday', kind: 'package', packageId: 'spotlight', units: 1, robotIds: ['orbit-2'], venue: 'Private villa, Emirates Hills', city: 'Dubai', guests: 60, start: at(5, 15), end: at(5, 16), status: 'request', notes: 'Seventh birthday, superhero theme.' }),
    mk({ ref: 'RS-3WE-9NH', customer: 'Leo Martins', eventType: 'concert', kind: 'package', packageId: 'grand', units: 1, robotIds: ['nova-1', 'orbit-2', 'echo-3'], venue: 'Coca-Cola Arena, Foyer', city: 'Dubai', guests: 4000, start: at(8, 18), end: at(8, 20), status: 'confirmed' }),
    mk({ ref: 'RS-6PL-4UT', customer: 'Yusuf Demir', eventType: 'exhibition', kind: 'rental', rentalPeriod: 'weekly', units: 1, robotIds: ['nova-1'], venue: 'ADNEC, Hall 9', city: 'Abu Dhabi', guests: 3000, start: at(11, 9), end: at(17, 18), status: 'request' }),
    mk({ ref: 'RS-1CR-5YG', customer: 'Omar Haddad', eventType: 'mall', kind: 'rental', rentalPeriod: 'hourly', units: 4, robotIds: ['orbit-2'], venue: 'Dubai Hills Mall, Atrium', city: 'Dubai', guests: 800, start: at(12, 16), end: at(12, 20), status: 'confirmed' }),
    mk({ ref: 'RS-7VS-2BK', customer: 'Sophie Laurent', eventType: 'corporate', kind: 'package', packageId: 'showcase', units: 1, robotIds: ['orbit-2', 'echo-3'], venue: 'Atlantis, Ballroom', city: 'Dubai', guests: 300, start: at(15, 20), end: at(15, 21), status: 'request' }),
    mk({ ref: 'RS-4JT-8RA', customer: 'Daniel Brooks', eventType: 'corporate', kind: 'package', packageId: 'spotlight', units: 1, robotIds: ['nova-1'], venue: 'Dubai World Trade Centre, Hall 4', city: 'Dubai', guests: 150, start: at(6, 10), end: at(6, 10, 30), status: 'cancelled' }),
    mk({ ref: 'RS-9MD-3XQ', customer: 'Marina Volkova', eventType: 'wedding', kind: 'package', packageId: 'grand', units: 1, robotIds: ['nova-1', 'orbit-2', 'echo-3'], venue: 'Private villa, Emirates Hills', city: 'Dubai', guests: 220, start: at(21, 19), end: at(21, 21), status: 'confirmed' }),
  ]
}

/** Six months of completed bookings so reports have something to show. */
function historyBookings(): Booking[] {
  const rnd = mulberry32(20261210)
  const out: Booking[] = []
  const today = startOfToday()
  for (let m = 5; m >= 0; m--) {
    const count = 6 + Math.floor(rnd() * 5) + (5 - m)
    for (let i = 0; i < count; i++) {
      const dayOffset = -(m * 30 + 2 + Math.floor(rnd() * 27))
      if (dayOffset >= -1) continue
      const evt = EVENT_TYPES[Math.floor(rnd() * EVENT_TYPES.length)]
      const isRental = rnd() < 0.3
      const [customer] = CUSTOMERS[Math.floor(rnd() * CUSTOMERS.length)]
      const [venue, city] = VENUES[Math.floor(rnd() * VENUES.length)]
      const hour = 10 + Math.floor(rnd() * 10)
      const pkg = (['spotlight', 'showcase', 'grand'] as const)[Math.floor(rnd() * 3)]
      const robots: RobotId[] = isRental
        ? [ROBOT_IDS[Math.floor(rnd() * 3)]]
        : pkg === 'grand'
          ? [...ROBOT_IDS]
          : pkg === 'showcase'
            ? ['nova-1', 'orbit-2']
            : [ROBOT_IDS[Math.floor(rnd() * 3)]]
      const period = (['hourly', 'daily', 'weekly'] as const)[Math.floor(rnd() * 2.4)]
      const units = isRental ? (period === 'hourly' ? 2 + Math.floor(rnd() * 5) : 1 + Math.floor(rnd() * 3)) : 1 + Math.floor(rnd() * 2)
      const lengthH = isRental ? (period === 'hourly' ? units : 9) : 2
      const startD = new Date(today.getTime() + dayOffset * DAY)
      startD.setHours(hour, 0, 0, 0)
      const start = startD.toISOString()
      const end = new Date(startD.getTime() + lengthH * 3_600_000).toISOString()
      const cancelled = rnd() < 0.07
      out.push(
        mk({
          ref: `RS-H${String(out.length + 10).padStart(2, '0')}-${'ABCDEFGHJK'[Math.floor(rnd() * 10)]}${Math.floor(rnd() * 9) + 1}${'MNPQRSTUVW'[Math.floor(rnd() * 10)]}`,
          customer,
          eventType: evt,
          kind: isRental ? 'rental' : 'package',
          packageId: isRental ? undefined : pkg,
          rentalPeriod: isRental ? period : undefined,
          units,
          robotIds: robots,
          venue,
          city,
          guests: 50 + Math.floor(rnd() * 900),
          start,
          end,
          status: cancelled ? 'cancelled' : 'completed',
          rating: cancelled ? undefined : rnd() < 0.82 ? 5 : 4,
        }),
      )
    }
  }
  return out
}

export function seedBookings(): Booking[] {
  seq = 0
  return [...upcomingBookings(), ...historyBookings()]
}

export function seedRentals(): Rental[] {
  return [
    { id: 'rt-1', bookingRef: 'RS-H21-B4Q', robotId: 'echo-3', customer: 'Demir Exhibitions', contact: '+971 52 318 4470', location: 'Sharjah Expo Centre', outDate: at(-9, 9), dueDate: at(-2, 18), state: 'out' },
    { id: 'rt-2', bookingRef: 'RS-H24-K7M', robotId: 'nova-1', customer: 'Marina Gate Mall', contact: '+971 55 604 2219', location: 'Marina Gate Mall, Level 1', outDate: at(-3, 10), dueDate: at(0, 21), state: 'out' },
    { id: 'rt-3', bookingRef: 'RS-4HN-8WP', robotId: 'echo-3', customer: 'Expo Bridge', contact: '+971 50 771 9032', location: 'Dubai World Trade Centre, Hall 4', outDate: at(1, 9), dueDate: at(3, 19), state: 'scheduled' },
    { id: 'rt-4', bookingRef: 'RS-H17-D2R', robotId: 'orbit-2', customer: 'Pulse Concerts', contact: '+971 56 230 8841', location: 'Coca-Cola Arena, Foyer', outDate: at(-1, 14), dueDate: at(1, 12), state: 'out' },
    { id: 'rt-5', bookingRef: 'RS-6PL-4UT', robotId: 'nova-1', customer: 'Demir Exhibitions', contact: '+971 52 318 4470', location: 'ADNEC, Hall 9', outDate: at(11, 9), dueDate: at(17, 18), state: 'scheduled' },
    { id: 'rt-6', bookingRef: 'RS-H09-P5S', robotId: 'orbit-2', customer: 'City Walk Mall', contact: '+971 50 118 6624', location: 'City Walk, Plaza', outDate: at(-12, 9), dueDate: at(-6, 18), returnedDate: at(-6, 17), state: 'returned' },
    { id: 'rt-7', bookingRef: 'RS-H12-T3V', robotId: 'nova-1', customer: 'Laurent Luxe', contact: '+971 58 402 7713', location: 'Atlantis, Ballroom', outDate: at(-8, 12), dueDate: at(-7, 12), returnedDate: at(-7, 11), state: 'returned' },
  ]
}

export function seedInvoices(): Invoice[] {
  const inv = (n: number, ref: string, customer: string, issued: number, due: number, amount: number, status: Invoice['status'], extra: Partial<Invoice> = {}): Invoice => ({
    id: `inv-${n}`,
    number: `INV-2026-${String(n).padStart(4, '0')}`,
    bookingRef: ref,
    customer,
    issuedAt: at(issued, 10),
    dueAt: at(due, 23, 59),
    amountAed: amount,
    depositAed: Math.round(amount * 0.25),
    depositPaid: status !== 'pending' || extra.depositPaid === true,
    refundAed: 0,
    status,
    paidAt: status === 'paid' ? at(Math.min(due, -1), 14) : undefined,
    ...extra,
  })
  return [
    inv(1184, 'RS-7KD-2QM', 'City Walk Mall', -14, -3, 13280, 'paid'),
    inv(1185, 'RS-4HN-8WP', 'Expo Bridge', -12, -2, 7560, 'overdue', { depositPaid: true }),
    inv(1186, 'RS-9TB-3ZR', 'Al Mansoori Weddings', -10, -1, 18270, 'paid'),
    inv(1187, 'RS-2MX-6FV', 'Marina Gate Mall', -1, 6, 5145, 'pending'),
    inv(1188, 'RS-5QA-7LC', 'Orlov Tech', -8, 1, 8295, 'pending', { depositPaid: true }),
    inv(1189, 'RS-8ZK-1JD', 'Petrova Private', -2, 2, 3675, 'pending'),
    inv(1190, 'RS-3WE-9NH', 'Pulse Concerts', -9, 5, 16568, 'pending', { depositPaid: true }),
    inv(1191, 'RS-4JT-8RA', 'Brooks & Co', -20, -12, 3675, 'refunded', { refundAed: 919, depositPaid: true }),
    inv(1192, 'RS-1CR-5YG', 'Haddad Retail Group', -4, 9, 2268, 'pending'),
    inv(1176, 'RS-H21-B4Q', 'Demir Exhibitions', -30, -16, 11550, 'overdue', { depositPaid: true }),
    inv(1171, 'RS-H09-P5S', 'City Walk Mall', -40, -26, 15120, 'paid'),
    inv(1168, 'RS-H12-T3V', 'Laurent Luxe', -45, -30, 2520, 'paid'),
    inv(1193, 'RS-9MD-3XQ', 'Volkova Events', -3, 18, 15225, 'pending', { depositPaid: true }),
  ]
}
