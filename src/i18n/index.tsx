import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import en from './en'
import ru from './ru'
import { selectPlural, type PluralForms } from './plural'
import type { Currency } from '../models'
import { convertFromAed } from '../lib/pricing'
import { storage } from '../lib/storage'

export type Messages = typeof en
export type Locale = 'en' | 'ru'

type Join<P extends string, K extends string> = P extends '' ? K : `${P}.${K}`

/** Dot paths to every string leaf in the dictionary. */
export type MsgKey<T = Messages, P extends string = ''> = {
  [K in keyof T & string]: T[K] extends string
    ? Join<P, K>
    : T[K] extends PluralForms
      ? never
      : MsgKey<T[K], Join<P, K>>
}[keyof T & string]

/** Dot paths to every plural entry. */
export type PluralKey = `units.${keyof Messages['units'] & string}`

const dictionaries: Record<Locale, Messages> = { en, ru }
const intlLocale: Record<Locale, string> = { en: 'en-GB', ru: 'ru-RU' }

type Params = Record<string, string | number>

function lookup(dict: Messages, key: string): unknown {
  return key.split('.').reduce<unknown>((o, k) => (o && typeof o === 'object' ? (o as Record<string, unknown>)[k] : undefined), dict)
}

function interpolate(s: string, params?: Params) {
  if (!params) return s
  return s.replace(/\{(\w+)\}/g, (_, k) => (params[k] !== undefined ? String(params[k]) : `{${k}}`))
}

/** Translate outside React (tests, CSV export). Falls back to English, then to the key. */
export function translate(locale: Locale, key: string, params?: Params): string {
  const v = lookup(dictionaries[locale], key) ?? lookup(en, key)
  return typeof v === 'string' ? interpolate(v, params) : key
}

export function plural(locale: Locale, key: PluralKey, count: number): string {
  const forms = (lookup(dictionaries[locale], key) ?? lookup(en, key)) as PluralForms
  return selectPlural(intlLocale[locale], count, forms)
}

function initialLocale(): Locale {
  try {
    const q = new URLSearchParams(window.location.search).get('lang')
    if (q === 'ru' || q === 'en') return q
  } catch { /* ignore */ }
  const saved = storage.get('rso.lang')
  if (saved === 'ru' || saved === 'en') return saved
  try {
    if (navigator.language?.toLowerCase().startsWith('ru')) return 'ru'
  } catch { /* ignore */ }
  return 'en'
}

function initialCurrency(): Currency {
  const saved = storage.get('rso.currency')
  return saved === 'USD' ? 'USD' : 'AED'
}

interface I18nValue {
  locale: Locale
  intl: string
  setLocale: (l: Locale) => void
  currency: Currency
  setCurrency: (c: Currency) => void
  t: (key: MsgKey, params?: Params) => string
  /** For keys built at runtime, like `robotStatus.${status}`. */
  tk: (key: string, params?: Params) => string
  tp: (key: PluralKey, count: number) => string
  money: (aed: number, opts?: { currency?: Currency; cents?: boolean }) => string
  num: (n: number, opts?: Intl.NumberFormatOptions) => string
  pct: (ratio: number) => string
  date: (d: string | number | Date, opts?: Intl.DateTimeFormatOptions) => string
  time: (d: string | number | Date, seconds?: boolean) => string
  dateTime: (d: string | number | Date) => string
  month: (d: string | number | Date) => string
}

const I18nContext = createContext<I18nValue | null>(null)

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(initialLocale)
  const [currency, setCurrencyState] = useState<Currency>(initialCurrency)

  const setLocale = useCallback((l: Locale) => {
    setLocaleState(l)
    storage.set('rso.lang', l)
    try {
      const url = new URL(window.location.href)
      if (url.searchParams.has('lang')) {
        url.searchParams.set('lang', l)
        window.history.replaceState(window.history.state, '', url)
      }
    } catch { /* ignore */ }
  }, [])

  const setCurrency = useCallback((c: Currency) => {
    setCurrencyState(c)
    storage.set('rso.currency', c)
  }, [])

  useEffect(() => {
    document.documentElement.lang = locale
    storage.set('rso.lang', locale)
  }, [locale])

  const value = useMemo<I18nValue>(() => {
    const intl = intlLocale[locale]
    const toDate = (d: string | number | Date) => (d instanceof Date ? d : new Date(d))
    const nf = new Intl.NumberFormat(intl)
    return {
      locale,
      intl,
      setLocale,
      currency,
      setCurrency,
      t: (key, params) => translate(locale, key, params),
      tk: (key, params) => translate(locale, key, params),
      tp: (key, count) => plural(locale, key, count),
      money: (aed, opts) => {
        const cur = opts?.currency ?? currency
        return new Intl.NumberFormat(intl, {
          style: 'currency',
          currency: cur,
          currencyDisplay: cur === 'USD' ? 'narrowSymbol' : 'code',
          maximumFractionDigits: opts?.cents ? 2 : 0,
          minimumFractionDigits: opts?.cents ? 2 : 0,
        }).format(convertFromAed(aed, cur))
      },
      num: (n, opts) => (opts ? new Intl.NumberFormat(intl, opts).format(n) : nf.format(n)),
      pct: (ratio) => new Intl.NumberFormat(intl, { style: 'percent', maximumFractionDigits: 0 }).format(ratio),
      date: (d, opts) =>
        new Intl.DateTimeFormat(intl, opts ?? { day: 'numeric', month: 'short', year: 'numeric' }).format(toDate(d)),
      time: (d, seconds) =>
        new Intl.DateTimeFormat(intl, { hour: '2-digit', minute: '2-digit', second: seconds ? '2-digit' : undefined, hour12: false }).format(toDate(d)),
      dateTime: (d) =>
        new Intl.DateTimeFormat(intl, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false }).format(toDate(d)),
      month: (d) => new Intl.DateTimeFormat(intl, { month: 'short' }).format(toDate(d)),
    }
  }, [locale, currency, setLocale, setCurrency])

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n() {
  const ctx = useContext(I18nContext)
  if (!ctx) throw new Error('useI18n must be used inside I18nProvider')
  return ctx
}
