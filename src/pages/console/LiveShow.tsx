import { useMemo, useState } from 'react'
import { useI18n } from '../../i18n'
import { useFleet } from '../../state/fleet'
import { useToast } from '../../state/toast'
import { MAP_H, MAP_W, ROBOTS, UNITS_PER_METRE, WAYPOINTS, waypointById } from '../../data/seed'
import { eventText } from '../../lib/eventText'
import type { CommandKind, RobotId, RobotStatus, RobotTelemetry, RoutineId } from '../../models'
import { Badge, type Tone } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Icon } from '../../components/ui/Icon'
import { EmptyState } from '../../components/ui/EmptyState'
import { RobotArt } from '../../components/art/Robots'
import { Segmented } from '../../components/ui/Segmented'
import { PageHeader } from './PageHeader'

export const ROBOT_COLOR: Record<RobotId, string> = { 'nova-1': '#d07a00', 'orbit-2': '#7a68ee', 'echo-3': '#0e9384' }

export const STATUS_TONE: Record<RobotStatus, Tone> = {
  idle: 'idle',
  performing: 'accent',
  moving: 'info',
  charging: 'ok',
  error: 'bad',
  estop: 'bad',
}

const ROUTINES: RoutineId[] = ['welcome_wave', 'dance_pop', 'photo_pose', 'product_reveal']

function fmtElapsed(ms: number) {
  const s = Math.floor(ms / 1000)
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
}

export default function LiveShow() {
  const { t, tk } = useI18n()
  const { conn, snapshot, events, service, retry } = useFleet()
  const toast = useToast()
  const [selected, setSelected] = useState<RobotId>('nova-1')
  const [busy, setBusy] = useState<string | null>(null)

  if (conn === 'error') {
    return (
      <div className="card animate-rise">
        <EmptyState art="offline" title={t('live.offline')} text={t('live.offlineText')} action={<Button icon="refresh" onClick={retry}>{t('common.retry')}</Button>} />
      </div>
    )
  }

  if (conn === 'connecting' || !snapshot) return <LiveSkeleton label={t('live.connecting')} />

  const { showState } = snapshot
  const estop = showState === 'estop'

  const act = async (key: string, fn: () => Promise<void>) => {
    setBusy(key)
    try { await fn() } finally { setBusy(null) }
  }

  return (
    <div>
      <PageHeader
        title={t('live.title')}
        subtitle={t('live.subtitle')}
        actions={
          <div className="flex items-center gap-3 rounded-2xl border border-line bg-raised px-4 py-2 shadow-card">
            <span className="text-sm text-ink-3">{t('live.showState')}</span>
            <Badge tone={showState === 'running' ? 'ok' : showState === 'paused' ? 'warn' : showState === 'estop' ? 'bad' : 'idle'} dot pulse={showState === 'running'}>
              {tk(`live.state.${showState}`)}
            </Badge>
            <span className="h-5 w-px bg-line" />
            <span className="text-sm text-ink-3">{t('live.elapsed')}</span>
            <span className="font-mono text-base font-semibold tabular-nums">{fmtElapsed(snapshot.showElapsedMs)}</span>
          </div>
        }
      />

      {/* Show controls */}
      <div className="card animate-rise mb-6 flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5" style={{ animationDelay: '60ms' }}>
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
          {showState === 'paused' ? (
            <Button icon="play" loading={busy === 'resume'} onClick={() => act('resume', () => service.setShowState('resume'))}>{t('live.resume')}</Button>
          ) : (
            <Button icon="play" disabled={estop || showState === 'running'} loading={busy === 'start'} onClick={() => act('start', () => service.setShowState('start'))}>{t('live.start')}</Button>
          )}
          <Button variant="secondary" icon="pause" disabled={showState !== 'running'} loading={busy === 'pause'} onClick={() => act('pause', () => service.setShowState('pause'))}>{t('live.pause')}</Button>
          <Button variant="secondary" icon="stop" className="col-span-2 sm:col-span-1" disabled={showState === 'stopped' || estop} loading={busy === 'stop'} onClick={() => act('stop', () => service.setShowState('stop'))}>{t('live.stop')}</Button>
        </div>
        {estop ? (
          <Button variant="secondary" size="lg" icon="refresh" loading={busy === 'reset'} onClick={() => act('reset', () => service.resetEmergencyStop())}>{t('live.estopReset')}</Button>
        ) : (
          <button
            type="button"
            onClick={() => service.emergencyStop()}
            title={t('live.estopHint')}
            className="group relative flex min-h-14 items-center justify-center gap-3 overflow-hidden rounded-2xl bg-bad px-6 font-bold uppercase tracking-wider text-white shadow-[0_10px_30px_-10px_var(--bad)] transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 active:scale-[0.97] dark:text-[#1a0508]"
          >
            <span className="absolute inset-0 bg-[repeating-linear-gradient(-45deg,transparent_0_12px,rgb(0_0_0/0.08)_12px_24px)]" />
            <Icon name="octagon" className="relative size-6 transition-transform duration-300 group-hover:rotate-45" />
            <span className="relative">{t('live.estop')}</span>
          </button>
        )}
      </div>

      {estop && (
        <div role="alert" className="animate-rise mb-6 flex items-center gap-3 rounded-2xl border border-bad/40 bg-bad-soft px-5 py-4 font-semibold text-bad">
          <Icon name="octagon" className="size-6 shrink-0 animate-pulse" />
          {t('live.estopActive')}
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_400px]">
        <div className="min-w-0 space-y-6">
          <FloorMap robots={snapshot.robots} selected={selected} onSelect={setSelected} />
          <div className="grid gap-4 md:grid-cols-3">
            {snapshot.robots.map((r, i) => (
              <RobotCard key={r.robotId} r={r} selected={selected === r.robotId} onSelect={() => setSelected(r.robotId)} delay={i * 80} />
            ))}
          </div>
        </div>
        <div className="space-y-6">
          <CommandPanel
            robots={snapshot.robots}
            selected={selected}
            onSelect={setSelected}
            disabled={estop}
            onSend={async (cmd) => {
              const res = await service.sendCommand(selected, cmd)
              const name = ROBOTS.find((r) => r.id === selected)!.name
              if (res.ok) toast(t('log.command_ack', { robot: name, command: tk(`commands.${cmd.kind}`) }))
              else toast(t('log.command_rejected', { robot: name, command: tk(`commands.${cmd.kind}`), reason: tk(`rejects.${res.reason}`) }), 'error')
            }}
          />
          <EventLog events={events} />
        </div>
      </div>
    </div>
  )
}

function LiveSkeleton({ label }: { label: string }) {
  return (
    <div aria-busy="true" aria-live="polite">
      <div className="mb-8 flex items-center gap-3 text-ink-2">
        <span className="relative inline-flex size-3">
          <span className="absolute inset-0 animate-ping rounded-full bg-accent opacity-70" />
          <span className="relative inline-flex size-3 rounded-full bg-accent" />
        </span>
        <span className="font-medium">{label}</span>
      </div>
      <div className="skeleton mb-6 h-20" />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_400px]">
        <div className="space-y-6">
          <div className="skeleton aspect-[5/3]" />
          <div className="grid gap-4 md:grid-cols-3">
            {[0, 1, 2].map((i) => <div key={i} className="skeleton h-48" />)}
          </div>
        </div>
        <div className="space-y-6">
          <div className="skeleton h-72" />
          <div className="skeleton h-96" />
        </div>
      </div>
    </div>
  )
}

function FloorMap({ robots, selected, onSelect }: { robots: RobotTelemetry[]; selected: RobotId; onSelect: (id: RobotId) => void }) {
  const { t, tk } = useI18n()
  return (
    <figure className="card animate-rise overflow-hidden" style={{ animationDelay: '120ms' }}>
      <figcaption className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3.5">
        <span className="flex items-center gap-2 font-semibold"><Icon name="map" className="size-5 text-ink-3" />{t('live.floorMap')}</span>
        <span className="flex flex-wrap items-center gap-4 text-xs text-ink-3">
          <span className="flex items-center gap-1.5"><svg width="18" height="6" aria-hidden="true"><line x1="0" y1="3" x2="18" y2="3" stroke="currentColor" strokeDasharray="4 3" strokeWidth="2" /></svg>{t('live.legendRoute')}</span>
          <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full border-2 border-current" />{t('live.legendWaypoint')}</span>
          <span className="flex items-center gap-1.5"><Icon name="bolt" className="size-3.5" />{t('live.legendDock')}</span>
        </span>
      </figcaption>
      <div className="relative bg-sunken">
        <svg viewBox={`0 0 ${MAP_W} ${MAP_H}`} className="block h-auto w-full" role="img" aria-label={t('live.floorMapDesc')}>
          <defs>
            <pattern id="grid" width="50" height="50" patternUnits="userSpaceOnUse">
              <path d="M50 0H0V50" fill="none" stroke="var(--line)" strokeWidth="1" />
            </pattern>
            <radialGradient id="stageGlow" cx="0.5" cy="0" r="0.9">
              <stop offset="0" stopColor="var(--accent)" stopOpacity="0.35" />
              <stop offset="1" stopColor="var(--accent)" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width={MAP_W} height={MAP_H} fill="url(#grid)" />
          {/* walls */}
          <path d="M20 20 H980 V580 H560 M440 580 H20 Z" fill="none" stroke="var(--line-strong)" strokeWidth="6" strokeLinejoin="round" />
          {/* zones */}
          <rect x="360" y="30" width="280" height="120" rx="14" fill="url(#stageGlow)" stroke="var(--accent)" strokeOpacity="0.6" strokeWidth="2" />
          <circle cx="300" cy="300" r="56" fill="var(--info-soft)" stroke="var(--info)" strokeOpacity="0.4" strokeWidth="2" />
          <circle cx="300" cy="300" r="26" fill="none" stroke="var(--info)" strokeOpacity="0.3" strokeWidth="2" />
          <rect x="700" y="360" width="250" height="140" rx="14" fill="var(--bg-raised)" stroke="var(--line-strong)" strokeDasharray="6 6" />
          {[0, 1, 2].map((i) => <circle key={i} cx={750 + i * 60} cy="460" r="14" fill="var(--bg-sunken)" stroke="var(--line-strong)" />)}
          <rect x="60" y="400" width="220" height="120" rx="14" fill="var(--bg-raised)" stroke="var(--line-strong)" strokeDasharray="6 6" />
          {[0, 1, 2, 3].map((i) => <rect key={i} x={80 + i * 50} y="490" width="30" height="16" rx="3" fill="var(--line)" />)}
          <rect x="730" y="175" width="60" height="50" rx="8" fill="var(--bg-raised)" stroke="var(--line-strong)" />

          {/* routes */}
          {ROBOTS.map((r) => {
            const pts = r.route.map((id) => waypointById(id)!).map((w) => `${w.x},${w.y}`).join(' ')
            const first = waypointById(r.route[0])!
            return (
              <polyline
                key={r.id}
                points={`${pts} ${first.x},${first.y}`}
                fill="none"
                stroke={ROBOT_COLOR[r.id]}
                strokeOpacity={selected === r.id ? 0.9 : 0.35}
                strokeWidth={selected === r.id ? 3.5 : 2.5}
                className="route-dash transition-[stroke-opacity,stroke-width] duration-300"
                strokeLinejoin="round"
              />
            )
          })}

          {/* waypoints */}
          {WAYPOINTS.map((w) => (
            <g key={w.id}>
              {w.kind === 'dock' ? (
                <g>
                  <rect x={w.x - 26} y={w.y - 26} width="52" height="52" rx="12" fill="var(--ok-soft)" stroke="var(--ok)" strokeOpacity="0.5" strokeWidth="2" />
                  <path d={`M${w.x + 2} ${w.y - 14} l-10 16 h8 l-2 12 10 -16 h-8z`} fill="var(--ok)" />
                </g>
              ) : (
                <circle cx={w.x} cy={w.y} r="9" fill="var(--bg-raised)" stroke="var(--ink-3)" strokeWidth="2.5" />
              )}
              <text
                x={w.x}
                y={w.kind === 'dock' ? w.y + 46 : w.y + (w.id === 'entrance' ? -18 : 30)}
                textAnchor="middle"
                className="fill-ink-2 font-sans text-[17px] font-semibold"
                style={{ paintOrder: 'stroke', stroke: 'var(--bg-sunken)', strokeWidth: 5 }}
              >
                {tk(`waypoints.${w.id}`)}
              </text>
            </g>
          ))}

          {/* robots */}
          {robots.map((r) => {
            const c = ROBOT_COLOR[r.robotId]
            const bad = r.status === 'error' || r.status === 'estop'
            const name = ROBOTS.find((x) => x.id === r.robotId)!.name
            return (
              <g
                key={r.robotId}
                style={{ transform: `translate(${r.position.x}px, ${r.position.y}px)`, transition: 'transform 1s linear' }}
                className="cursor-pointer"
                onClick={() => onSelect(r.robotId)}
                role="button"
                tabIndex={0}
                aria-label={`${name}: ${tk(`robotStatus.${r.status}`)}`}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(r.robotId) } }}
              >
                {(r.status === 'performing' || bad) && (
                  <circle r="22" fill="none" stroke={bad ? 'var(--bad)' : c} strokeWidth="3">
                    <animate attributeName="r" values="22;44" dur="1.4s" repeatCount="indefinite" />
                    <animate attributeName="opacity" values="0.8;0" dur="1.4s" repeatCount="indefinite" />
                  </circle>
                )}
                {selected === r.robotId && <circle r="32" fill={c} opacity="0.18" />}
                <g style={{ transform: `rotate(${r.heading}deg)`, transition: 'transform 0.6s ease' }}>
                  <path d="M24 0 L12 -9 L12 9 Z" fill={c} />
                </g>
                <circle r="20" fill={bad ? 'var(--bad)' : c} stroke="var(--bg-raised)" strokeWidth="4" />
                <text textAnchor="middle" dy="6" className="font-mono text-[16px] font-bold" fill="#ffffff">{name.split('-')[0][0]}{name.split('-')[1]}</text>
              </g>
            )
          })}
        </svg>
      </div>
    </figure>
  )
}

function BatteryBar({ value }: { value: number }) {
  const tone = value < 20 ? 'bg-bad' : value < 40 ? 'bg-warn' : 'bg-ok'
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-sunken" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(value)}>
      <div className={`h-full rounded-full transition-[width,background-color] duration-1000 ease-linear ${tone}`} style={{ width: `${value}%` }} />
    </div>
  )
}

function SignalBars({ value }: { value: number }) {
  const bars = value > 85 ? 4 : value > 70 ? 3 : value > 55 ? 2 : 1
  return (
    <span className="inline-flex items-end gap-0.5" aria-hidden="true">
      {[1, 2, 3, 4].map((b) => (
        <span key={b} className={`w-1 rounded-sm transition-colors duration-500 ${b <= bars ? (bars <= 1 ? 'bg-warn' : 'bg-ink') : 'bg-line'}`} style={{ height: 4 + b * 3 }} />
      ))}
    </span>
  )
}

function RobotCard({ r, selected, onSelect, delay }: { r: RobotTelemetry; selected: boolean; onSelect: () => void; delay: number }) {
  const { t, tk, num } = useI18n()
  const robot = ROBOTS.find((x) => x.id === r.robotId)!
  const cmd = r.currentCommand
  const cmdLabel = cmd
    ? `${tk(`commands.${cmd.kind}`)}${cmd.label ? ` · ${tk(cmd.kind === 'play_routine' ? `routines.${cmd.label}` : `waypoints.${cmd.label}`)}` : ''}`
    : t('live.noCommand')
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={`card animate-rise group w-full p-4 text-left transition-[transform,box-shadow,border-color] duration-300 hover:-translate-y-0.5 hover:shadow-lift ${selected ? 'border-accent ring-2 ring-accent/30' : ''} ${r.status === 'error' || r.status === 'estop' ? 'border-bad/50' : ''}`}
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex items-start gap-3">
        <div className="relative grid size-14 shrink-0 place-items-end overflow-hidden rounded-xl bg-stage">
          <span className="absolute inset-x-0 top-0 h-1" style={{ background: ROBOT_COLOR[r.robotId] }} />
          <RobotArt id={r.robotId} live={r.status === 'performing'} className="h-12 w-auto" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <p className="truncate font-semibold">{robot.name}</p>
            <Badge tone={STATUS_TONE[r.status]} dot pulse={r.status === 'performing' || r.status === 'moving'}>{tk(`robotStatus.${r.status}`)}</Badge>
          </div>
          <p className="mt-0.5 truncate text-xs text-ink-3">{robot.model}</p>
        </div>
      </div>
      {r.errorCode && (
        <p className="animate-fade mt-3 flex items-center gap-2 rounded-lg bg-bad-soft px-3 py-2 text-xs font-semibold text-bad">
          <Icon name="alert" className="size-4 shrink-0" />
          {t('live.fault', { code: r.errorCode })}: {tk(`faults.${r.errorCode}`)}
        </p>
      )}
      <dl className="mt-4 space-y-3 text-sm">
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <dt className="text-ink-3">{t('live.battery')}</dt>
            <dd className="font-mono font-semibold tabular-nums">{Math.round(r.battery)}%</dd>
          </div>
          <BatteryBar value={r.battery} />
        </div>
        <div className="flex items-center justify-between">
          <dt className="text-ink-3">{t('live.signal')}</dt>
          <dd className="flex items-center gap-2 font-mono font-semibold tabular-nums"><SignalBars value={r.signal} />{r.signal}%</dd>
        </div>
        <div className="flex items-center justify-between">
          <dt className="text-ink-3">{t('live.position')}</dt>
          <dd className="font-mono text-xs font-semibold tabular-nums">
            x {num(r.position.x / UNITS_PER_METRE, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} · y {num(r.position.y / UNITS_PER_METRE, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} m
          </dd>
        </div>
        <div className="border-t border-line pt-3">
          <dt className="text-xs text-ink-3">{t('live.command')}</dt>
          <dd className="mt-0.5 truncate font-medium">{cmdLabel}</dd>
        </div>
      </dl>
    </button>
  )
}

function CommandPanel({ robots, selected, onSelect, onSend, disabled }: { robots: RobotTelemetry[]; selected: RobotId; onSelect: (id: RobotId) => void; onSend: (cmd: { kind: CommandKind; waypointId?: string; routineId?: RoutineId }) => Promise<void>; disabled: boolean }) {
  const { t, tk } = useI18n()
  const [kind, setKind] = useState<CommandKind>('go_to_waypoint')
  const [waypoint, setWaypoint] = useState('stage')
  const [routine, setRoutine] = useState<RoutineId>('welcome_wave')
  const [sending, setSending] = useState(false)
  const current = robots.find((r) => r.robotId === selected)!
  const kinds: CommandKind[] = current.status === 'error' ? ['clear_fault', 'return_to_dock'] : ['go_to_waypoint', 'play_routine', 'return_to_dock', 'stop']
  const activeKind = kinds.includes(kind) ? kind : kinds[0]
  const icons: Record<CommandKind, string> = { go_to_waypoint: 'pin', play_routine: 'sparkles', return_to_dock: 'bolt', stop: 'stop', clear_fault: 'wrench' }

  return (
    <section className="card animate-rise p-5" style={{ animationDelay: '160ms' }} aria-labelledby="cmd-title">
      <h2 id="cmd-title" className="flex items-center gap-2 font-semibold"><Icon name="terminal" className="size-5 text-ink-3" />{t('live.commandPanel')}</h2>
      <form
        className="mt-4 space-y-4"
        onSubmit={async (e) => {
          e.preventDefault()
          setSending(true)
          try {
            await onSend({ kind: activeKind, waypointId: activeKind === 'go_to_waypoint' ? waypoint : undefined, routineId: activeKind === 'play_routine' ? routine : undefined })
          } finally {
            setSending(false)
          }
        }}
      >
        <div>
          <p className="mb-1.5 text-sm font-medium" id="cmd-robot">{t('live.commandRobot')}</p>
          <Segmented
            label={t('live.commandRobot')}
            value={selected}
            onChange={onSelect}
            options={ROBOTS.map((r) => ({ value: r.id, label: r.name }))}
          />
        </div>
        <fieldset>
          <legend className="mb-1.5 text-sm font-medium">{t('live.commandType')}</legend>
          <div className="grid grid-cols-2 gap-2">
            {kinds.map((k) => (
              <label key={k} className={`flex min-h-12 cursor-pointer items-center gap-2 rounded-xl border-2 px-3 text-sm font-semibold transition-all duration-200 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent ${activeKind === k ? 'border-accent bg-accent-soft/60' : 'border-line hover:border-line-strong'}`}>
                <input type="radio" name="cmd-kind" value={k} checked={activeKind === k} onChange={() => setKind(k)} className="sr-only" />
                <Icon name={icons[k]} className="size-4.5 shrink-0 text-ink-2" />
                <span className="leading-tight">{tk(`commands.${k}`)}</span>
              </label>
            ))}
          </div>
        </fieldset>
        {activeKind === 'go_to_waypoint' && (
          <label className="animate-fade block">
            <span className="mb-1.5 block text-sm font-medium">{t('live.waypoint')}</span>
            <span className="relative block">
              <select className="field appearance-none pr-10" value={waypoint} onChange={(e) => setWaypoint(e.target.value)}>
                {WAYPOINTS.map((w) => <option key={w.id} value={w.id}>{tk(`waypoints.${w.id}`)}</option>)}
              </select>
              <Icon name="chevronDown" className="pointer-events-none absolute right-3.5 top-1/2 size-5 -translate-y-1/2 text-ink-3" />
            </span>
          </label>
        )}
        {activeKind === 'play_routine' && (
          <label className="animate-fade block">
            <span className="mb-1.5 block text-sm font-medium">{t('live.routine')}</span>
            <span className="relative block">
              <select className="field appearance-none pr-10" value={routine} onChange={(e) => setRoutine(e.target.value as RoutineId)}>
                {ROUTINES.map((r) => <option key={r} value={r}>{tk(`routines.${r}`)}</option>)}
              </select>
              <Icon name="chevronDown" className="pointer-events-none absolute right-3.5 top-1/2 size-5 -translate-y-1/2 text-ink-3" />
            </span>
          </label>
        )}
        <Button type="submit" className="w-full" icon="arrowRight" loading={sending} disabled={disabled}>
          {sending ? t('live.sending') : t('live.send')}
        </Button>
      </form>
    </section>
  )
}

function EventLog({ events }: { events: ReturnType<typeof useFleet>['events'] }) {
  const { t, tk, time } = useI18n()
  const [filter, setFilter] = useState<'all' | 'alerts'>('all')
  const list = useMemo(() => (filter === 'all' ? events : events.filter((e) => e.level === 'warning' || e.level === 'error')).slice(0, 80), [events, filter])
  const dot = { info: 'bg-info', success: 'bg-ok', warning: 'bg-warn', error: 'bg-bad' }
  return (
    <section className="card animate-rise flex flex-col overflow-hidden" style={{ animationDelay: '220ms' }} aria-labelledby="log-title">
      <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3">
        <h2 id="log-title" className="flex items-center gap-2 font-semibold"><Icon name="clock" className="size-5 text-ink-3" />{t('live.log')}</h2>
        <Segmented size="sm" label={t('live.logFilter')} value={filter} onChange={setFilter} options={[{ value: 'all', label: t('live.logAll') }, { value: 'alerts', label: t('live.logAlerts') }]} />
      </div>
      {list.length === 0 ? (
        <p className="px-5 py-10 text-center text-sm text-ink-3">{t('live.logEmpty')}</p>
      ) : (
        <ol className="max-h-[26rem] divide-y divide-line overflow-y-auto" aria-live="polite" aria-relevant="additions">
          {list.map((e) => (
            <li key={e.id} className="animate-rise flex gap-3 px-5 py-2.5 text-sm" style={{ animationDuration: '0.4s' }}>
              <span className="mt-0.5 shrink-0 font-mono text-xs tabular-nums text-ink-3">{time(e.ts, true)}</span>
              <span className={`mt-1.5 size-2 shrink-0 rounded-full ${dot[e.level]}`} aria-hidden="true" />
              <span className={e.level === 'error' ? 'font-semibold text-bad' : e.level === 'warning' ? 'text-warn' : 'text-ink-2'}>{eventText(e, tk)}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}
