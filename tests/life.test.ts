import { describe, expect, it } from 'vitest'
import { adviseLoad, e1rm, exerciseHistory, habitStats, habitValues, nextPlan, weightTrend } from '../shared/body.ts'
import { fuelStats, serviceStatus } from '../shared/garage.ts'
import { bookForecast, quoteOfDay } from '../shared/mind.ts'
import { insights, links, todos, weekFacts } from '../shared/insights.ts'
import { DEFAULT_SETTINGS } from '../shared/entities.ts'
import { addDays } from '../shared/dates.ts'
import { data, row } from './helpers.ts'

const today = '2026-12-23' // quarta

describe('hábitos', () => {
  const h = row('habits', { name: 'Treino', source: 'workout', days: [1, 3, 5] })
  const session = (date: string) => row('workout_sessions', { name: 'A', date })
  it('treino registrado marca o hábito, folga não quebra a sequência e hoje pendente também não', () => {
    const v = habitValues(h, { habit_entries: [], activities: [], reading_sessions: [], workout_sessions: ['2026-12-16', '2026-12-18', '2026-12-21'].map(session) })
    expect(habitStats(h, v, today)).toMatchObject({ streak: 3, best: 3, rate30: 1 })
  })
  it('dia perdido zera', () => {
    const v = new Map([['2026-12-16', 1], ['2026-12-21', 1]])
    expect(habitStats(h, v, today)).toMatchObject({ streak: 1, best: 1 })
  })
  it('quantidade abaixo da meta não conta como feito', () => {
    const water = row('habits', { name: 'Água', kind: 'amount', target: 3 })
    expect(habitStats(water, new Map([['2026-12-22', 2]]), today).streak).toBe(0)
  })
})

describe('treino', () => {
  const ex = row('plan_exercises', { plan_id: 'p', name: 'Supino', muscle: 'Peito', sets: 3, reps: '8-10', load_kg: 50 })
  const make = (...days: [string, number, number[]][]) => {
    const sessions = days.map(([date]) => row('workout_sessions', { name: 'A', date }))
    const sets = days.flatMap(([, load_kg, reps], i) => reps.map((r, k) => row('workout_sets', { session_id: sessions[i].id, exercise_name: 'supino', set_no: k + 1, reps: r, load_kg })))
    return exerciseHistory('Supino', sessions, sets)
  }
  it('sobe carga quando fecha o topo, mantém no meio e reduz após duas falhas', () => {
    expect(adviseLoad(ex, [])).toMatchObject({ kind: 'first', load: 50 })
    expect(adviseLoad(ex, make(['2026-12-20', 60, [10, 10, 10]]))).toMatchObject({ kind: 'up', load: 62.5 })
    expect(adviseLoad(ex, make(['2026-12-20', 60, [10, 9, 8]]))).toMatchObject({ kind: 'keep', load: 60 })
    expect(adviseLoad(ex, make(['2026-12-18', 60, [8, 7, 6]], ['2026-12-20', 60, [7, 6, 6]]))).toMatchObject({ kind: 'down', load: 54 })
  })
  it('estima força máxima', () => expect(Math.round(e1rm(60, 10))).toBe(80))
  it('ficha do dia: agenda primeiro, rodízio depois', () => {
    const a = row('workout_plans', { id: 'a', name: 'A', position: 0 })
    const b = row('workout_plans', { id: 'b', name: 'B', position: 1 })
    const did = row('workout_sessions', { name: 'A', plan_id: 'a', date: '2026-12-21' })
    expect(nextPlan([a, b], [did], today)?.id).toBe('b')
    expect(nextPlan([a, { ...b, weekdays: [2] }], [did], today)).toBeNull()
    expect(nextPlan([{ ...a, weekdays: [3] }, b], [did], today)?.id).toBe('a')
    expect(nextPlan([a, b], [{ ...did, date: today }], today)).toBeNull()
  })
  it('tendência de peso', () => {
    const m = [0, 7, 14, 21].map((d) => row('measurements', { date: addDays(today, -d), weight_kg: 80 + d * 0.1 }))
    expect(weightTrend(m, today)?.perWeek).toBeCloseTo(-0.7)
    expect(weightTrend(m.slice(0, 2), today)?.perWeek).toBeNull()
  })
})

describe('mente', () => {
  it('prevê o fim do livro pelo ritmo real', () => {
    const b = row('books', { title: 'X', total_pages: 200, current_page: 100 })
    const s = [0, 9].map((d) => row('reading_sessions', { book_id: b.id, date: addDays(today, -d), pages: 50 }))
    expect(bookForecast(b, s, today)).toEqual({ left: 100, perDay: 10, finish: addDays(today, 10) })
  })
  it('destaque muda de um dia para o outro e passa por todos', () => {
    const q = Array.from({ length: 7 }, (_, i) => row('quotes', { text: `t${i}` }))
    expect(new Set(Array.from({ length: 7 }, (_, i) => quoteOfDay(q, addDays(today, i))!.id)).size).toBe(7)
    expect(quoteOfDay([], today)).toBeNull()
  })
})

describe('garagem', () => {
  const v = row('vehicles', { name: 'Moto', odometer: 10950 })
  const log = (o: object) => row('vehicle_logs', { vehicle_id: v.id, date: today, ...o })
  it('consumo é distância sobre litros, não sobre reais', () => {
    const f = fuelStats([log({ km: 10000, liters: 10, cost_cents: 6000 }), log({ km: 10300, liters: 10, cost_cents: 6000 }), log({ km: 10650, liters: 10, cost_cents: 6500 })])
    expect(f.kmPerLiter).toBe(32.5)
    expect(f.costPerKm).toBeCloseTo(12500 / 650)
  })
  it('avisa antes, depois e quando não sabe', () => {
    const p = row('service_plans', { vehicle_id: v.id, service: 'Troca de óleo', every_km: 1000, every_months: 6 })
    const at = (km: number, date = '2026-12-01') => serviceStatus(p, v, [log({ type: 'service', service: 'Troca de óleo', km, date })], today).state
    expect(at(10000)).toBe('soon')
    expect(at(9900)).toBe('late')
    expect(at(10700)).toBe('ok')
    expect(at(10700, '2026-05-01')).toBe('late')
    expect(serviceStatus(p, v, [], today).state).toBe('unknown')
  })
})

describe('cruzamentos', () => {
  it('lista de agora traz atrasado antes do resto', () => {
    const d = data({
      recurring: [row('recurring', { name: 'Luz', amount_cents: 10000, due_day: 20 }), row('recurring', { name: 'Net', amount_cents: 9000, due_day: 26 }), row('recurring', { name: 'Longe', amount_cents: 1, due_day: 31 })],
      books: [row('books', { title: 'X', status: 'reading' })],
    })
    expect(todos(d, DEFAULT_SETTINGS, today).map((t) => t.title)).toEqual(['Pagar Luz', 'Ler X', 'Pagar Net'])
  })
  it('só aponta relação com diferença consistente', () => {
    const days = Array.from({ length: 40 }, (_, i) => addDays(today, -i - 1))
    const make = (energy: (i: number) => number) => data({
      workout_sessions: days.filter((_, i) => i % 2 === 0).map((date) => row('workout_sessions', { name: 'A', date })),
      checkins: days.map((date, i) => row('checkins', { date, energy: energy(i) })),
    })
    expect(links(make((i) => (i % 2 === 0 ? 4 + (i % 4 ? 0 : 1) : 2 + (i % 3 ? 0 : 1))), today).map((l) => l.id)).toContain('link-gym-0')
    expect(links(make((i) => 3 + (i % 3 ? 0 : 1)), today)).toEqual([])
  })
  it('banco vazio não gera ruído', () => {
    expect(todos(data(), DEFAULT_SETTINGS, today)).toEqual([])
    expect(insights(data(), DEFAULT_SETTINGS, today)).toEqual([])
    expect(weekFacts(data(), '2026-12-21', today)).toEqual([])
  })
  it('semana em andamento compara com o mesmo trecho da anterior', () => {
    const t = (date: string, amount_cents: number) => row('transactions', { description: 'x', date, amount_cents })
    const f = weekFacts(data({ transactions: [t('2026-12-22', 5000), t('2026-12-15', 3000), t('2026-12-19', 90000)] }), '2026-12-21', today)
    expect(f[0]).toMatchObject({ label: 'Gasto do dia a dia', good: false })
    expect(f[0].change).toMatch(/^\+.*20,00$/)
  })
})
