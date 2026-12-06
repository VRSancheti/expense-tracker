// Locale helpers. Money is always whole paise (integer); dates are "YYYY-MM-DD" calendar dates.

export const APP_TIME_ZONE = 'Asia/Kolkata'

const inr = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

/** 12345600 → "₹1,23,456.00" */
export function formatINR(paise: number): string {
  return inr.format(paise / 100)
}

/**
 * Parse a rupee string typed by the user into whole paise without floating-point maths.
 * "1250" → 125000, "1,250.5" → 125050, "0.05" → 5. Returns null if it isn't a valid amount.
 */
export function rupeesToPaise(input: string): number | null {
  const s = input.replace(/[,\s₹]/g, '')
  const m = /^(\d{1,9})(?:\.(\d{0,2}))?$/.exec(s)
  if (!m) return null
  const rupees = Number(m[1])
  const paise = Number((m[2] ?? '').padEnd(2, '0'))
  return rupees * 100 + paise
}

/** 125050 → "1250.50" (for pre-filling the amount input). */
export function paiseToRupeesInput(paise: number): string {
  return `${Math.floor(paise / 100)}.${String(paise % 100).padStart(2, '0')}`
}

/** Today's calendar date in Asia/Kolkata, as "YYYY-MM-DD". */
export function todayIST(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: APP_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date())
}

function parseIsoDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d))
}

function toIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10)
}

/** "2026-12-05" → "05 Dec 2026" */
export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(parseIsoDate(iso))
}

/** ISO timestamp → "03 Dec 2026, 9:41 pm" in IST. */
export function formatDateTime(isoTimestamp: string): string {
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: APP_TIME_ZONE,
  }).format(new Date(isoTimestamp))
}

export function addDays(iso: string, days: number): string {
  const d = parseIsoDate(iso)
  d.setUTCDate(d.getUTCDate() + days)
  return toIsoDate(d)
}

/** First and last day of the month that `iso` is in, shifted by `offset` months. */
export function monthRange(iso: string, offset = 0): { from: string; to: string; label: string } {
  const d = parseIsoDate(iso)
  const first = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + offset, 1))
  const last = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0))
  const label = new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(first)
  return { from: toIsoDate(first), to: toIsoDate(last), label }
}

/** Date ↔ "YYYY-MM-DD" for the date picker (which works in local time). */
export function dateToIso(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function isoToDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}
