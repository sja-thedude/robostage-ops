import type { Point, RobotCommand, RobotId, RobotStatus, RobotTelemetry, RoutineId, ShowState, TelemetryEvent } from '../models'
import { ROBOTS, UNITS_PER_METRE, waypointById } from '../data/seed'
import type { CommandResult, FleetSnapshot, RobotService, ShowAction } from './RobotService'

type Mode = 'idle' | 'route' | 'goto' | 'routine' | 'dock' | 'charging' | 'hold'

interface SimRobot {
  t: RobotTelemetry
  mode: Mode
  resumeMode: Mode
  routeIndex: number
  dwell: number
  routineLeft: number
  target: Point | null
  lowWarned: boolean
}

const TICK_MS = 1000
const AP: Point = { x: 500, y: 300 }
const FAULT_CODES = ['E101', 'E204', 'E310']
const ROUTINE_TICKS: Record<RoutineId, number> = { welcome_wave: 4, dance_pop: 8, photo_pose: 5, product_reveal: 7 }

const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n))
const uid = () => Math.random().toString(36).slice(2, 10)
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

export interface MockOptions {
  /** Simulate an unreachable gateway (used for the error state, ?robots=offline). */
  failConnect?: boolean
  faultRate?: number
}

export class MockRobotService implements RobotService {
  private sims = new Map<RobotId, SimRobot>()
  private showState: ShowState = 'stopped'
  private elapsed = 0
  private connected = false
  private timer: ReturnType<typeof setInterval> | null = null
  private snapListeners = new Set<(s: FleetSnapshot) => void>()
  private eventListeners = new Set<(e: TelemetryEvent) => void>()
  private opts: MockOptions

  constructor(opts: MockOptions = {}) {
    this.opts = { faultRate: 0.0035, ...opts }
    const startBattery: Record<RobotId, number> = { 'nova-1': 86, 'orbit-2': 64, 'echo-3': 93 }
    for (const r of ROBOTS) {
      const dock = waypointById(r.dockId)!
      this.sims.set(r.id, {
        t: {
          robotId: r.id,
          status: 'charging',
          battery: startBattery[r.id],
          position: { x: dock.x, y: dock.y },
          heading: 0,
          signal: 80,
          currentCommand: null,
          targetWaypointId: null,
          errorCode: null,
          updatedAt: Date.now(),
        },
        mode: 'charging',
        resumeMode: 'route',
        routeIndex: 0,
        dwell: 0,
        routineLeft: 0,
        target: null,
        lowWarned: false,
      })
    }
  }

  async connect(): Promise<FleetSnapshot> {
    await wait(900)
    if (this.opts.failConnect) throw new Error('gateway_unreachable')
    if (!this.connected) {
      this.connected = true
      for (const r of ROBOTS) this.emit('status_changed', 'info', { msg: 'connected' }, r.id)
      this.timer = setInterval(() => this.tick(), TICK_MS)
    }
    this.publish()
    return this.getSnapshot()
  }

  disconnect() {
    if (this.timer) clearInterval(this.timer)
    this.timer = null
    this.connected = false
  }

  getSnapshot(): FleetSnapshot {
    return {
      robots: ROBOTS.map((r) => ({ ...this.sims.get(r.id)!.t, position: { ...this.sims.get(r.id)!.t.position } })),
      showState: this.showState,
      showElapsedMs: this.elapsed,
      connected: this.connected,
    }
  }

  onSnapshot(l: (s: FleetSnapshot) => void) {
    this.snapListeners.add(l)
    return () => { this.snapListeners.delete(l) }
  }

  onEvent(l: (e: TelemetryEvent) => void) {
    this.eventListeners.add(l)
    return () => { this.eventListeners.delete(l) }
  }

  async sendCommand(robotId: RobotId, cmd: RobotCommand): Promise<CommandResult> {
    const commandId = `cmd_${uid()}`
    await wait(250 + Math.random() * 450)
    const sim = this.sims.get(robotId)!
    const reject = (reason: 'estop' | 'fault' | 'battery' | 'busy'): CommandResult => {
      this.emit('command_rejected', 'warning', { msg: 'command_rejected', command: cmd.kind, reason }, robotId)
      return { ok: false, commandId, reason }
    }
    if (this.showState === 'estop') return reject('estop')
    if (sim.t.status === 'error' && cmd.kind !== 'clear_fault' && cmd.kind !== 'return_to_dock') return reject('fault')
    if ((cmd.kind === 'play_routine' || cmd.kind === 'go_to_waypoint') && sim.t.battery < 12) return reject('battery')

    switch (cmd.kind) {
      case 'go_to_waypoint': {
        const wp = waypointById(cmd.waypointId ?? '')
        if (!wp) return reject('busy')
        sim.mode = 'goto'
        sim.target = { x: wp.x, y: wp.y }
        sim.t.targetWaypointId = wp.id
        sim.t.currentCommand = { kind: 'go_to_waypoint', label: wp.id }
        break
      }
      case 'play_routine': {
        const id = cmd.routineId ?? 'welcome_wave'
        sim.mode = 'routine'
        sim.routineLeft = ROUTINE_TICKS[id]
        sim.t.currentCommand = { kind: 'play_routine', label: id }
        sim.t.targetWaypointId = null
        this.setStatus(sim, 'performing')
        break
      }
      case 'return_to_dock':
        this.sendToDock(sim)
        if (sim.t.status === 'error') { sim.t.errorCode = null }
        break
      case 'stop':
        sim.mode = 'hold'
        sim.target = null
        sim.t.currentCommand = { kind: 'stop' }
        sim.t.targetWaypointId = null
        this.setStatus(sim, 'idle')
        break
      case 'clear_fault':
        if (sim.t.status !== 'error') break
        sim.t.errorCode = null
        sim.mode = this.showState === 'running' ? 'route' : 'hold'
        sim.t.currentCommand = sim.mode === 'route' ? { kind: 'route' } : null
        this.setStatus(sim, 'idle')
        this.emit('status_changed', 'success', { msg: 'fault_cleared' }, robotId)
        break
    }
    this.emit('command_ack', 'success', { msg: 'command_ack', command: cmd.kind, detail: cmd.waypointId ?? cmd.routineId ?? '' }, robotId)
    this.publish()
    return { ok: true, commandId, acceptedAt: Date.now() }
  }

  async setShowState(action: ShowAction) {
    await wait(200)
    if (this.showState === 'estop') return
    for (const sim of this.sims.values()) {
      if (action === 'start' || action === 'resume') {
        if (sim.t.status === 'error') continue
        if (action === 'resume' && sim.mode === 'hold') sim.mode = sim.resumeMode
        else if (action === 'start') {
          sim.mode = 'route'
          sim.routeIndex = 0
          sim.dwell = 0
        }
        if (sim.mode === 'route') sim.t.currentCommand = { kind: 'route' }
      } else if (action === 'pause') {
        sim.resumeMode = sim.mode === 'charging' || sim.mode === 'idle' ? 'route' : sim.mode
        if (sim.t.status !== 'error' && sim.mode !== 'charging') {
          sim.mode = 'hold'
          this.setStatus(sim, 'idle')
        }
      } else if (action === 'stop') {
        if (sim.t.status !== 'error') this.sendToDock(sim)
      }
    }
    this.showState = action === 'start' || action === 'resume' ? 'running' : action === 'pause' ? 'paused' : 'stopped'
    if (action === 'start') this.elapsed = 0
    this.emit('show_state', action === 'stop' ? 'warning' : 'info', { msg: 'show_state', state: this.showState })
    this.publish()
  }

  async emergencyStop() {
    // No latency: e-stop must be immediate.
    this.showState = 'estop'
    for (const sim of this.sims.values()) {
      sim.mode = 'hold'
      sim.target = null
      sim.t.currentCommand = null
      sim.t.targetWaypointId = null
      sim.t.status = 'estop'
    }
    this.emit('estop', 'error', { msg: 'estop' })
    this.publish()
  }

  async resetEmergencyStop() {
    await wait(300)
    if (this.showState !== 'estop') return
    this.showState = 'stopped'
    for (const sim of this.sims.values()) {
      sim.t.status = sim.t.errorCode ? 'error' : 'idle'
      sim.mode = 'idle'
    }
    this.emit('estop', 'success', { msg: 'estop_reset' })
    this.publish()
  }

  // Simulation

  private tick() {
    if (this.showState === 'running') this.elapsed += TICK_MS
    const now = Date.now()
    for (const r of ROBOTS) {
      const sim = this.sims.get(r.id)!
      this.step(sim, r.spec.speedKmh)
      sim.t.signal = Math.round(clamp(100 - dist(sim.t.position, AP) / 9 + (Math.random() * 8 - 4), 38, 99))
      sim.t.updatedAt = now
    }
    this.publish()
  }

  private step(sim: SimRobot, speedKmh: number) {
    const t = sim.t
    if (t.status === 'estop' || t.status === 'error') return

    // Speed in map units per tick, at 1 tick per second.
    const speed = (speedKmh / 3.6) * UNITS_PER_METRE * (TICK_MS / 1000)

    switch (sim.mode) {
      case 'charging':
        t.battery = clamp(t.battery + 0.9, 0, 100)
        if (t.battery > 25) sim.lowWarned = false
        this.setStatus(sim, 'charging')
        return
      case 'idle':
      case 'hold':
        t.battery = clamp(t.battery - 0.03, 0, 100)
        this.setStatus(sim, 'idle')
        return
      case 'routine':
        t.battery = clamp(t.battery - 0.35, 0, 100)
        sim.routineLeft -= 1
        if (sim.routineLeft <= 0) {
          sim.mode = this.showState === 'running' ? 'route' : 'hold'
          t.currentCommand = sim.mode === 'route' ? { kind: 'route' } : null
          this.setStatus(sim, 'idle')
        }
        break
      case 'route': {
        const robot = ROBOTS.find((r) => r.id === t.robotId)!
        if (sim.dwell > 0) {
          sim.dwell -= 1
          t.battery = clamp(t.battery - 0.3, 0, 100)
          this.setStatus(sim, 'performing')
          break
        }
        const wpId = robot.route[sim.routeIndex % robot.route.length]
        const wp = waypointById(wpId)!
        t.targetWaypointId = wpId
        if (this.moveToward(sim, wp, speed)) {
          this.emit('waypoint_reached', 'info', { msg: 'waypoint_reached', waypoint: wpId }, t.robotId)
          sim.routeIndex += 1
          sim.dwell = wp.kind === 'stage' ? 5 : 2
        }
        break
      }
      case 'goto':
        if (sim.target && this.moveToward(sim, sim.target, speed)) {
          this.emit('waypoint_reached', 'success', { msg: 'waypoint_reached', waypoint: t.targetWaypointId ?? '' }, t.robotId)
          sim.mode = 'hold'
          sim.target = null
          t.currentCommand = null
          t.targetWaypointId = null
          this.setStatus(sim, 'idle')
        }
        break
      case 'dock':
        if (sim.target && this.moveToward(sim, sim.target, speed)) {
          sim.mode = 'charging'
          sim.target = null
          t.currentCommand = null
          t.targetWaypointId = null
          this.setStatus(sim, 'charging')
          this.emit('status_changed', 'info', { msg: 'docked' }, t.robotId)
        }
        break
    }

    if (!sim.lowWarned && t.battery < 20) {
      sim.lowWarned = true
      this.emit('battery_low', 'warning', { msg: 'battery_low', battery: Math.round(t.battery) }, t.robotId)
      if (t.battery < 20 && sim.mode !== 'dock') this.sendToDock(sim)
    }

    if ((sim.mode === 'route' || sim.mode === 'goto') && Math.random() < (this.opts.faultRate ?? 0)) {
      const code = FAULT_CODES[Math.floor(Math.random() * FAULT_CODES.length)]
      t.errorCode = code
      sim.target = sim.mode === 'goto' ? sim.target : null
      t.status = 'error'
      this.emit('fault', 'error', { msg: 'fault', code }, t.robotId)
    }
  }

  /** Returns true when the robot arrives. */
  private moveToward(sim: SimRobot, target: Point, speed: number): boolean {
    const t = sim.t
    const d = dist(t.position, target)
    t.battery = clamp(t.battery - 0.22, 0, 100)
    if (d <= speed) {
      t.position = { x: target.x, y: target.y }
      return true
    }
    const dx = (target.x - t.position.x) / d
    const dy = (target.y - t.position.y) / d
    t.position = { x: t.position.x + dx * speed, y: t.position.y + dy * speed }
    t.heading = Math.round((Math.atan2(dy, dx) * 180) / Math.PI)
    this.setStatus(sim, 'moving')
    return false
  }

  private sendToDock(sim: SimRobot) {
    const robot = ROBOTS.find((r) => r.id === sim.t.robotId)!
    const dock = waypointById(robot.dockId)!
    sim.mode = 'dock'
    sim.target = { x: dock.x, y: dock.y }
    sim.t.targetWaypointId = dock.id
    sim.t.currentCommand = { kind: 'return_to_dock', label: dock.id }
    if (sim.t.status === 'error') sim.t.status = 'moving'
  }

  private setStatus(sim: SimRobot, status: RobotStatus) {
    if (sim.t.status === status) return
    sim.t.status = status
  }

  private emit(type: TelemetryEvent['type'], level: TelemetryEvent['level'], data: Record<string, string | number>, robotId?: RobotId) {
    const e: TelemetryEvent = { id: uid(), ts: Date.now(), type, level, data, robotId }
    for (const l of this.eventListeners) l(e)
  }

  private publish() {
    const s = this.getSnapshot()
    for (const l of this.snapListeners) l(s)
  }
}
