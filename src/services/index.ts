import { MockRobotService } from './MockRobotService'
import type { RobotService } from './RobotService'

export type { RobotService, FleetSnapshot, CommandResult, ShowAction } from './RobotService'

/** Swap point: return a real gateway client here when VITE_ROBOT_SERVICE is set to it. */
export function createRobotService(): RobotService {
  let failConnect = false
  try {
    failConnect = new URLSearchParams(window.location.search).get('robots') === 'offline'
  } catch { /* ignore */ }
  return new MockRobotService({ failConnect })
}
