import type { LocalDate } from './types'

export const TIME_ZONE = 'Europe/Amsterdam'

const formatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

/** De lokale datum in Amsterdam voor een moment. Nooit via UTC. */
export function localDate(moment: Date = new Date()): LocalDate {
  const parts = formatter.formatToParts(moment)
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? ''
  return `${get('year')}-${get('month')}-${get('day')}`
}

function parse(date: LocalDate): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date)
  if (!match) throw new Error(`Ongeldige datum: ${date}`)
  return Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
}

function format(dayStamp: number): LocalDate {
  const d = new Date(dayStamp)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`
}

const DAY_MS = 24 * 60 * 60 * 1000

/** Kalenderrekenen op datums zonder tijd. */
export function addDays(date: LocalDate, days: number): LocalDate {
  return format(parse(date) + days * DAY_MS)
}

/** Aantal dagen van `from` naar `to`. Positief als `to` later is. */
export function daysBetween(from: LocalDate, to: LocalDate): number {
  return Math.round((parse(to) - parse(from)) / DAY_MS)
}
