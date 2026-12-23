/** Datas são sempre strings locais 'AAAA-MM-DD'. Nunca passam por UTC, então não "pulam" de dia à noite. */
export type ISODate = string
export type Month = string

const pad = (n: number) => String(n).padStart(2, '0')

export const toISO = (d: Date): ISODate => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const todayISO = () => toISO(new Date())

const utc = (iso: ISODate) => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10))
const fromUTC = (ms: number) => new Date(ms).toISOString().slice(0, 10)
const DAY = 86_400_000

export const isISODate = (s: unknown): s is ISODate =>
  typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && fromUTC(utc(s)) === s

export const addDays = (iso: ISODate, n: number): ISODate => fromUTC(utc(iso) + n * DAY)
/** Dias de a até b (positivo quando b é depois). */
export const diffDays = (a: ISODate, b: ISODate) => Math.round((utc(b) - utc(a)) / DAY)
/** 0 = domingo … 6 = sábado */
export const weekday = (iso: ISODate) => new Date(utc(iso)).getUTCDay()
export const startOfWeek = (iso: ISODate): ISODate => addDays(iso, -((weekday(iso) + 6) % 7))

export const monthOf = (iso: ISODate): Month => iso.slice(0, 7)
export const daysInMonth = (m: Month) => new Date(Date.UTC(+m.slice(0, 4), +m.slice(5, 7), 0)).getUTCDate()
export const addMonths = (m: Month, n: number): Month => {
  const total = +m.slice(0, 4) * 12 + (+m.slice(5, 7) - 1) + n
  return `${Math.floor(total / 12)}-${pad((total % 12) + 1)}`
}
/** Dia dentro do mês, encaixando 31 em meses mais curtos. */
export const dayInMonth = (m: Month, day: number): ISODate => `${m}-${pad(Math.min(Math.max(day, 1), daysInMonth(m)))}`
export const addMonthsToDate = (iso: ISODate, n: number): ISODate => dayInMonth(addMonths(monthOf(iso), n), +iso.slice(8, 10))
export const rangeDays = (from: ISODate, to: ISODate): ISODate[] =>
  Array.from({ length: Math.max(0, diffDays(from, to) + 1) }, (_, i) => addDays(from, i))

export const WEEKDAYS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado']
export const WEEKDAYS_SHORT = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb']

const fmt = (iso: ISODate, o: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('pt-BR', { ...o, timeZone: 'UTC' }).format(new Date(utc(iso)))

export const formatDay = (iso: ISODate) => fmt(iso, { day: 'numeric', month: 'long' })
export const formatShort = (iso: ISODate) => fmt(iso, { day: '2-digit', month: '2-digit' })
export const formatFull = (iso: ISODate) => fmt(iso, { day: '2-digit', month: '2-digit', year: 'numeric' })
export const formatMonth = (m: Month) => fmt(`${m}-01`, { month: 'long', year: 'numeric' })
export const formatMonthShort = (m: Month) => fmt(`${m}-01`, { month: 'short' }).replace('.', '')

export function relativeDay(iso: ISODate, today: ISODate): string {
  const d = diffDays(today, iso)
  if (d === 0) return 'hoje'
  if (d === -1) return 'ontem'
  if (d === 1) return 'amanhã'
  if (d < 0) return `há ${-d} dias`
  return `em ${d} dias`
}
