/** Cruza as áreas: o que fazer agora, o que mudou e o que anda junto com o quê. */
import type { Data, Row, Settings } from './entities.ts'
import { addDays, addMonths, diffDays, formatDay, monthOf, rangeDays, relativeDay, startOfWeek, type ISODate } from './dates.ts'
import { categoryTotals, findSubscriptions, goalStatus, outlook } from './finance.ts'
import { habitStats, habitValues, isDone, isScheduled, nextPlan, weightTrend, type Habit } from './body.ts'
import { bookForecast, pagesOn } from './mind.ts'
import { serviceStatus } from './garage.ts'
import { mean, money, moneyRound, num, plural, sum } from './numbers.ts'

export type Area = 'money' | 'body' | 'mind' | 'garage'
export type Action =
  | { type: 'pay'; recurring_id: string; date: ISODate }
  | { type: 'settle'; transaction_id: string }
  | { type: 'workout'; plan_id: string }
  | { type: 'read'; book_id: string }
  | { type: 'open'; to: string }

export interface Todo { id: string; area: Area; title: string; detail: string; urgent: boolean; action: Action; label: string }

/** Lista curta e ordenada: atrasado primeiro, depois hoje, depois os próximos dias. */
export function todos(d: Data, s: Settings, today: ISODate): Todo[] {
  const out: (Todo & { rank: number })[] = []
  const m = monthOf(today)
  const months = +today.slice(8) > 25 ? [m, addMonths(m, 1)] : [m]
  for (const month of months) {
    const o = outlook({ txs: d.transactions, recurring: d.recurring, month, today })
    for (const { recurring: r, date, tx } of o.occurrences) {
      const days = diffDays(today, date)
      if (tx || days > 4) continue
      const income = r.type === 'income'
      out.push({
        id: `pay-${r.id}-${date}`, area: 'money', rank: days < 0 ? 0 : days, urgent: !income && days <= 0,
        title: `${income ? 'Receber' : 'Pagar'} ${r.name}`,
        detail: `${money(r.amount_cents)} · ${income ? 'previsto' : days < 0 ? 'venceu' : 'vence'} ${relativeDay(date, today)}`,
        action: { type: 'pay', recurring_id: r.id, date }, label: income ? 'Recebi' : 'Paguei',
      })
    }
    for (const t of o.pendingTxs) {
      const days = diffDays(today, t.date)
      if (days > 4) continue
      out.push({
        id: `tx-${t.id}`, area: 'money', rank: Math.max(0, days), urgent: t.type === 'expense' && days <= 0,
        title: `${t.type === 'income' ? 'Receber' : 'Pagar'} ${t.description}${t.installment_total ? ` (${t.installment_no}/${t.installment_total})` : ''}`,
        detail: `${money(t.amount_cents)} · ${relativeDay(t.date, today)}`, action: { type: 'settle', transaction_id: t.id }, label: t.type === 'income' ? 'Recebi' : 'Paguei',
      })
    }
  }
  const plan = nextPlan(d.workout_plans, d.workout_sessions, today)
  if (plan) {
    const n = d.plan_exercises.filter((e) => e.plan_id === plan.id).length
    if (n) out.push({ id: `gym-${plan.id}`, area: 'body', rank: 1, urgent: false, title: plan.name, detail: `Treino de hoje · ${plural(n, 'exercício', 'exercícios')}`, action: { type: 'workout', plan_id: plan.id }, label: 'Treinar' })
  }
  const reading = d.books.find((b) => b.status === 'reading')
  const read = pagesOn(d.reading_sessions, today)
  if (reading && read < s.daily_pages) {
    const f = bookForecast(reading, d.reading_sessions, today)
    out.push({
      id: `read-${reading.id}`, area: 'mind', rank: 2, urgent: false, title: `Ler ${reading.title}`,
      detail: `${plural(s.daily_pages - read, 'página', 'páginas')} para a meta de hoje${f.finish ? ` · termina em ${formatDay(f.finish)}` : ''}`,
      action: { type: 'read', book_id: reading.id }, label: 'Registrar',
    })
  }
  for (const p of d.service_plans) {
    const v = d.vehicles.find((x) => x.id === p.vehicle_id)
    if (!v) continue
    const st = serviceStatus(p, v, d.vehicle_logs, today)
    if (st.state !== 'late' && st.state !== 'soon') continue
    const why = st.kmLeft !== null && st.kmLeft <= 0 ? `passou ${num(-st.kmLeft, 0)} km` : st.kmLeft !== null && st.kmLeft < 500 ? `faltam ${num(st.kmLeft, 0)} km` : st.dueDate ? relativeDay(st.dueDate, today) : ''
    out.push({ id: `svc-${p.id}`, area: 'garage', rank: st.state === 'late' ? 0 : 3, urgent: st.state === 'late', title: `${p.service} · ${v.name}`, detail: why, action: { type: 'open', to: `/garagem/${v.id}` }, label: 'Ver' })
  }
  return out.sort((a, b) => Number(b.urgent) - Number(a.urgent) || a.rank - b.rank).map(({ rank: _rank, ...t }) => t)
}

export interface Insight { id: string; area: Area; tone: 'good' | 'warn' | 'info'; title: string; detail: string; to?: string }

export function insights(d: Data, s: Settings, today: ISODate): Insight[] {
  const out: Insight[] = []
  const month = monthOf(today)
  const o = outlook({ txs: d.transactions, recurring: d.recurring, month, today, savingsTarget: s.savings_target_cents })
  const catName = (id: string | null) => d.categories.find((c) => c.id === id)?.name ?? 'Sem categoria'

  if (o.projectedBalance !== null && o.projectedBalance < 0 && o.income + o.incomeExpected > 0)
    out.push({ id: 'negative', area: 'money', tone: 'warn', title: `O mês caminha para fechar ${moneyRound(-o.projectedBalance)} no vermelho`, detail: `Projeção com ${moneyRound(o.committed)} ainda a pagar e seu ritmo de ${moneyRound(o.dailyPace ?? 0)} por dia.`, to: '/dinheiro' })

  const totals = categoryTotals(d.transactions, month, today)
  for (const c of d.categories) {
    const spent = totals.find((t) => t.category_id === c.id)?.spent ?? 0
    if (!c.budget_cents || !spent) continue
    if (spent > c.budget_cents) out.push({ id: `budget-${c.id}`, area: 'money', tone: 'warn', title: `${c.name} passou do orçamento`, detail: `${money(spent)} de ${money(c.budget_cents)}.`, to: '/dinheiro' })
    else if (spent > c.budget_cents * 0.8 && o.daysLeft > 5) out.push({ id: `budget-${c.id}`, area: 'money', tone: 'info', title: `${c.name} já usou ${Math.round((spent / c.budget_cents) * 100)}% do orçamento`, detail: `Restam ${money(c.budget_cents - spent)} para ${plural(o.daysLeft, 'dia', 'dias')}.`, to: '/dinheiro' })
  }
  for (const t of totals.filter((t) => t.usual !== null && t.usual > 0 && t.spent > t.usual * 1.4 && t.spent - t.usual > 5000).slice(0, 2))
    if (!out.some((i) => i.id === `budget-${t.category_id}`))
      out.push({ id: `spike-${t.category_id}`, area: 'money', tone: 'warn', title: `${catName(t.category_id)} está ${Math.round((t.spent / t.usual! - 1) * 100)}% acima do seu normal`, detail: `${moneyRound(t.spent)} até agora; nesta altura do mês costuma ser ${moneyRound(t.usual!)}.`, to: '/dinheiro' })
  for (const sub of findSubscriptions(d.transactions, d.recurring, today).slice(0, 2))
    out.push({ id: `sub-${sub.description}`, area: 'money', tone: 'info', title: `${sub.description} parece ser uma conta fixa`, detail: `${money(sub.amount_cents)} por ${sub.months} meses seguidos. Cadastre para entrar na previsão.`, to: '/dinheiro/contas' })
  for (const g of d.goals) {
    if (g.paused) continue
    const st = goalStatus(g, d.goal_moves, today)
    if (!st.done && g.deadline && st.eta && st.eta > monthOf(g.deadline))
      out.push({ id: `goal-${g.id}`, area: 'money', tone: 'warn', title: `${g.title} vai atrasar no ritmo atual`, detail: `Para chegar no prazo, guarde ${moneyRound(st.monthlyNeeded ?? 0)} por mês.`, to: '/dinheiro/cofrinhos' })
  }

  const active = d.habits.filter((h) => !h.archived)
  for (const h of active) {
    const values = habitValues(h, d)
    const st = habitStats(h, values, today)
    if (st.streak >= 5 && isScheduled(h, today) && !isDone(h, values.get(today)))
      out.push({ id: `streak-${h.id}`, area: h.source === 'reading' ? 'mind' : 'body', tone: 'info', title: `${h.name}: ${st.streak} dias seguidos em jogo`, detail: 'Falta marcar hoje para manter a sequência.' })
    else if (st.streak >= 7 && st.streak === st.best && isDone(h, values.get(today)))
      out.push({ id: `best-${h.id}`, area: h.source === 'reading' ? 'mind' : 'body', tone: 'good', title: `Recorde em ${h.name}: ${st.streak} dias`, detail: 'É a sua maior sequência até hoje.' })
  }
  const w = weightTrend(d.measurements, today)
  if (w?.perWeek && Math.abs(w.perWeek) >= 0.2)
    out.push({ id: 'weight', area: 'body', tone: 'info', title: `Peso ${w.perWeek > 0 ? 'subindo' : 'caindo'} ${num(Math.abs(w.perWeek))} kg por semana`, detail: `Tendência de 4 semanas; hoje em ${num(w.current)} kg.`, to: '/corpo/medidas' })
  return [...out.sort((a, b) => ({ warn: 0, info: 1, good: 2 })[a.tone] - ({ warn: 0, info: 1, good: 2 })[b.tone]), ...links(d, today).slice(0, 2)]
}

// ——— Relações entre áreas ———

interface Daily { label: string; area: Area; format: (n: number) => string; values: Map<ISODate, number> }

/**
 * Compara dias "com" e "sem" um comportamento. Só fala quando há dias suficientes dos dois lados
 * e a diferença é grande frente à variação normal (t de Welch), para não inventar padrão.
 */
export function links(d: Data, today: ISODate): Insight[] {
  const from = addDays(today, -120)
  const days = rangeDays(from, addDays(today, -1))
  const checks = d.checkins.filter((c) => c.date >= from && c.date < today)
  const pick = (k: 'mood' | 'energy' | 'sleep_hours') => new Map(checks.filter((c) => c[k] !== null).map((c) => [c.date, c[k]!]))
  const spend = new Map<ISODate, number>()
  const firstTx = d.transactions.reduce((a, t) => (t.date < a ? t.date : a), today)
  for (const day of days) if (day >= firstTx) spend.set(day, 0)
  for (const t of d.transactions) if (t.type === 'expense' && t.status === 'paid' && !t.recurring_id && spend.has(t.date)) spend.set(t.date, spend.get(t.date)! + t.amount_cents)

  const outcomes: Daily[] = [
    { label: 'sua energia fica em', area: 'body', format: (n) => num(n), values: pick('energy') },
    { label: 'seu humor fica em', area: 'mind', format: (n) => num(n), values: pick('mood') },
    { label: 'você gasta em média', area: 'money', format: moneyRound, values: spend },
  ]
  const sleep = pick('sleep_hours')
  const trained = new Set(d.workout_sessions.map((x) => x.date))
  const read = new Set(d.reading_sessions.map((x) => x.date))
  const firstOf = (set: Set<string>) => [...set].sort()[0]
  const conditions: { id: string; when: string; test: (day: ISODate) => boolean | null }[] = [
    { id: 'sleep', when: 'Quando dorme 7 h ou mais', test: (x) => (sleep.has(x) ? sleep.get(x)! >= 7 : null) },
    { id: 'gym', when: 'Nos dias de treino', test: (x) => (trained.size && x >= firstOf(trained) ? trained.has(x) : null) },
    { id: 'read', when: 'Nos dias em que lê', test: (x) => (read.size && x >= firstOf(read) ? read.has(x) : null) },
  ]
  const found: (Insight & { strength: number })[] = []
  for (const c of conditions)
    for (const [i, o] of outcomes.entries()) {
      const yes: number[] = []
      const no: number[] = []
      for (const [day, v] of o.values) {
        const t = c.test(day)
        if (t !== null) (t ? yes : no).push(v)
      }
      if (yes.length < 8 || no.length < 8) continue
      const variance = (xs: number[]) => sum(xs.map((x) => (x - mean(xs)) ** 2)) / (xs.length - 1)
      const se = Math.sqrt(variance(yes) / yes.length + variance(no) / no.length)
      const diff = mean(yes) - mean(no)
      const t = se ? Math.abs(diff) / se : 0
      if (t < 2.8 || Math.abs(diff) < Math.abs(mean(no)) * 0.1) continue
      found.push({
        id: `link-${c.id}-${i}`, area: o.area, tone: 'info', strength: t,
        title: `${c.when}, ${o.label} ${o.format(mean(yes))}`,
        detail: `Nos outros dias, ${o.format(mean(no))}. Comparação de ${yes.length + no.length} dias; mostra que andam juntos, não que um causa o outro.`,
      })
    }
  return found.sort((a, b) => b.strength - a.strength).map(({ strength: _s, ...i }) => i)
}

// ——— Trilha dos dias ———

export interface DayTrace { date: ISODate; money: number; body: number; mind: number; garage: number }

/** Quanto cada área apareceu no dia, de 0 a 1. */
export function dayTraces(d: Data, s: Settings, from: ISODate, to: ISODate): DayTrace[] {
  const bodyHabits: { h: Habit; v: Map<ISODate, number> }[] = d.habits.filter((h) => !h.archived && h.source !== 'reading').map((h) => ({ h, v: habitValues(h, d) }))
  const spendDays = new Map<ISODate, number>()
  for (const t of d.transactions) if (t.status === 'paid') spendDays.set(t.date, (spendDays.get(t.date) ?? 0) + 1)
  const garage = new Set(d.vehicle_logs.map((l) => l.date))
  const notes = new Set(d.checkins.filter((c) => c.note).map((c) => c.date))
  return rangeDays(from, to).map((date) => {
    const due = bodyHabits.filter(({ h, v }) => isScheduled(h, date) || (v.get(date) ?? 0) > 0)
    const body = due.length ? sum(due.map(({ h, v }) => Math.min(1, (v.get(date) ?? 0) / (h.target || 1)))) / due.length : 0
    return {
      date, body,
      money: Math.min(1, (spendDays.get(date) ?? 0) / 4),
      mind: Math.min(1, pagesOn(d.reading_sessions, date) / Math.max(1, s.daily_pages) + (notes.has(date) ? 0.35 : 0)),
      garage: garage.has(date) ? 1 : 0,
    }
  })
}

// ——— Revisão semanal ———

export interface WeekFact { area: Area; label: string; value: string; change: string | null; good: boolean | null }

export function weekFacts(d: Data, week: ISODate, today: ISODate): WeekFact[] {
  const end = addDays(week, 6)
  const until = end < today ? end : today
  const span = diffDays(week, until)
  const now = (date: ISODate) => date >= week && date <= until
  // Semana em andamento compara com o mesmo trecho da anterior, para não parecer sempre pior.
  const prevWeek = addDays(week, -7)
  const before = (date: ISODate) => date >= prevWeek && date <= addDays(prevWeek, span)
  const facts: WeekFact[] = []
  const add = (area: Area, label: string, measure: (inside: (date: ISODate) => boolean) => number | null, format: (n: number) => string, upIsGood: boolean | null) => {
    const a = measure(now)
    const b = measure(before)
    if (a === null || (a === 0 && !b)) return
    const diff = b === null ? null : a - b
    facts.push({
      area, label, value: format(a),
      change: diff === null || Math.abs(diff) < 1e-9 ? (diff === null ? null : 'igual à anterior') : `${diff > 0 ? '+' : '−'}${format(Math.abs(diff))}`,
      good: diff === null || upIsGood === null || Math.abs(diff) < 1e-9 ? null : diff > 0 === upIsGood,
    })
  }
  const spent = (inside: (x: ISODate) => boolean) => sum(d.transactions.filter((t) => t.type === 'expense' && t.status === 'paid' && !t.recurring_id && inside(t.date)).map((t) => t.amount_cents))
  const avg = (k: 'sleep_hours' | 'mood' | 'energy') => (inside: (x: ISODate) => boolean) => {
    const v = d.checkins.filter((c) => inside(c.date) && c[k] !== null).map((c) => c[k]!)
    return v.length ? mean(v) : null
  }
  add('money', 'Gasto do dia a dia', spent, money, false)
  add('body', 'Treinos', (i) => d.workout_sessions.filter((x) => i(x.date)).length, (n) => num(n, 0), true)
  add('body', 'Pedal e corrida', (i) => sum(d.activities.filter((x) => i(x.date)).map((x) => x.km ?? 0)), (n) => `${num(n)} km`, true)
  add('body', 'Sono médio', avg('sleep_hours'), (n) => `${num(n)} h`, true)
  add('body', 'Energia média', avg('energy'), (n) => num(n), true)
  add('mind', 'Humor médio', avg('mood'), (n) => num(n), true)
  add('mind', 'Páginas lidas', (i) => sum(d.reading_sessions.filter((x) => i(x.date)).map((x) => x.pages)), (n) => num(n, 0), true)
  add('garage', 'Gasto com veículos', (i) => sum(d.vehicle_logs.filter((x) => i(x.date)).map((x) => x.cost_cents ?? 0)), money, null)
  return facts
}

export const currentWeek = (today: ISODate) => startOfWeek(today)
export type ReviewRow = Row<'reviews'>
