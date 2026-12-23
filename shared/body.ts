import type { Data, Row } from './entities.ts'
import { addDays, diffDays, startOfWeek, weekday, type ISODate } from './dates.ts'
import { mean, normalize, sum, num } from './numbers.ts'

export type Habit = Row<'habits'>
type HabitData = Pick<Data, 'habit_entries' | 'workout_sessions' | 'activities' | 'reading_sessions'>

/** Valor de cada hábito por dia. Treino, pedal e leitura contam sozinhos quando você os registra. */
export function habitValues(habit: Habit, data: HabitData): Map<ISODate, number> {
  const map = new Map<ISODate, number>()
  for (const e of data.habit_entries) if (e.habit_id === habit.id) map.set(e.date, e.value)
  const derived = habit.source === 'workout' ? data.workout_sessions : habit.source === 'activity' ? data.activities : habit.source === 'reading' ? data.reading_sessions : []
  for (const d of derived) if ((map.get(d.date) ?? 0) < habit.target) map.set(d.date, habit.target)
  return map
}

export const isScheduled = (h: Habit, date: ISODate) => h.days.includes(weekday(date))
export const isDone = (h: Habit, value: number | undefined) => (value ?? 0) > 0 && (value ?? 0) >= h.target - 1e-9

export interface HabitStats { streak: number; best: number; rate30: number | null; firstDate: ISODate | null }

/** Dias fora da agenda não quebram a sequência, e hoje só conta quando feito. */
export function habitStats(h: Habit, values: Map<ISODate, number>, today: ISODate): HabitStats {
  const dates = [...values].filter(([, v]) => v > 0).map(([d]) => d).sort()
  const firstDate = dates[0] ?? null
  if (!firstDate) return { streak: 0, best: 0, rate30: null, firstDate }
  let run = 0
  let best = 0
  for (let d = firstDate; d <= today; d = addDays(d, 1)) {
    if (isDone(h, values.get(d))) run++
    else if (isScheduled(h, d) && d !== today) run = 0
    best = Math.max(best, run)
  }
  let due = 0
  let done = 0
  const from = firstDate > addDays(today, -29) ? firstDate : addDays(today, -29)
  for (let d = from; d <= today; d = addDays(d, 1)) {
    const ok = isDone(h, values.get(d))
    if (!isScheduled(h, d) || (d === today && !ok)) continue
    due++
    if (ok) done++
  }
  return { streak: run, best, rate30: due ? done / due : null, firstDate }
}

// ——— Treino ———

type Session = Row<'workout_sessions'>
type SetRow = Row<'workout_sets'>

/** Força máxima estimada (Epley). Permite comparar 60 kg × 10 com 70 kg × 5. */
export const e1rm = (load: number, reps: number) => (reps <= 0 ? 0 : reps === 1 ? load : load * (1 + reps / 30))
const sameExercise = (a: string, b: string) => normalize(a).trim() === normalize(b).trim()

export interface ExercisePoint { date: ISODate; top: number; e1rm: number; volume: number; sets: SetRow[] }

export function exerciseHistory(name: string, sessions: Session[], sets: SetRow[]): ExercisePoint[] {
  const dates = new Map(sessions.map((s) => [s.id, s.date]))
  const by = new Map<string, SetRow[]>()
  for (const s of sets) if (dates.has(s.session_id) && sameExercise(s.exercise_name, name)) by.set(s.session_id, [...(by.get(s.session_id) ?? []), s])
  return [...by].map(([id, list]) => ({
    date: dates.get(id)!, sets: list.sort((a, b) => a.set_no - b.set_no),
    top: Math.max(...list.map((s) => s.load_kg)), e1rm: Math.max(...list.map((s) => e1rm(s.load_kg, s.reps))), volume: sum(list.map((s) => s.load_kg * s.reps)),
  })).sort((a, b) => a.date.localeCompare(b.date))
}

export function repRange(reps: string): [number, number] {
  const n = (reps.match(/\d+/g) ?? []).map(Number)
  if (!n.length) return [8, 12]
  return [n[0], n[1] ?? n[0]]
}

export interface LoadAdvice { load: number; kind: 'up' | 'keep' | 'down' | 'first'; reason: string }

const LOWER = new Set(['Quadríceps', 'Posterior', 'Glúteos', 'Panturrilha'])

/** Progressão dupla: primeiro completa o topo da faixa de repetições, depois sobe a carga. */
export function adviseLoad(ex: Row<'plan_exercises'>, history: ExercisePoint[]): LoadAdvice {
  const [lo, hi] = repRange(ex.reps)
  const last = history.at(-1)
  if (!last) return { load: ex.load_kg, kind: 'first', reason: 'Primeira vez: use uma carga que deixe 2 repetições na reserva.' }
  const at = last.sets.filter((s) => s.load_kg === last.top)
  if (last.top === 0) return { load: 0, kind: 'keep', reason: `Última vez: ${last.sets.map((s) => s.reps).join(', ')} repetições.` }
  if (at.length >= Math.min(ex.sets, 2) && last.sets.length >= ex.sets && at.every((s) => s.reps >= hi)) {
    const step = LOWER.has(ex.muscle) ? 5 : last.top < 20 ? 1 : 2.5
    return { load: last.top + step, kind: 'up', reason: `Você fechou ${hi}+ repetições em todas as séries com ${num(last.top)} kg.` }
  }
  const failed = (p: ExercisePoint) => p.sets.filter((s) => s.load_kg === p.top).some((s) => s.reps < lo)
  const prev = history.at(-2)
  if (failed(last) && prev && failed(prev) && prev.top === last.top)
    return { load: Math.max(0, Math.round((last.top * 0.9) / 0.5) * 0.5), kind: 'down', reason: `Duas sessões abaixo de ${lo} repetições. Baixe 10% e volte a subir.` }
  return { load: last.top, kind: 'keep', reason: `Mantenha ${num(last.top)} kg até fechar ${hi} repetições em todas as séries.` }
}

/** Dia fixo na semana tem prioridade; sem agenda, segue o rodízio das fichas. */
export function nextPlan(plans: Row<'workout_plans'>[], sessions: Session[], today: ISODate): Row<'workout_plans'> | null {
  const active = plans.filter((p) => p.active).sort((a, b) => a.position - b.position)
  if (!active.length || sessions.some((s) => s.date === today)) return null
  const scheduled = active.find((p) => p.weekdays.includes(weekday(today)))
  if (scheduled) return scheduled
  if (active.some((p) => p.weekdays.length)) return null
  const last = [...sessions].sort((a, b) => b.date.localeCompare(a.date) || b.created_at.localeCompare(a.created_at)).find((s) => active.some((p) => p.id === s.plan_id))
  return active[(active.findIndex((p) => p.id === last?.plan_id) + 1) % active.length]
}

export function weeklyMuscleSets(sessions: Session[], sets: SetRow[], today: ISODate): { muscle: string; sets: number }[] {
  const from = startOfWeek(today)
  const ids = new Set(sessions.filter((s) => s.date >= from && s.date <= today).map((s) => s.id))
  const map = new Map<string, number>()
  for (const s of sets) if (ids.has(s.session_id) && s.muscle) map.set(s.muscle, (map.get(s.muscle) ?? 0) + 1)
  return [...map].map(([muscle, n]) => ({ muscle, sets: n })).sort((a, b) => b.sets - a.sets)
}

/** Tendência de peso por regressão nas últimas 4 semanas: ignora a oscilação de um dia para o outro. */
export function weightTrend(rows: Row<'measurements'>[], today: ISODate): { current: number; perWeek: number | null } | null {
  const all = rows.filter((m) => m.weight_kg).sort((a, b) => a.date.localeCompare(b.date))
  if (!all.length) return null
  const pts = all.filter((m) => m.date >= addDays(today, -28)).map((m) => [diffDays(today, m.date), m.weight_kg!] as const)
  const current = all.at(-1)!.weight_kg!
  if (pts.length < 3 || pts.at(-1)![0] - pts[0][0] < 7) return { current, perWeek: null }
  const mx = mean(pts.map((p) => p[0]))
  const my = mean(pts.map((p) => p[1]))
  const slope = sum(pts.map((p) => (p[0] - mx) * (p[1] - my))) / sum(pts.map((p) => (p[0] - mx) ** 2))
  return { current, perWeek: slope * 7 }
}
