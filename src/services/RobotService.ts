import type { RobotCommand, RobotId, RobotTelemetry, ShowState, TelemetryEvent } from '../models'

export interface FleetSnapshot {
  robots: RobotTelemetry[]
  showState: ShowState
  /** Milliseconds of show time accumulated while running. */
  showElapsedMs: number
  connected: boolean
}

export type CommandResult =
  | { ok: true; commandId: string; acceptedAt: number }
  | { ok: false; commandId: string; reason: 'estop' | 'fault' | 'battery' | 'busy' }

export type ShowAction = 'start' | 'pause' | 'resume' | 'stop'

/**
 * Everything the product needs from the robot platform.
 * The UI depends only on this interface; MockRobotService implements it today,
 * a gateway client (WebSocket or SSE plus REST) can implement it tomorrow.
 */
export interface RobotService {
  connect(): Promise<FleetSnapshot>
  disconnect(): void
  getSnapshot(): FleetSnapshot
  onSnapshot(listener: (s: FleetSnapshot) => void): () => void
  onEvent(listener: (e: TelemetryEvent) => void): () => void
  sendCommand(robotId: RobotId, command: RobotCommand): Promise<CommandResult>
  setShowState(action: ShowAction): Promise<void>
  emergencyStop(): Promise<void>
  resetEmergencyStop(): Promise<void>
}
