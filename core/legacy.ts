/** Traz os dados do Life OS antigo a partir do backup que o Supabase deixa baixar (pg_dump em texto ou .gz). */
import { MUSCLES, DEFAULT_HABITS, type Draft, type Table } from '../shared/entities.ts'
import { WEEKDAYS } from '../shared/dates.ts'
import { normalize } from '../shared/numbers.ts'
import { UserError, type Store } from './store.ts'

type Raw = Record<string, string | null>
export type LegacyTables = Record<string, Raw[]>

const UNESC: Record<string, string> = { n: '\n', t: '\t', r: '\r', b: '\b', f: '\f', v: '\v', '\\': '\\' }

export function parseDump(sql: string): LegacyTables {
  const out: LegacyTables = {}
  const head = /^COPY (?:"?public"?\.)"?(\w+)"? \(([^)]+)\) FROM stdin;\r?$/gm
  for (let m = head.exec(sql); m; m = head.exec(sql)) {
    const cols = m[2].split(',').map((c) => c.trim().replace(/"/g, ''))
    const start = head.lastIndex + 1
    const end = sql.indexOf('\n\\.', start - 1)
    const body = end >= start ? sql.slice(start, end) : ''
    out[m[1]] = body.split('\n').filter((l) => l !== '' && l !== '\r').map((l) => {
      const cells = l.replace(/\r$/, '').split('\t')
      return Object.fromEntries(cols.map((c, i) => [c, cells[i] === undefined || cells[i] === '\\N' ? null : cells[i].replace(/\\(.)/g, (_, x) => UNESC[x] ?? x)]))
    })
    if (end > 0) head.lastIndex = end
  }
  return out
}

async function gunzip(bytes: Uint8Array<ArrayBuffer>) {
  const parts: Uint8Array<ArrayBuffer>[] = []
  let size = 0
  for (const reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')).getReader(); ;) {
    const { done, value } = await reader.read()
    if (done) return new Uint8Array(await new Blob(parts).arrayBuffer())
    if ((size += value.length) > 500_000_000) { void reader.cancel(); throw new Error('grande demais') }
    parts.push(value as Uint8Array<ArrayBuffer>)
  }
}

export async function readLegacy(bytes: Uint8Array<ArrayBuffer>): Promise<LegacyTables> {
  let raw = bytes
  if (bytes[0] === 0x1f && bytes[1] === 0x8b) {
    try { raw = await gunzip(bytes) } catch { throw new UserError('Não consegui descompactar o arquivo .gz. Baixe o backup de novo e tente outra vez.') }
  }
  if (new TextDecoder().decode(raw.subarray(0, 5)) === 'PGDMP') throw new UserError('Este backup está no formato binário do Postgres. No painel do Supabase, baixe o backup em texto (.sql ou .gz).')
  const tables = parseDump(new TextDecoder().decode(raw))
  const known = ['financial_transactions', 'health_habits', 'library', 'vehicles', 'gym_workout_plans']
  if (!known.some((t) => t in tables)) throw new UserError('Este arquivo não parece ser um backup do Life OS antigo.')
  return tables
}

const cents = (v: string | null) => (v === null ? null : Math.round(Number(v) * 100))
const n = (v: string | null | undefined) => (v === null || v === undefined || v === '' ? null : Number(v))
const int = (v: string | null | undefined) => { const x = n(v); return x === null ? null : Math.round(x) }
const yes = (v: string | null | undefined) => v === 't' || v === 'true'
const dateOnly = (v: string | null) => v?.slice(0, 10) ?? null
/** As fotos ficavam no Storage do Supabase, que sai do ar junto com o projeto. */
const image = (v: string | null) => (v && /^https:\/\//.test(v) && !/supabase\.(co|in)\//.test(v) && v.length < 2000 ? v : null)
const pick = <T extends string>(map: Record<string, T>, v: string | null, d: T): T => map[v ?? ''] ?? d

export interface LegacyReport { counts: Partial<Record<Table, number>>; already: number; problems: string[]; lostImages: number }

export function importLegacy(s: Store, t: LegacyTables): LegacyReport {
  const report: LegacyReport = { counts: {}, already: 0, problems: [], lostImages: 0 }
  const put = <T extends Table>(table: T, r: Raw, draft: Draft<T>) => {
    if (r.id && s.find(table, r.id)) { report.already++; return }
    try {
      s.insert(table, { ...(r.id ? { id: r.id } : {}), ...(r.created_at ? { created_at: r.created_at } : {}), ...draft } as Draft<T>)
      report.counts[table] = (report.counts[table] ?? 0) + 1
    } catch (e) {
      if (!(e instanceof UserError)) throw e
      report.problems.push(`${table}: ${e.message}`)
    }
  }
  const rows = (name: string) => t[name] ?? []
  const photo = (v: string | null) => { const out = image(v); if (v && !out) report.lostImages++; return out }

  const categories = new Map(s.all('categories').map((c) => [c.id, c.id]))
  const category = (id: string | null, type: 'expense' | 'income') => {
    if (!id) return null
    const known = categories.get(id)
    if (known) return known
    const name = id.replace(/^custom_/, '').replace(/_\d{4}$/, '').replace(/_/g, ' ').trim()
    const key = normalize(name).replace(/[^a-z0-9]+/g, '-').slice(0, 60) || 'outros'
    if (!s.find('categories', key)) s.insert('categories', { id: key, name: name.charAt(0).toUpperCase() + name.slice(1), type, position: 50 })
    categories.set(id, key)
    return key
  }

  const name = rows('profiles').find((p) => p.nome)?.nome
  if (name && !s.settings().name) s.saveSettings({ name })

  for (const r of rows('vehicles')) put('vehicles', r, { name: r.nome!, brand: r.marca, plate: r.placa, type: pick({ moto: 'moto', carro: 'carro' }, r.tipo, 'outro'), odometer: int(r.odometro) ?? 0, color: r.cor, year: int(r.ano), photo: photo(r.image_url ?? null) })
  for (const r of rows('vehicle_logs')) put('vehicle_logs', r, { vehicle_id: r.vehicle_id!, type: r.tipo === 'abastecimento' ? 'fuel' : 'service', service: r.tipo === 'abastecimento' ? null : r.tipo === 'troca_oleo' ? 'Troca de óleo' : 'Manutenção', date: r.data!, km: int(r.km), cost_cents: cents(r.valor), notes: r.observacoes })
  for (const r of rows('maintenances')) put('vehicle_logs', r, { vehicle_id: r.vehicle_id!, type: 'service', service: r.service_type, date: dateOnly(r.date)!, km: int(r.km), cost_cents: cents(r.cost), place: r.location, notes: r.description, receipt: photo(r.invoice_url ?? null) })

  for (const r of rows('financial_fixed_expenses')) put('recurring', r, { name: r.nome!, category_id: category(r.categoria, 'expense'), amount_cents: cents(r.valor)!, frequency: pick({ semanal: 'weekly', anual: 'yearly' }, r.frequencia, 'monthly'), due_day: int(r.dia_vencimento)!, due_month: r.frequencia === 'anual' ? +(r.created_at ?? '2026-01').slice(5, 7) : null, start_date: dateOnly(r.created_at), active: yes(r.ativo), notes: r.observacoes })
  for (const r of rows('financial_transactions')) {
    const type = r.tipo === 'receita' ? 'income' : 'expense'
    put('transactions', r, {
      description: r.descricao!, amount_cents: cents(r.valor)!, type, category_id: category(r.categoria, type), date: r.data!, status: r.status === 'pago' ? 'paid' : 'pending',
      method: pick({ pix: 'pix', cartao_credito: 'credit', cartao_debito: 'debit', dinheiro: 'cash', boleto: 'boleto' }, r.metodo_pagamento, 'other'),
      recurring_id: r.fixed_expense_id && s.find('recurring', r.fixed_expense_id) ? r.fixed_expense_id : null, vehicle_log_id: r.vehicle_log_id && s.find('vehicle_logs', r.vehicle_log_id) ? r.vehicle_log_id : null, notes: r.observacoes,
    })
  }
  const newGoals = rows('financial_goals').filter((r) => !s.find('goals', r.id!))
  for (const r of rows('financial_goals')) put('goals', r, { title: r.titulo!, target_cents: cents(r.valor_alvo)!, deadline: r.data_alvo, paused: r.status === 'pausado', notes: r.descricao })
  for (const r of rows('financial_goal_transactions')) put('goal_moves', r, { goal_id: r.goal_id!, type: r.tipo === 'resgate' ? 'withdraw' : 'deposit', amount_cents: cents(r.valor)!, date: r.data!, notes: r.observacoes })
  for (const r of newGoals) {
    if (!s.find('goals', r.id!)) continue
    const saved = s.where('goal_moves', 'goal_id', r.id!).reduce((a, m) => a + (m.type === 'deposit' ? m.amount_cents : -m.amount_cents), 0)
    const diff = (cents(r.valor_atual) ?? 0) - saved
    if (diff) s.insert('goal_moves', { goal_id: r.id!, type: diff > 0 ? 'deposit' : 'withdraw', amount_cents: Math.abs(diff), date: dateOnly(r.created_at) ?? '2026-01-01', notes: 'Saldo trazido da versão antiga' })
  }

  const habit = (id: string) => { if (!s.find('habits', id)) s.insert('habits', { ...DEFAULT_HABITS.find((h) => h.id === id)!, position: 50 }); return id }
  for (const r of rows('health_habits')) {
    const day = r.data!
    const mark = (id: string, value: number) => {
      if (value <= 0) return
      if (s.where('habit_entries', 'habit_id', habit(id)).some((e) => e.date === day)) { report.already++; return }
      put('habit_entries', { id: null, created_at: r.created_at }, { habit_id: id, date: day, value })
    }
    for (const [col, id] of [['creatina', 'creatina'], ['whey', 'whey'], ['treino', 'treino'], ['pedal', 'pedal'], ['leitura_feita', 'leitura']]) mark(id, yes(r[col]) ? 1 : 0)
    mark('agua', n(r.agua_litros) ?? 0)
    if (r.notas && !s.where('checkins', 'date', day).length) put('checkins', { id: null, created_at: r.created_at }, { date: day, note: r.notas })
  }
  for (const r of rows('health_activities')) put('activities', r, { date: r.data!, type: pick({ pedal: 'pedal', corrida: 'corrida', caminhada: 'caminhada' }, r.tipo?.toLowerCase() ?? null, 'outro'), km: n(r.km), minutes: int(r.tempo) })

  const muscle = (v: string | null) => (v?.startsWith('Pernas') ? 'Quadríceps' : MUSCLES.find((m) => m === v) ?? v ?? 'Peito')
  const weekdays = (v: string | null) => (v ? WEEKDAYS.flatMap((w, i) => (normalize(v).includes(normalize(w)) ? [i] : [])) : [])
  for (const r of rows('gym_workout_plans')) put('workout_plans', r, { name: r.nome!, description: r.descricao, weekdays: weekdays(r.dia_semana), active: yes(r.ativo), position: int(r.ordem) ?? 0 })
  for (const r of rows('gym_exercises')) put('plan_exercises', r, { plan_id: r.workout_plan_id!, name: r.nome!, muscle: muscle(r.grupo_muscular), sets: int(r.series) ?? 3, reps: r.repeticoes ?? '8-12', load_kg: n(r.carga_padrao) ?? 0, rest_seconds: int(r.descanso_segundos) ?? 60, notes: r.observacoes, position: int(r.ordem) ?? 0 })
  for (const r of rows('gym_workout_sessions')) put('workout_sessions', r, { plan_id: r.workout_plan_id && s.find('workout_plans', r.workout_plan_id) ? r.workout_plan_id : null, name: r.workout_name!, date: r.data!, minutes: int(r.duracao_minutos) ?? 0, notes: r.observacoes })
  for (const r of rows('gym_workout_logs')) {
    const ex = r.exercise_id ? s.find('plan_exercises', r.exercise_id) : undefined
    put('workout_sets', r, { session_id: r.session_id!, exercise_id: ex?.id ?? null, exercise_name: r.exercise_name!, muscle: ex?.muscle ?? null, set_no: int(r.serie_numero)!, reps: int(r.repeticoes)!, load_kg: n(r.carga_kg) ?? 0, rpe: int(r.rpe) })
  }
  for (const r of rows('gym_body_measurements')) put('measurements', r, { date: r.data!, weight_kg: n(r.peso), body_fat: n(r.gordura_percentual), arm_right: n(r.braco_direito), arm_left: n(r.braco_esquerdo), chest: n(r.peitoral), waist: n(r.cintura), thigh_right: n(r.coxa_direita), thigh_left: n(r.coxa_esquerda), notes: r.observacoes, photo: photo(r.foto_url ?? null) })

  const status = { lendo: 'reading', finalizado: 'done', desejos: 'wishlist', abandonado: 'dropped' } as const
  for (const r of rows('library')) put('books', r, { title: r.titulo!, author: r.autor, cover: photo(r.capa_url), status: pick<'reading' | 'done' | 'wishlist' | 'dropped' | 'queue'>(status, r.status, 'queue'), format: r.formato ?? null, total_pages: int(r.total_pages) || null, current_page: int(r.current_page) ?? 0, start_date: dateOnly(r.start_date ?? null), end_date: dateOnly(r.end_date ?? null), rating: int(r.avaliacao), learnings: r.aprendizados })
  for (const r of rows('reading_sessions')) put('reading_sessions', r, { book_id: r.book_id!, date: r.data!, pages: int(r.paginas_lidas)!, page_end: int(r.pagina_final), minutes: int(r.duracao_minutos), notes: r.notas })
  for (const r of rows('reading_quotes')) put('quotes', r, { book_id: r.book_id, text: r.texto!, page: int(r.pagina), chapter: r.capitulo, favorite: yes(r.favorito) })
  return report
}
