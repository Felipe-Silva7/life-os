import { addMonthsToDate, isISODate, monthOf, todayISO } from '../shared/dates.ts'
import type { Draft, Row, Table } from '../shared/entities.ts'
import type { Intent } from '../shared/capture.ts'
import type { StatementLine } from '../shared/statement.ts'
import { UserError, type Store } from './store.ts'

function must(ok: unknown, message: string): asserts ok {
  if (!ok) throw new UserError(message)
}
const day = (d: unknown): string => { must(isISODate(d), 'Data inválida.'); return d }

/** Custo de veículo vira lançamento financeiro uma vez só, e acompanha edições. */
function syncVehicleLog(s: Store, log: Row<'vehicle_logs'>) {
  const vehicle = s.get('vehicles', log.vehicle_id)
  if (log.km !== null && log.km > vehicle.odometer) s.update('vehicles', vehicle.id, { odometer: log.km })
  const tx = s.where('transactions', 'vehicle_log_id', log.id)[0]
  if (!log.cost_cents) { if (tx) s.remove('transactions', tx.id); return }
  const shared = {
    description: `${log.type === 'fuel' ? 'Abastecimento' : log.service || 'Manutenção'} · ${vehicle.name}`,
    amount_cents: log.cost_cents, date: log.date,
  }
  if (tx) s.update('transactions', tx.id, shared)
  else s.insert('transactions', { ...shared, type: 'expense', vehicle_log_id: log.id, category_id: s.find('categories', 'transporte') ? 'transporte' : null })
}

export function create(s: Store, table: Table, draft: Draft<Table>) {
  return s.tx(() => {
    const row = s.insert(table, draft)
    if (table === 'vehicle_logs') syncVehicleLog(s, row as Row<'vehicle_logs'>)
    return row
  })
}

export function update(s: Store, table: Table, id: string, patch: Draft<Table>) {
  return s.tx(() => {
    const row = s.update(table, id, patch)
    if (table === 'vehicle_logs') syncVehicleLog(s, row as Row<'vehicle_logs'>)
    return row
  })
}

export function remove(s: Store, table: Table, id: string) {
  s.tx(() => {
    if (table === 'reading_sessions') {
      const x = s.get('reading_sessions', id)
      const book = s.get('books', x.book_id)
      if (x.page_end !== null && book.current_page === x.page_end) s.update('books', book.id, { current_page: Math.max(0, book.current_page - x.pages) })
    }
    s.remove(table, id)
  })
}

export function setHabit(s: Store, a: { habit_id: string; date: string; value: number; mode?: 'add' | 'set' }) {
  const habit = s.get('habits', a.habit_id)
  must(typeof a.value === 'number' && Number.isFinite(a.value), 'Valor inválido.')
  const entry = s.where('habit_entries', 'habit_id', habit.id).find((e) => e.date === day(a.date))
  const value = Math.max(0, Math.round((a.mode === 'add' ? (entry?.value ?? 0) + a.value : a.value) * 1000) / 1000)
  if (!value) { if (entry) s.remove('habit_entries', entry.id) }
  else if (entry) s.update('habit_entries', entry.id, { value })
  else s.insert('habit_entries', { habit_id: habit.id, date: a.date, value })
}

export function saveCheckin(s: Store, a: Draft<'checkins'> & { appendNote?: boolean }) {
  const now = s.where('checkins', 'date', day(a.date))[0]
  const { appendNote, id: _id, created_at: _c, ...patch } = a
  if (appendNote && now?.note && patch.note) patch.note = `${now.note}\n${patch.note}`
  return now ? s.update('checkins', now.id, patch) : s.insert('checkins', patch)
}

export function saveReview(s: Store, a: Draft<'reviews'>) {
  const now = s.where('reviews', 'week', day(a.week))[0]
  const patch = { week: a.week, wins: a.wins, lessons: a.lessons, focus: a.focus }
  return now ? s.update('reviews', now.id, patch) : s.insert('reviews', patch)
}

export function addTransaction(s: Store, a: { draft: Draft<'transactions'>; installments?: number }) {
  const n = a.installments ?? 1
  must(Number.isInteger(n) && n >= 1 && n <= 60, 'O número de parcelas deve ficar entre 1 e 60.')
  if (n === 1) { s.insert('transactions', a.draft); return }
  const total = a.draft.amount_cents
  must(typeof total === 'number' && Number.isInteger(total) && total >= n, 'Valor inválido para parcelar.')
  const each = Math.floor(total / n)
  const group = crypto.randomUUID()
  const first = day(a.draft.date)
  const today = todayISO()
  for (let i = 0; i < n; i++) {
    const date = addMonthsToDate(first, i)
    s.insert('transactions', {
      ...a.draft, date, amount_cents: i ? each : total - each * (n - 1), status: date <= today ? 'paid' : 'pending',
      installment_group: group, installment_no: i + 1, installment_total: n,
    })
  }
}

export function removeInstallments(s: Store, a: { group: string }) {
  for (const t of s.where('transactions', 'installment_group', a.group)) if (t.status === 'pending') s.remove('transactions', t.id)
}

export function payRecurring(s: Store, a: { recurring_id: string; date: string; amount_cents?: number }) {
  const r = s.get('recurring', a.recurring_id)
  const today = todayISO()
  // A data precisa cair no mês do vencimento: é assim que o pagamento é casado com a conta.
  const date = monthOf(day(a.date)) === monthOf(today) ? today : a.date
  return s.insert('transactions', { description: r.name, type: r.type, category_id: r.category_id, amount_cents: a.amount_cents ?? r.amount_cents, date, recurring_id: r.id })
}

export function logReading(s: Store, a: { book_id: string; date: string; pages?: number; page_end?: number; minutes?: number | null; notes?: string | null }) {
  const book = s.get('books', a.book_id)
  let pages = a.pages
  let end = a.page_end
  if (end !== undefined) {
    must(end > book.current_page, `Você já estava na página ${book.current_page}. Informe uma página depois dela.`)
    pages = end - book.current_page
  } else {
    must(pages && pages > 0, 'Informe quantas páginas você leu.')
    end = book.current_page + pages
  }
  if (book.total_pages && end > book.total_pages) {
    must(book.current_page < book.total_pages, 'Este livro já está na última página.')
    end = book.total_pages
    pages = end - book.current_page
  }
  s.insert('reading_sessions', { book_id: book.id, date: a.date, pages, page_end: end, minutes: a.minutes ?? null, notes: a.notes ?? null })
  const finished = !!book.total_pages && end >= book.total_pages
  s.update('books', book.id, {
    current_page: end, status: finished ? 'done' : 'reading', start_date: book.start_date ?? a.date, end_date: finished ? a.date : book.end_date,
  })
  return { finished }
}

export function finishWorkout(s: Store, a: { session: Draft<'workout_sessions'>; sets: Draft<'workout_sets'>[] }) {
  must(Array.isArray(a.sets) && a.sets.length > 0, 'Marque pelo menos uma série antes de salvar.')
  const session = s.insert('workout_sessions', a.session)
  const top = new Map<string, number>()
  for (const x of a.sets) {
    const row = s.insert('workout_sets', { ...x, session_id: session.id })
    if (row.exercise_id) top.set(row.exercise_id, Math.max(top.get(row.exercise_id) ?? 0, row.load_kg))
  }
  for (const [id, load_kg] of top) if (load_kg > 0) s.update('plan_exercises', id, { load_kg })
  return session
}

export function saveIntents(s: Store, a: { intents: Intent[] }) {
  must(Array.isArray(a.intents) && a.intents.length > 0 && a.intents.length <= 50, 'Nada para salvar.')
  for (const i of a.intents) {
    if (i.kind === 'transaction') addTransaction(s, i)
    else if (i.kind === 'habit') setHabit(s, i)
    else if (i.kind === 'reading') logReading(s, i)
    else if (i.kind === 'activity') s.insert('activities', { date: i.date, type: i.type, km: i.km, minutes: i.minutes })
    else if (i.kind === 'checkin') { const { kind: _k, ...rest } = i; saveCheckin(s, { ...rest, appendNote: true }) }
    else if (i.kind === 'vehicle') create(s, 'vehicle_logs', i.draft)
    else if (i.kind === 'measurement') {
      const same = s.where('measurements', 'date', day(i.date))[0]
      if (same) s.update('measurements', same.id, { weight_kg: i.weight_kg })
      else s.insert('measurements', { date: i.date, weight_kg: i.weight_kg })
    } else throw new UserError('Tipo de registro desconhecido.')
  }
}

export function importStatement(s: Store, a: { lines: (StatementLine & { category_id: string | null })[] }) {
  must(Array.isArray(a.lines) && a.lines.length <= 5000, 'Extrato inválido.')
  let added = 0
  for (const l of a.lines) {
    if (s.where('transactions', 'import_key', l.key).length) continue
    s.insert('transactions', { description: l.description, amount_cents: l.amount_cents, type: l.type, date: l.date, category_id: l.category_id, import_key: l.key, method: 'other' })
    added++
  }
  return { added }
}

export const OPS = {
  setHabit, saveCheckin, saveReview, addTransaction, removeInstallments, payRecurring, logReading, finishWorkout, saveIntents, importStatement,
} as Record<string, (s: Store, a: never) => unknown>
