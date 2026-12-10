export type RobotId = 'nova-1' | 'orbit-2' | 'echo-3'
export type RobotStatus = 'idle' | 'performing' | 'charging' | 'error' | 'moving' | 'estop'
export type Currency = 'AED' | 'USD'

export interface Point { x: number; y: number }

export interface Waypoint extends Point {
  id: string
  kind: 'stage' | 'zone' | 'dock' | 'entrance'
}

export interface RobotSpec {
  heightCm: number
  weightKg: number
  batteryHours: number
  speedKmh: number
  /** Price multiplier against the base rental rate. */
  rateFactor: number
}

export interface Robot {
  id: RobotId
  name: string
  model: string
  spec: RobotSpec
  dockId: string
  route: string[]
}

export type CommandKind = 'go_to_waypoint' | 'play_routine' | 'return_to_dock' | 'stop' | 'clear_fault'
export type RoutineId = 'welcome_wave' | 'dance_pop' | 'photo_pose' | 'product_reveal'

export interface RobotCommand {
  kind: CommandKind
  waypointId?: string
  routineId?: RoutineId
}

export interface RobotTelemetry {
  robotId: RobotId
  status: RobotStatus
  battery: number
  position: Point
  heading: number
  signal: number
  currentCommand: { kind: CommandKind | 'route'; label?: string } | null
  targetWaypointId: string | null
  errorCode: string | null
  updatedAt: number
}

export type ShowState = 'stopped' | 'running' | 'paused' | 'estop'

export type TelemetryEventType =
  | 'telemetry'
  | 'command_ack'
  | 'command_rejected'
  | 'status_changed'
  | 'waypoint_reached'
  | 'battery_low'
  | 'fault'
  | 'show_state'
  | 'estop'

export interface TelemetryEvent {
  id: string
  ts: number
  type: TelemetryEventType
  robotId?: RobotId
  /** Translation key params so the log can render in any language. */
  data: Record<string, string | number>
  level: 'info' | 'success' | 'warning' | 'error'
}

export type EventType = 'mall' | 'exhibition' | 'corporate' | 'wedding' | 'birthday' | 'concert'
export type BookingKind = 'package' | 'rental'
export type PackageId = 'spotlight' | 'showcase' | 'grand'
export type RentalPeriod = 'hourly' | 'daily' | 'weekly'
export type BookingStatus = 'request' | 'confirmed' | 'completed' | 'cancelled'

export interface Booking {
  id: string
  ref: string
  customer: string
  email: string
  phone: string
  eventType: EventType
  kind: BookingKind
  packageId?: PackageId
  rentalPeriod?: RentalPeriod
  /** Performances for packages; hours, days or weeks for rentals. */
  units: number
  robotIds: RobotId[]
  venue: string
  city: string
  guests: number
  start: string
  end: string
  status: BookingStatus
  totalAed: number
  rating?: number
  notes?: string
  createdAt: string
}

export type RentalState = 'out' | 'returned' | 'scheduled'

export interface Rental {
  id: string
  bookingRef: string
  robotId: RobotId
  customer: string
  contact: string
  location: string
  outDate: string
  dueDate: string
  returnedDate?: string
  state: RentalState
}

export type InvoiceStatus = 'paid' | 'pending' | 'overdue' | 'refunded'

export interface Invoice {
  id: string
  number: string
  bookingRef: string
  customer: string
  issuedAt: string
  dueAt: string
  amountAed: number
  depositAed: number
  depositPaid: boolean
  refundAed: number
  status: InvoiceStatus
  paidAt?: string
}
