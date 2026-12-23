import type { Row } from './entities.ts'
import { addDays, addMonthsToDate, diffDays, type ISODate } from './dates.ts'
import { normalize, sum } from './numbers.ts'

type Vehicle = Row<'vehicles'>
type Log = Row<'vehicle_logs'>
type Plan = Row<'service_plans'>

const byKm = (logs: Log[]) => logs.filter((l) => l.km !== null).sort((a, b) => a.km! - b.km! || a.date.localeCompare(b.date))

/**
 * Consumo em km/L: distância entre abastecimentos dividida pelos litros que a repuseram.
 * O primeiro abastecimento só marca o ponto de partida.
 */
export function fuelStats(logs: Log[]): { kmPerLiter: number | null; costPerKm: number | null; points: { date: ISODate; kmPerLiter: number }[] } {
  const fills = byKm(logs.filter((l) => l.type === 'fuel'))
  const points: { date: ISODate; kmPerLiter: number }[] = []
  let km = 0
  let liters = 0
  for (let i = 1; i < fills.length; i++) {
    const d = fills[i].km! - fills[i - 1].km!
    const l = fills[i].liters
    if (d <= 0 || !l) continue
    km += d
    liters += l
    points.push({ date: fills[i].date, kmPerLiter: d / l })
  }
  const withKm = byKm(logs)
  const dist = withKm.length > 1 ? withKm.at(-1)!.km! - withKm[0].km! : 0
  const firstDate = withKm[0]?.date
  const cost = sum(logs.filter((l) => firstDate && l.date >= firstDate && l !== withKm[0]).map((l) => l.cost_cents ?? 0))
  return { kmPerLiter: liters ? km / liters : null, costPerKm: dist >= 100 && cost ? cost / dist : null, points }
}

export function kmPerDay(logs: Log[], today: ISODate): number | null {
  const pts = byKm(logs).filter((l) => l.date >= addDays(today, -180))
  if (pts.length < 2) return null
  const days = diffDays(pts[0].date, pts.at(-1)!.date)
  return days >= 7 ? (pts.at(-1)!.km! - pts[0].km!) / days : null
}

export interface ServiceStatus {
  plan: Plan
  last: Log | null
  kmLeft: number | null
  dueDate: ISODate | null
  state: 'late' | 'soon' | 'ok' | 'unknown'
}

/** O que vencer primeiro: quilometragem (projetada pelo seu ritmo de uso) ou tempo. */
export function serviceStatus(plan: Plan, vehicle: Vehicle, logs: Log[], today: ISODate): ServiceStatus {
  const mine = logs.filter((l) => l.vehicle_id === vehicle.id)
  const key = normalize(plan.service)
  const last = mine.filter((l) => l.type === 'service' && l.service && normalize(l.service).includes(key)).sort((a, b) => b.date.localeCompare(a.date))[0] ?? null
  if (!last) return { plan, last, kmLeft: null, dueDate: null, state: 'unknown' }
  const kmLeft = plan.every_km && last.km !== null ? last.km + plan.every_km - vehicle.odometer : null
  const rate = kmPerDay(mine, today)
  const dates: ISODate[] = []
  if (plan.every_months) dates.push(addMonthsToDate(last.date, plan.every_months))
  if (kmLeft !== null && kmLeft <= 0) dates.push(today)
  else if (kmLeft !== null && rate && rate > 0 && kmLeft / rate < 3650) dates.push(addDays(today, Math.round(kmLeft / rate)))
  const dueDate = dates.sort()[0] ?? null
  const late = (kmLeft !== null && kmLeft <= 0) || (dueDate !== null && dueDate < today)
  const soon = (kmLeft !== null && plan.every_km && kmLeft <= Math.min(500, plan.every_km * 0.15)) || (dueDate !== null && diffDays(today, dueDate) <= 15)
  return { plan, last, kmLeft, dueDate, state: late ? 'late' : soon ? 'soon' : 'ok' }
}
