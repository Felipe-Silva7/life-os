import type { Row } from './entities.ts'
import {
  addDays, addMonths, dayInMonth, daysInMonth, diffDays, monthOf, rangeDays, weekday, type ISODate, type Month,
} from './dates.ts'
import { mean, median, normalize, sum } from './numbers.ts'

export type Tx = Row<'transactions'>
export type Recurring = Row<'recurring'>

export interface Occurrence {
  recurring: Recurring
  date: ISODate
  tx: Tx | null
}

const inMonth = (txs: Tx[], m: Month) => txs.filter((t) => monthOf(t.date) === m)
export const total = (txs: Tx[], type: Tx['type']) => sum(txs.filter((t) => t.type === type).map((t) => t.amount_cents))

/** Cada vencimento de conta fixa no mês, já casado com o lançamento que o pagou. */
export function occurrences(recurring: Recurring[], txs: Tx[], month: Month): Occurrence[] {
  const out: Occurrence[] = []
  const monthTxs = inMonth(txs, month)
  for (const r of recurring) {
    const paid = monthTxs.filter((t) => t.recurring_id === r.id).sort((a, b) => a.date.localeCompare(b.date))
    let dates: ISODate[] = []
    if (r.frequency === 'monthly') dates = [dayInMonth(month, r.due_day)]
    else if (r.frequency === 'yearly') dates = (r.due_month ?? 1) === +month.slice(5) ? [dayInMonth(month, r.due_day)] : []
    else dates = rangeDays(`${month}-01`, dayInMonth(month, 31)).filter((d) => weekday(d) === (r.due_weekday ?? 1))
    dates = dates.filter((d) => r.active && (!r.start_date || d >= r.start_date))
    // Um pagamento fora da agenda (conta pausada, adiantada) ainda aparece no mês.
    const n = Math.max(dates.length, paid.length)
    for (let i = 0; i < n; i++) out.push({ recurring: r, date: dates[i] ?? paid[i].date, tx: paid[i] ?? null })
  }
  return out.sort((a, b) => a.date.localeCompare(b.date))
}

/** Gasto do dia a dia: o que não é conta fixa nem parcela já contratada. */
const isVariable = (t: Tx) => t.type === 'expense' && !t.recurring_id && !(t.installment_no && t.installment_no > 1)

export interface Outlook {
  month: Month
  income: number
  expense: number
  balance: number
  incomeExpected: number
  committed: number
  occurrences: Occurrence[]
  pendingTxs: Tx[]
  /** Ritmo típico do gasto variável, por dia. null = histórico insuficiente. */
  dailyPace: number | null
  projectedBalance: number | null
  daysLeft: number
  /** Quanto dá para gastar por dia até o fim do mês. null = sem renda registrada. */
  perDay: number | null
  spentToday: number
  leftToday: number | null
}

export function outlook(input: { txs: Tx[]; recurring: Recurring[]; month: Month; today: ISODate; savingsTarget?: number }): Outlook {
  const { txs, recurring, month, today, savingsTarget = 0 } = input
  const rows = inMonth(txs, month)
  const paid = rows.filter((t) => t.status === 'paid')
  const pendingTxs = rows.filter((t) => t.status === 'pending').sort((a, b) => a.date.localeCompare(b.date))
  const occ = occurrences(recurring, txs, month)
  const open = occ.filter((o) => !o.tx)
  const openSum = (type: Tx['type']) => sum(open.filter((o) => o.recurring.type === type).map((o) => o.recurring.amount_cents))

  const income = total(paid, 'income')
  const expense = total(paid, 'expense')
  const incomeExpected = openSum('income') + total(pendingTxs, 'income')
  const committed = openSum('expense') + total(pendingTxs, 'expense')

  const isCurrent = monthOf(today) === month
  const isFuture = month > monthOf(today)
  const last = dayInMonth(month, 31)
  const daysLeft = isCurrent ? diffDays(today, last) + 1 : isFuture ? daysInMonth(month) : 0

  const spentToday = isCurrent ? sum(paid.filter((t) => t.date === today && isVariable(t)).map((t) => t.amount_cents)) : 0
  const dailyPace = variablePace(txs, month, today)
  const futureDays = isCurrent ? daysLeft - 1 : daysLeft
  const totalIncome = income + incomeExpected
  const projectedBalance =
    daysLeft === 0 ? income - expense
    : dailyPace === null ? null
    : totalIncome - expense - committed - dailyPace * futureDays

  let perDay: number | null = null
  let leftToday: number | null = null
  if (isCurrent && totalIncome > 0) {
    const available = totalIncome - (expense - spentToday) - committed - savingsTarget
    perDay = Math.round(available / daysLeft)
    leftToday = perDay - spentToday
  }
  return {
    month, income, expense, balance: income - expense, incomeExpected, committed, occurrences: occ, pendingTxs,
    dailyPace, projectedBalance: projectedBalance === null ? null : Math.round(projectedBalance), daysLeft, perDay, spentToday, leftToday,
  }
}

/** Mediana dos 3 meses completos anteriores; sem eles, o ritmo do mês atual a partir do 7º dia. */
export function variablePace(txs: Tx[], month: Month, today: ISODate): number | null {
  const first = txs.reduce((m, t) => (t.date < m ? t.date : m), '9999-99-99')
  const past = [1, 2, 3].map((i) => addMonths(monthOf(today) < month ? monthOf(today) : month, -i))
    .filter((m) => `${m}-01` >= first || monthOf(first) === m)
    .map((m) => sum(inMonth(txs, m).filter((t) => t.status === 'paid' && isVariable(t)).map((t) => t.amount_cents)) / daysInMonth(m))
    .filter((v) => v > 0)
  if (past.length) return median(past)
  const day = +today.slice(8)
  if (monthOf(today) !== month || day < 7) return null
  return sum(inMonth(txs, month).filter((t) => t.status === 'paid' && t.date <= today && isVariable(t)).map((t) => t.amount_cents)) / day
}

/** Gasto acumulado dia a dia, para comparar um mês com o outro. */
export function cumulative(txs: Tx[], month: Month, until?: ISODate): number[] {
  const byDay = new Map<string, number>()
  for (const t of inMonth(txs, month)) if (t.type === 'expense' && t.status === 'paid') byDay.set(t.date, (byDay.get(t.date) ?? 0) + t.amount_cents)
  let acc = 0
  return rangeDays(`${month}-01`, dayInMonth(month, 31)).filter((d) => !until || d <= until).map((d) => (acc += byDay.get(d) ?? 0))
}

export interface CategoryTotal {
  category_id: string | null
  spent: number
  /** Média do mesmo período (até o mesmo dia) nos 3 meses anteriores com dados. */
  usual: number | null
}

export function categoryTotals(txs: Tx[], month: Month, today: ISODate): CategoryTotal[] {
  const cutoff = monthOf(today) === month ? +today.slice(8) : 31
  const spentBy = (m: Month) => {
    const map = new Map<string | null, number>()
    for (const t of inMonth(txs, m))
      if (t.type === 'expense' && t.status === 'paid' && +t.date.slice(8) <= cutoff) map.set(t.category_id, (map.get(t.category_id) ?? 0) + t.amount_cents)
    return map
  }
  const now = spentBy(month)
  const past = [1, 2, 3].map((i) => addMonths(month, -i)).filter((m) => inMonth(txs, m).length > 0).map(spentBy)
  return [...now].map(([category_id, spent]) => ({
    category_id, spent, usual: past.length ? mean(past.map((p) => p.get(category_id) ?? 0)) : null,
  })).sort((a, b) => b.spent - a.spent)
}

// ——— Classificação automática ———

const STOP = new Set(['de', 'da', 'do', 'das', 'dos', 'no', 'na', 'em', 'com', 'para', 'pra', 'compra', 'pagamento', 'pix', 'cartao', 'debito', 'credito', 'enviado', 'recebido', 'transferencia', 'ltda', 'sa', 'me', 'br'])
export const tokens = (s: string) => normalize(s).split(/[^a-z]+/).filter((w) => w.length > 2 && !STOP.has(w))
/** Chave que identifica "a mesma compra" mesmo com números e datas diferentes na descrição. */
export const merchantKey = (s: string) => tokens(s).slice(0, 4).join(' ')

const HINTS: Record<string, string[]> = {
  alimentacao: ['mercado', 'supermercado', 'padaria', 'acougue', 'hortifruti', 'feira', 'almoco', 'jantar', 'lanche', 'cafe', 'pizza', 'hamburguer', 'burger', 'ifood', 'rappi', 'restaurante', 'lanchonete', 'marmita', 'comida', 'atacadao', 'assai', 'carrefour', 'sorvete', 'acai', 'delivery'],
  transporte: ['uber', 'taxi', 'onibus', 'metro', 'gasolina', 'combustivel', 'etanol', 'posto', 'pedagio', 'estacionamento', 'oficina', 'pneu', 'ipva', 'passagem', 'oleo', 'mecanico', 'detran', 'licenciamento'],
  moradia: ['aluguel', 'luz', 'energia', 'agua', 'condominio', 'internet', 'gas', 'iptu', 'faxina', 'enel', 'cemig', 'sabesp', 'copasa', 'moveis'],
  saude: ['farmacia', 'drogaria', 'remedio', 'medico', 'dentista', 'consulta', 'exame', 'academia', 'whey', 'creatina', 'suplemento', 'psicologo', 'terapia', 'plano', 'drogasil', 'hospital', 'smartfit'],
  educacao: ['curso', 'livro', 'livraria', 'faculdade', 'escola', 'udemy', 'alura', 'mensalidade', 'apostila', 'kindle'],
  lazer: ['cinema', 'bar', 'cerveja', 'show', 'viagem', 'hotel', 'festa', 'jogo', 'steam', 'ingresso', 'balada', 'airbnb', 'churrasco'],
  assinaturas: ['netflix', 'spotify', 'prime', 'disney', 'hbo', 'max', 'youtube', 'icloud', 'google', 'chatgpt', 'claude', 'assinatura', 'globoplay', 'celular', 'vivo', 'claro', 'tim'],
  compras: ['roupa', 'tenis', 'camisa', 'calca', 'shopee', 'amazon', 'shein', 'magalu', 'loja', 'presente', 'aliexpress', 'mercadolivre', 'renner', 'eletronico'],
  investimentos: ['investimento', 'cdb', 'tesouro', 'poupanca', 'corretora', 'acoes', 'fundo'],
  trabalho: ['salario', 'pagamento', 'adiantamento', 'ferias', 'decimo', 'holerite', 'bonus'],
  'renda-extra': ['freela', 'freelance', 'venda', 'vendi', 'comissao', 'reembolso', 'bico', 'cashback', 'rendimento'],
}

/** Aprende com o seu histórico; sem histórico parecido, usa palavras conhecidas. */
export function classifier(history: Tx[], categories: Row<'categories'>[]) {
  const seen = new Map<string, Map<string, number>>()
  const docs = new Map<string, number>()
  for (const t of history) {
    if (!t.category_id) continue
    for (const w of new Set(tokens(t.description))) {
      const key = `${t.type}:${w}`
      const m = seen.get(key) ?? new Map<string, number>()
      m.set(t.category_id, (m.get(t.category_id) ?? 0) + 1)
      seen.set(key, m)
      docs.set(key, (docs.get(key) ?? 0) + 1)
    }
  }
  const usable = new Map(categories.filter((c) => !c.archived).map((c) => [c.id, c]))
  return (description: string, type: Tx['type']): string | null => {
    const words = tokens(description)
    const score = new Map<string, number>()
    for (const w of words) {
      const key = `${type}:${w}`
      for (const [cat, n] of seen.get(key) ?? []) if (usable.has(cat)) score.set(cat, (score.get(cat) ?? 0) + n / docs.get(key)!)
    }
    const best = [...score].sort((a, b) => b[1] - a[1])[0]
    if (best && best[1] >= 0.5) return best[0]
    for (const w of words) for (const [cat, hints] of Object.entries(HINTS)) if (usable.get(cat)?.type === type && hints.includes(w)) return cat
    for (const c of usable.values()) if (c.type === type && words.includes(normalize(c.name))) return c.id
    return type === 'expense' && usable.has('outros') ? 'outros' : null
  }
}

// ——— Padrões que merecem aviso ———

export interface Subscription { description: string; amount_cents: number; day: number; category_id: string | null; months: number }

/** Cobranças que se repetem todo mês com valor parecido e ainda não são conta fixa. */
export function findSubscriptions(txs: Tx[], recurring: Recurring[], today: ISODate): Subscription[] {
  const known = new Set(recurring.map((r) => merchantKey(r.name)))
  const groups = new Map<string, Tx[]>()
  for (const t of txs) {
    if (t.type !== 'expense' || t.recurring_id || t.installment_total || t.vehicle_log_id || t.date < addDays(today, -150)) continue
    const k = merchantKey(t.description)
    if (k && !known.has(k)) groups.set(k, [...(groups.get(k) ?? []), t])
  }
  const out: Subscription[] = []
  for (const list of groups.values()) {
    const months = new Set(list.map((t) => monthOf(t.date)))
    if (months.size < 3 || list.length !== months.size) continue
    const amounts = list.map((t) => t.amount_cents)
    const mid = median(amounts)
    if (!amounts.every((a) => Math.abs(a - mid) <= mid * 0.12)) continue
    const last = [...list].sort((a, b) => b.date.localeCompare(a.date))[0]
    if (diffDays(last.date, today) > 40) continue
    out.push({ description: last.description, amount_cents: last.amount_cents, day: +last.date.slice(8), category_id: last.category_id, months: months.size })
  }
  return out.sort((a, b) => b.amount_cents - a.amount_cents)
}

// ——— Cofrinhos ———

export interface GoalStatus { saved: number; ratio: number; done: boolean; monthlyNeeded: number | null; eta: Month | null }

export function goalStatus(goal: Row<'goals'>, moves: Row<'goal_moves'>[], today: ISODate): GoalStatus {
  const mine = moves.filter((m) => m.goal_id === goal.id)
  const signed = (m: Row<'goal_moves'>) => (m.type === 'deposit' ? m.amount_cents : -m.amount_cents)
  const saved = sum(mine.map(signed))
  const missing = Math.max(0, goal.target_cents - saved)
  const done = missing === 0
  let monthlyNeeded: number | null = null
  if (!done && goal.deadline && goal.deadline > today) monthlyNeeded = Math.ceil(missing / Math.max(1, diffDays(today, goal.deadline) / 30.44))
  const recent = mine.filter((m) => m.date > addDays(today, -90) && m.date <= today)
  const firstDate = mine.reduce((a, m) => (m.date < a ? m.date : a), today)
  const span = Math.max(1, Math.min(90, diffDays(firstDate, today)) / 30.44)
  const pace = sum(recent.map(signed)) / span
  const eta = !done && pace > 0 && missing / pace < 600 ? addMonths(monthOf(today), Math.ceil(missing / pace)) : null
  return { saved, ratio: goal.target_cents ? saved / goal.target_cents : 0, done, monthlyNeeded, eta }
}
