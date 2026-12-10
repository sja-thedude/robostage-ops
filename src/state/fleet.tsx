import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { TelemetryEvent } from '../models'
import { createRobotService, type FleetSnapshot, type RobotService } from '../services'

type ConnState = 'connecting' | 'connected' | 'error'

interface FleetValue {
  service: RobotService
  conn: ConnState
  snapshot: FleetSnapshot | null
  events: TelemetryEvent[]
  retry: () => void
}

const FleetContext = createContext<FleetValue | null>(null)
const MAX_EVENTS = 250

export function FleetProvider({ children }: { children: ReactNode }) {
  const serviceRef = useRef<RobotService | null>(null)
  if (!serviceRef.current) serviceRef.current = createRobotService()
  const service = serviceRef.current
  const [conn, setConn] = useState<ConnState>('connecting')
  const [snapshot, setSnapshot] = useState<FleetSnapshot | null>(null)
  const [events, setEvents] = useState<TelemetryEvent[]>([])
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const offSnap = service.onSnapshot(setSnapshot)
    const offEvt = service.onEvent((e) => setEvents((list) => [e, ...list].slice(0, MAX_EVENTS)))
    let alive = true
    setConn('connecting')
    service
      .connect()
      .then((s) => { if (alive) { setSnapshot(s); setConn('connected') } })
      .catch(() => { if (alive) setConn('error') })
    return () => {
      alive = false
      offSnap()
      offEvt()
    }
  }, [service, attempt])

  useEffect(() => () => service.disconnect(), [service])

  const retry = useCallback(() => setAttempt((a) => a + 1), [])
  const value = useMemo(() => ({ service, conn, snapshot, events, retry }), [service, conn, snapshot, events, retry])
  return <FleetContext.Provider value={value}>{children}</FleetContext.Provider>
}

export function useFleet() {
  const ctx = useContext(FleetContext)
  if (!ctx) throw new Error('useFleet must be used inside FleetProvider')
  return ctx
}
