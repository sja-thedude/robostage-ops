import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Booking, Invoice, Rental } from '../models'
import { seedBookings, seedInvoices, seedRentals } from '../data/seed'
import { storage } from '../lib/storage'

const KEY = 'rso.data.v1'

interface Data {
  bookings: Booking[]
  rentals: Rental[]
  invoices: Invoice[]
  seededOn: string
}

function freshData(): Data {
  return { bookings: seedBookings(), rentals: seedRentals(), invoices: seedInvoices(), seededOn: new Date().toDateString() }
}

function load(): Data {
  const saved = storage.getJSON<Data>(KEY)
  // Re-seed daily so relative dates (overdue, upcoming) stay meaningful.
  if (saved && saved.seededOn === new Date().toDateString() && Array.isArray(saved.bookings)) return saved
  return freshData()
}

interface StoreValue extends Data {
  ready: boolean
  upsertBooking: (b: Booking) => void
  setBookingStatus: (id: string, status: Booking['status']) => void
  markReturned: (id: string) => void
  markInvoicePaid: (id: string) => Promise<void>
  resetData: () => void
}

const StoreContext = createContext<StoreValue | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<Data>(load)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    // Mimic a network fetch so loading states are real and visible.
    const t = setTimeout(() => setReady(true), 650)
    return () => clearTimeout(t)
  }, [])

  useEffect(() => {
    storage.setJSON(KEY, data)
  }, [data])

  const upsertBooking = useCallback((b: Booking) => {
    setData((d) => {
      const exists = d.bookings.some((x) => x.id === b.id)
      return { ...d, bookings: exists ? d.bookings.map((x) => (x.id === b.id ? b : x)) : [b, ...d.bookings] }
    })
  }, [])

  const setBookingStatus = useCallback((id: string, status: Booking['status']) => {
    setData((d) => ({ ...d, bookings: d.bookings.map((b) => (b.id === id ? { ...b, status } : b)) }))
  }, [])

  const markReturned = useCallback((id: string) => {
    setData((d) => ({
      ...d,
      rentals: d.rentals.map((r) => (r.id === id ? { ...r, state: 'returned', returnedDate: new Date().toISOString() } : r)),
    }))
  }, [])

  const markInvoicePaid = useCallback(async (id: string) => {
    await new Promise((r) => setTimeout(r, 900))
    setData((d) => ({
      ...d,
      invoices: d.invoices.map((i) => (i.id === id ? { ...i, status: 'paid', depositPaid: true, paidAt: new Date().toISOString() } : i)),
    }))
  }, [])

  const resetData = useCallback(() => setData(freshData()), [])

  const value = useMemo(
    () => ({ ...data, ready, upsertBooking, setBookingStatus, markReturned, markInvoicePaid, resetData }),
    [data, ready, upsertBooking, setBookingStatus, markReturned, markInvoicePaid, resetData],
  )
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore() {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useStore must be used inside StoreProvider')
  return ctx
}
