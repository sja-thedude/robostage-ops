import { useEffect, useRef, useState } from 'react'
import { useI18n, type MsgKey } from '../../i18n'
import { useFleet } from '../../state/fleet'
import { Icon } from '../../components/ui/Icon'
import { Button } from '../../components/ui/Button'
import { PageHeader } from './PageHeader'
import { UNITS_PER_METRE } from '../../data/seed'

const j = (o: unknown) => JSON.stringify(o, null, 2)

const ROUTE_REQ = j({
  venueId: 'dxb-hills-atrium',
  waypoints: [
    { id: 'stage', x: 10.0, y: 2.2, kind: 'stage' },
    { id: 'atrium', x: 10.0, y: 6.4, kind: 'zone' },
    { id: 'dockA', x: 1.8, y: 2.2, kind: 'dock' },
  ],
  routes: [{ id: 'nova-show', robotId: 'nova-1', loop: true, waypoints: ['entrance', 'atrium', 'stage', 'fountain'], dwellSec: { stage: 5, default: 2 } }],
})
const ROUTE_RES = j({ venueId: 'dxb-hills-atrium', version: 7, accepted: true, warnings: [] })

const CMD_REQ = j({ commandId: 'cmd_7f3a9c21', robotId: 'nova-1', kind: 'go_to_waypoint', waypointId: 'stage', issuedAt: '2026-12-10T17:04:12.381Z' })
const CMD_RES = j({ commandId: 'cmd_7f3a9c21', status: 'accepted', acceptedAt: '2026-12-10T17:04:12.702Z', etaSec: 9 })
const CMD_REJ = j({ commandId: 'cmd_51bd02e8', status: 'rejected', reason: 'battery', detail: { battery: 9, required: 12 } })
const CMD_KINDS = j([
  { kind: 'play_routine', routineId: 'dance_pop' },
  { kind: 'go_to_waypoint', waypointId: 'stage' },
  { kind: 'stop' },
  { kind: 'return_to_dock' },
])
const ESTOP_REQ = j({ scope: 'fleet', venueId: 'dxb-hills-atrium', operatorId: 'op_layla' })

const TEL = j({
  robotId: 'nova-1',
  ts: '2026-12-10T17:04:13.000Z',
  status: 'moving',
  battery: 82.4,
  position: { x: 9.6, y: 5.1, frame: 'venue' },
  headingDeg: -88,
  signal: 91,
  command: { commandId: 'cmd_7f3a9c21', kind: 'go_to_waypoint', waypointId: 'stage' },
  errors: [],
})

const TEL_FIELDS: [string, string, MsgKey][] = [
  ['robotId', 'string', 'api.p1'],
  ['status', 'idle | moving | performing | charging | error | estop', 'robotStatus.idle'],
  ['battery', 'number 0..100', 'live.battery'],
  ['position', '{ x, y } m', 'live.position'],
  ['signal', 'number 0..100', 'live.signal'],
  ['command', 'object | null', 'live.command'],
  ['errors', '{ code, since }[]', 'api.errors'],
]

const ERRORS = j([
  { code: 'E101', severity: 'warning', meaning: 'Obstacle in path, robot waits' },
  { code: 'E204', severity: 'error', meaning: 'Motor temperature high' },
  { code: 'E310', severity: 'error', meaning: 'Lidar view blocked' },
  { code: 'E402', severity: 'critical', meaning: 'Battery critically low, auto dock' },
])

function Code({ title, code, tone = 'default' }: { title: string; code: string; tone?: 'default' | 'ok' | 'bad' }) {
  const { t } = useI18n()
  const [copied, setCopied] = useState(false)
  const dot = tone === 'ok' ? 'bg-ok' : tone === 'bad' ? 'bg-bad' : 'bg-accent'
  return (
    <div className="group overflow-hidden rounded-2xl border border-white/10 bg-[#0e0d16] text-[#e8e4dc] shadow-card">
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-2">
        <span className="flex items-center gap-2 font-mono text-xs text-white/60"><span className={`size-2 rounded-full ${dot}`} />{title}</span>
        <button
          type="button"
          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2 text-xs text-white/60 transition hover:bg-white/10 hover:text-white"
          onClick={() => { navigator.clipboard?.writeText(code).catch(() => {}); setCopied(true); setTimeout(() => setCopied(false), 1600) }}
        >
          <Icon name={copied ? 'check' : 'copy'} className="size-3.5" />
          {copied ? t('api.copied') : t('api.copy')}
        </button>
      </div>
      <pre className="overflow-x-auto p-4 font-mono text-[12.5px] leading-relaxed"><code>{highlight(code)}</code></pre>
    </div>
  )
}

/** Tiny JSON highlighter: keys, strings, numbers. */
function highlight(src: string) {
  const parts = src.split(/("(?:\\.|[^"\\])*"(?:\s*:)?|-?\b\d+(?:\.\d+)?\b|\btrue\b|\bfalse\b|\bnull\b)/g)
  return parts.map((p, i) => {
    if (/^".*":$/.test(p.replace(/\s/g, ''))) return <span key={i} className="text-[#a493ff]">{p}</span>
    if (p.startsWith('"')) return <span key={i} className="text-[#ffc65c]">{p}</span>
    if (/^-?\d/.test(p)) return <span key={i} className="text-[#4ade9b]">{p}</span>
    if (/^(true|false|null)$/.test(p)) return <span key={i} className="text-[#ff9aa6]">{p}</span>
    return p
  })
}

function Endpoint({ method, path }: { method: string; path: string }) {
  const color = method === 'GET' ? 'bg-info-soft text-info' : method === 'SSE' ? 'bg-ok-soft text-ok' : 'bg-accent-soft text-accent-ink'
  return (
    <p className="mt-4 flex flex-wrap items-center gap-2 font-mono text-sm">
      <span className={`rounded-md px-2 py-0.5 text-xs font-bold ${color}`}>{method}</span>
      <span className="font-semibold">{path}</span>
    </p>
  )
}

function Section({ id, n, title, text, children }: { id: string; n: string; title: string; text: string; children: React.ReactNode }) {
  return (
    <section id={id} className="animate-rise scroll-mt-40 border-t border-line pt-10">
      <p className="font-mono text-xs font-semibold text-accent-ink">{n}</p>
      <h2 className="mt-1 text-2xl font-semibold">{title}</h2>
      <p className="mt-2 max-w-2xl text-ink-2">{text}</p>
      {children}
    </section>
  )
}

function Stream() {
  const { t } = useI18n()
  const { snapshot, events, conn } = useFleet()
  const [paused, setPaused] = useState(false)
  const [lines, setLines] = useState<string[]>([])
  const lastEvt = useRef<string | null>(null)

  useEffect(() => {
    if (paused || !snapshot) return
    const ts = new Date().toISOString()
    const robot = snapshot.robots[Math.floor((Date.now() / 1000) % snapshot.robots.length)]
    const tel = `event: telemetry\ndata: ${JSON.stringify({ robotId: robot.robotId, ts, status: robot.status, battery: Math.round(robot.battery * 10) / 10, position: { x: Math.round((robot.position.x / UNITS_PER_METRE) * 10) / 10, y: Math.round((robot.position.y / UNITS_PER_METRE) * 10) / 10 }, signal: robot.signal })}`
    const add = [tel]
    const e = events[0]
    if (e && e.id !== lastEvt.current) {
      lastEvt.current = e.id
      add.unshift(`event: ${e.type}\ndata: ${JSON.stringify({ robotId: e.robotId, ts: new Date(e.ts).toISOString(), ...e.data })}`)
    }
    setLines((l) => [...add, ...l].slice(0, 40))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [snapshot])

  return (
    <div className="mt-6 overflow-hidden rounded-2xl border border-white/10 bg-[#0e0d16] shadow-card">
      <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-2.5">
        <span className="flex items-center gap-2 font-mono text-xs text-white/70">
          <span className="relative inline-flex size-2">
            {!paused && conn === 'connected' && <span className="absolute inset-0 animate-ping rounded-full bg-[#4ade9b] opacity-70" />}
            <span className={`relative inline-flex size-2 rounded-full ${paused ? 'bg-white/40' : 'bg-[#4ade9b]'}`} />
          </span>
          GET /v1/venues/dxb-hills-atrium/events
        </span>
        <Button variant="stage" size="sm" icon={paused ? 'play' : 'pause'} onClick={() => setPaused((p) => !p)}>{paused ? t('api.resume') : t('api.pause')}</Button>
      </div>
      <ol className="h-80 overflow-y-auto p-4 font-mono text-[12px] leading-relaxed" aria-live="off">
        {lines.length === 0 && <li className="text-white/40">{t('live.connecting')}…</li>}
        {lines.map((l, i) => {
          const [ev, data] = l.split('\n')
          const alert = /fault|estop|rejected|battery_low/.test(ev)
          return (
            <li key={lines.length - i + l.slice(-12)} className="animate-fade mb-2 border-b border-white/5 pb-2">
              <span className={alert ? 'text-[#ff9aa6]' : ev.includes('telemetry') ? 'text-[#a493ff]' : 'text-[#4ade9b]'}>{ev}</span>
              <br />
              <span className="break-all text-[#e8e4dc]/80">{data}</span>
            </li>
          )
        })}
      </ol>
    </div>
  )
}

export default function RobotApi() {
  const { t, tk } = useI18n()
  const toc = [
    ['routes', t('api.routes')],
    ['commands', t('api.commands')],
    ['telemetry', t('api.telemetry')],
    ['errors', t('api.errors')],
    ['stream', t('api.stream')],
  ]
  return (
    <div className="grid gap-10 lg:grid-cols-[220px_minmax(0,1fr)]">
      <nav aria-label={t('api.title')} className="hidden lg:block">
        <ul className="sticky top-36 space-y-1 border-l border-line">
          {toc.map(([id, label]) => (
            <li key={id}>
              <a href={`#${id}`} className="-ml-px block border-l-2 border-transparent py-1.5 pl-4 text-sm text-ink-2 transition hover:border-accent hover:text-ink">{label}</a>
            </li>
          ))}
        </ul>
      </nav>
      <div className="min-w-0 space-y-10">
        <div>
          <p className="eyebrow animate-rise">{t('api.eyebrow')}</p>
          <PageHeader title={t('api.title')} subtitle={t('api.subtitle')} />
          <div className="card animate-rise p-6">
            <h2 className="font-semibold">{t('api.principles')}</h2>
            <ol className="mt-4 grid gap-3 sm:grid-cols-2">
              {(['p1', 'p2', 'p3', 'p4', 'p5'] as const).map((k, i) => (
                <li key={k} className="flex gap-3 text-sm">
                  <span className="grid size-6 shrink-0 place-items-center rounded-full bg-accent-soft font-mono text-xs font-bold text-accent-ink">{i + 1}</span>
                  <span className="text-ink-2">{t(`api.${k}`)}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>

        <Section id="routes" n="01" title={t('api.routes')} text={t('api.routesText')}>
          <Endpoint method="PUT" path="/v1/venues/{venueId}/map" />
          <div className="mt-4 grid gap-4 xl:grid-cols-2">
            <Code title={t('api.request')} code={ROUTE_REQ} />
            <Code title={t('api.response')} code={ROUTE_RES} tone="ok" />
          </div>
        </Section>

        <Section id="commands" n="02" title={t('api.commands')} text={t('api.commandsText')}>
          <Endpoint method="POST" path="/v1/robots/{robotId}/commands" />
          <div className="mt-4 grid gap-4 xl:grid-cols-2">
            <Code title={t('api.request')} code={CMD_REQ} />
            <div className="space-y-4">
              <Code title={`${t('api.response')} · 202`} code={CMD_RES} tone="ok" />
              <Code title={`${t('api.response')} · 409`} code={CMD_REJ} tone="bad" />
            </div>
          </div>
          <div className="mt-4 grid gap-4 xl:grid-cols-2">
            <Code title="kind" code={CMD_KINDS} />
            <div>
              <Endpoint method="POST" path="/v1/venues/{venueId}/estop" />
              <div className="mt-4"><Code title={t('live.estop')} code={ESTOP_REQ} tone="bad" /></div>
            </div>
          </div>
        </Section>

        <Section id="telemetry" n="03" title={t('api.telemetry')} text={t('api.telemetryText')}>
          <Endpoint method="GET" path="/v1/robots/{robotId}/telemetry" />
          <div className="mt-4 grid gap-4 xl:grid-cols-2">
            <Code title={t('api.response')} code={TEL} tone="ok" />
            <div className="card overflow-hidden">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-line bg-sunken/60 text-xs uppercase tracking-wider text-ink-3">
                  <tr><th scope="col" className="px-4 py-2.5">{t('api.field')}</th><th scope="col" className="px-4 py-2.5">{t('api.type')}</th><th scope="col" className="px-4 py-2.5">{t('api.meaning')}</th></tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {TEL_FIELDS.map(([f, ty, k]) => (
                    <tr key={f}>
                      <td className="px-4 py-2.5 font-mono text-xs font-semibold">{f}</td>
                      <td className="px-4 py-2.5 font-mono text-xs text-ink-2">{ty}</td>
                      <td className="px-4 py-2.5 text-ink-2">{f === 'status' ? (['idle', 'moving', 'performing', 'charging', 'error', 'estop'] as const).map((s) => tk(`robotStatus.${s}`)).join(', ') : f === 'robotId' ? 'ID' : t(k)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </Section>

        <Section id="errors" n="04" title={t('api.errors')} text={t('api.errorsText')}>
          <div className="mt-4 grid gap-4 xl:grid-cols-2">
            <Code title="errors" code={ERRORS} tone="bad" />
            <ul className="card divide-y divide-line">
              {(['E101', 'E204', 'E310', 'E402'] as const).map((c) => (
                <li key={c} className="flex items-center gap-3 px-4 py-3 text-sm">
                  <span className="rounded-md bg-bad-soft px-2 py-0.5 font-mono text-xs font-bold text-bad">{c}</span>
                  <span className="text-ink-2">{tk(`faults.${c}`)}</span>
                </li>
              ))}
              {(['estop', 'fault', 'battery', 'busy'] as const).map((r) => (
                <li key={r} className="flex items-center gap-3 px-4 py-3 text-sm">
                  <span className="rounded-md bg-warn-soft px-2 py-0.5 font-mono text-xs font-bold text-warn">{r}</span>
                  <span className="text-ink-2 first-letter:uppercase">{tk(`rejects.${r}`)}</span>
                </li>
              ))}
            </ul>
          </div>
        </Section>

        <Section id="stream" n="05" title={t('api.stream')} text={t('api.streamText')}>
          <Endpoint method="SSE" path="/v1/venues/{venueId}/events" />
          <Stream />
        </Section>

        <section className="card animate-rise p-6">
          <h2 className="flex items-center gap-2 font-semibold"><Icon name="info" className="size-5 text-accent-ink" />{t('api.open')}</h2>
          <ul className="mt-4 space-y-2.5 text-ink-2">
            {(['q1', 'q2', 'q3'] as const).map((q) => <li key={q} className="flex gap-3"><span className="text-accent-ink">?</span>{t(`api.${q}`)}</li>)}
          </ul>
        </section>
      </div>
    </div>
  )
}
