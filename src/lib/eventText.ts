import type { TelemetryEvent } from '../models'
import { robotName } from '../data/seed'

type Tk = (key: string, params?: Record<string, string | number>) => string

/** Renders a language-neutral event into a log line in the current language. */
export function eventText(e: TelemetryEvent, tk: Tk): string {
  const d = e.data
  const params: Record<string, string | number> = {
    robot: e.robotId ? robotName(e.robotId) : '',
    command: d.command ? tk(`commands.${d.command}`) : '',
    reason: d.reason ? tk(`rejects.${d.reason}`) : '',
    waypoint: d.waypoint ? tk(`waypoints.${d.waypoint}`) : '',
    state: d.state ? tk(`live.state.${d.state}`).toLowerCase() : '',
    code: d.code ?? '',
    fault: d.code ? tk(`faults.${d.code}`) : '',
    battery: d.battery ?? '',
    status: d.status ? tk(`robotStatus.${d.status}`).toLowerCase() : '',
  }
  let text = tk(`log.${d.msg}`, params)
  if (d.msg === 'command_ack' && d.detail) {
    const detail = String(d.detail)
    const label = tk(`waypoints.${detail}`) !== `waypoints.${detail}` ? tk(`waypoints.${detail}`) : tk(`routines.${detail}`)
    text += ` · ${label}`
  }
  return text
}
