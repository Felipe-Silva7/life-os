import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { existsSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { request } from 'node:http'
import type { AddressInfo } from 'node:net'
import { gzipSync } from 'node:zlib'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { App } from '../server/app.ts'
import { openDb } from '../server/db.ts'
import { Store } from '../core/store.ts'
import { addMonthsToDate, monthOf, todayISO } from '../shared/dates.ts'
import type { Data } from '../shared/entities.ts'

let app: App
let dir: string
let port: number
const today = todayISO()

beforeEach(async () => {
  dir = mkdtempSync(join(tmpdir(), 'lifeos-'))
  const probe = (await import('node:net')).createServer()
  port = await new Promise<number>((ok) => probe.listen(0, '127.0.0.1', () => { const p = (probe.address() as AddressInfo).port; probe.close(() => ok(p)) }))
  app = new App({ dataDir: dir, webDir: join(dir, 'web'), port, lanPort: port + 1 })
  await app.listen()
})
afterEach(() => {
  app.close()
  rmSync(dir, { recursive: true, force: true })
})

async function call(method: string, path: string, body?: unknown, headers: Record<string, string> = { 'x-lifeos': '1' }) {
  const raw = body instanceof Uint8Array
  const r = await fetch(`http://127.0.0.1:${port}${path}`, { method, headers, body: body === undefined ? undefined : raw ? (body as BodyInit) : JSON.stringify(body) })
  return { status: r.status, body: (await r.json()) as any }
}
const data = async (): Promise<Data> => (await call('GET', '/api/data')).body.data
const add = async (t: string, d: object) => {
  const r = await call('POST', `/api/t/${t}`, d)
  expect(r.body.error).toBeUndefined()
  return r.body.result
}
const op = (name: string, args: object) => call('POST', `/api/op/${name}`, args)

describe('gravação', () => {
  it('nasce com categorias e hábitos, valida e guarda tipos', async () => {
    const d = await data()
    expect(d.categories.length).toBeGreaterThan(8)
    expect(d.habits.map((h) => h.id)).toContain('creatina')
    expect(d.habits[0].days).toEqual([0, 1, 2, 3, 4, 5, 6])
    expect(await call('POST', '/api/t/transactions', { description: 'x', amount_cents: 1.5, date: today })).toMatchObject({ status: 400 })
    expect(await call('POST', '/api/t/transactions', { description: 'x', amount_cents: 5, date: '2026-02-30' })).toMatchObject({ status: 400 })
    expect(await call('POST', '/api/t/transactions', { description: 'x', amount_cents: 5, date: today, category_id: 'nao-existe' })).toMatchObject({ status: 409 })
    expect((await data()).transactions).toEqual([])
  })

  it('apagar leva os filhos e desfazer traz tudo de volta', async () => {
    const plan = await add('workout_plans', { name: 'A' })
    const ex = await add('plan_exercises', { plan_id: plan.id, name: 'Supino' })
    await op('finishWorkout', { session: { plan_id: plan.id, name: 'A', date: today }, sets: [{ exercise_id: ex.id, exercise_name: 'Supino', set_no: 1, reps: 10, load_kg: 40 }] })
    const before = await data()
    expect(before.plan_exercises[0].load_kg).toBe(40)
    const del = await call('DELETE', `/api/t/workout_plans/${plan.id}`)
    const gone = await data()
    expect(gone.plan_exercises).toEqual([])
    expect(gone.workout_sets[0].exercise_id).toBeNull()
    await call('POST', '/api/undo', { changes: del.body.undo })
    expect(await data()).toEqual(before)
  })

  it('operação que falha no meio não deixa resto', async () => {
    const r = await op('saveIntents', { intents: [
      { kind: 'transaction', installments: 1, draft: { description: 'ok', amount_cents: 100, date: today } },
      { kind: 'reading', book_id: 'nao-existe', date: today, pages: 3 },
    ] })
    expect(r.status).toBe(404)
    expect((await data()).transactions).toEqual([])
  })

  it('parcelas somam o total exato e as futuras ficam pendentes', async () => {
    await op('addTransaction', { draft: { description: 'Tênis', amount_cents: 10000, date: today }, installments: 3 })
    const t = (await data()).transactions
    expect(t.map((x) => x.amount_cents)).toEqual([3334, 3333, 3333])
    expect(t.map((x) => x.status)).toEqual(['paid', 'pending', 'pending'])
    expect(t[2].date).toBe(addMonthsToDate(today, 2))
    await op('removeInstallments', { group: t[0].installment_group })
    expect((await data()).transactions).toHaveLength(1)
  })

  it('custo do veículo vira um único gasto que acompanha edição e exclusão', async () => {
    const v = await add('vehicles', { name: 'Fazer', odometer: 100 })
    const log = await add('vehicle_logs', { vehicle_id: v.id, type: 'fuel', date: today, km: 500, cost_cents: 6000, liters: 10 })
    let d = await data()
    expect(d.vehicles[0].odometer).toBe(500)
    expect(d.transactions).toMatchObject([{ description: 'Abastecimento · Fazer', amount_cents: 6000, category_id: 'transporte' }])
    await call('PATCH', `/api/t/vehicle_logs/${log.id}`, { cost_cents: 7000 })
    d = await data()
    expect(d.transactions.map((t) => t.amount_cents)).toEqual([7000])
    await call('DELETE', `/api/t/vehicle_logs/${log.id}`)
    expect((await data()).transactions).toEqual([])
  })

  it('leitura avança o livro, conclui no fim e volta ao apagar', async () => {
    const b = await add('books', { title: 'X', total_pages: 100 })
    await op('logReading', { book_id: b.id, date: today, pages: 30 })
    expect((await data()).books[0]).toMatchObject({ current_page: 30, status: 'reading', start_date: today })
    expect((await op('logReading', { book_id: b.id, date: today, page_end: 20 })).body.error).toMatch(/página 30/)
    expect((await op('logReading', { book_id: b.id, date: today, pages: 500 })).body.result).toEqual({ finished: true })
    const d = await data()
    expect(d.books[0]).toMatchObject({ current_page: 100, status: 'done', end_date: today })
    expect(d.reading_sessions[1].pages).toBe(70)
    await call('DELETE', `/api/t/reading_sessions/${d.reading_sessions[1].id}`)
    expect((await data()).books[0].current_page).toBe(30)
  })

  it('hábito acumula, zera e nunca duplica o dia', async () => {
    await op('setHabit', { habit_id: 'agua', date: today, value: 0.25, mode: 'add' })
    await op('setHabit', { habit_id: 'agua', date: today, value: 0.5, mode: 'add' })
    expect((await data()).habit_entries.map((e) => e.value)).toEqual([0.75])
    await op('setHabit', { habit_id: 'agua', date: today, value: 0 })
    expect((await data()).habit_entries).toEqual([])
  })

  it('conta paga é datada no mês certo; extrato repetido não duplica', async () => {
    const r = await add('recurring', { name: 'Luz', amount_cents: 9000, due_day: 1 })
    await op('payRecurring', { recurring_id: r.id, date: `${monthOf(today)}-01` })
    expect((await data()).transactions[0]).toMatchObject({ date: today, recurring_id: r.id })
    const lines = [{ key: 'ofx:1:a', date: today, description: 'Padaria', amount_cents: 500, type: 'expense', category_id: null }]
    expect((await op('importStatement', { lines })).body.result).toEqual({ added: 1 })
    expect((await op('importStatement', { lines })).body.result).toEqual({ added: 0 })
  })
})

describe('proteção', () => {
  const raw = (path: string, headers: Record<string, string>, method = 'GET') =>
    new Promise<number>((ok, fail) => request({ host: '127.0.0.1', port, path, method, headers }, (r) => { r.resume(); ok(r.statusCode!) }).on('error', fail).end())
  it('barra outro site, outro nome de host e caminho fora da pasta', async () => {
    expect(await raw('/api/data', { host: `mal.com:${port}` })).toBe(403)
    expect(await raw('/api/undo', { host: `localhost:${port}` }, 'POST')).toBe(403)
    expect(await raw('/api/undo', { host: `localhost:${port}`, 'x-lifeos': '1', origin: 'https://mal.com' }, 'POST')).toBe(403)
    expect(await raw('/files/..%2flifeos.db', { host: `localhost:${port}` })).toBe(400)
    expect(await raw('/files/..%5clifeos.db', { host: `localhost:${port}` })).toBe(400)
  })
  it('só aceita imagem de verdade', async () => {
    expect((await call('POST', '/api/upload', new TextEncoder().encode('<script>'))).status).toBe(400)
    const r = await call('POST', '/api/upload', new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2]))
    expect(r.body.url).toMatch(/^\/files\/[\w-]+\.jpg$/)
    expect((await fetch(`http://127.0.0.1:${port}${r.body.url}`)).headers.get('content-type')).toBe('image/jpeg')
  })
})

describe('backup', () => {
  it('faz o diário ao abrir e restaura guardando o estado atual', async () => {
    expect(readdirSync(join(dir, 'backups'))).toEqual([`lifeos-${today}.db`])
    await add('goals', { title: 'Bike', target_cents: 100 })
    const { name } = (await call('POST', '/api/backups')).body
    await add('goals', { title: 'Depois', target_cents: 100 })
    const r = await call('POST', '/api/restore', { name })
    expect((await data()).goals.map((g) => g.title)).toEqual(['Bike'])
    expect(existsSync(join(dir, 'backups', r.body.saved))).toBe(true)
  })
  it('recusa backup danificado sem tocar nos dados', async () => {
    await add('goals', { title: 'Bike', target_cents: 100 })
    writeFileSync(join(dir, 'backups', 'lifeos-2020-01-01.db'), 'lixo')
    expect((await call('POST', '/api/restore', { name: 'lifeos-2020-01-01.db' })).body.error).toMatch(/danificado/)
    expect((await call('POST', '/api/restore', { name: '../lifeos.db' })).status).toBe(400)
    expect((await data()).goals).toHaveLength(1)
  })
  it('acrescenta coluna nova sem perder dados', () => {
    const path = join(dir, 'velho.db')
    const s = new Store(openDb(path))
    s.db.exec(`CREATE TABLE goals (id TEXT PRIMARY KEY, created_at TEXT NOT NULL, title TEXT NOT NULL, target_cents INTEGER NOT NULL); INSERT INTO goals VALUES ('g','2026-01-01','Bike',5)`)
    s.migrate()
    expect(s.all('goals')).toMatchObject([{ title: 'Bike', paused: false, deadline: null }])
    s.close()
  })
})

describe('importação do Supabase', () => {
  const U = '11111111-1111-1111-1111-111111111111'
  const id = (n: number) => `00000000-0000-0000-0000-00000000000${n}`
  const T = '2026-05-01 10:00:00+00'
  const dump = `--
COPY public.profiles (id, email, nome) FROM stdin;
${U}\ta@b.c\tFulano
\\.

COPY public.vehicles (id, user_id, nome, marca, placa, tipo, odometro, created_at, image_url, cor, ano) FROM stdin;
${id(1)}\t${U}\tFazer\tYamaha\t\\N\tmoto\t1200\t${T}\thttps://abc.supabase.co/storage/v1/x.jpg\t\\N\t2020
\\.

COPY public.vehicle_logs (id, vehicle_id, user_id, tipo, data, km, valor, observacoes, created_at) FROM stdin;
${id(2)}\t${id(1)}\t${U}\ttroca_oleo\t2026-05-02\t1100\t80.50\tlinha 1\\nlinha 2\t${T}
\\.

COPY public.financial_transactions (id, user_id, descricao, valor, tipo, categoria, data, status, metodo_pagamento, fixed_expense_id, vehicle_log_id, observacoes, created_at) FROM stdin;
${id(3)}\t${U}\tRação\t45.90\tdespesa\tcustom_pets_1234\t2026-05-03\tagendado\tcartao_credito\t\\N\t\\N\t\\N\t${T}
\\.

COPY public.financial_goals (id, user_id, titulo, descricao, valor_alvo, valor_atual, data_alvo, status, created_at) FROM stdin;
${id(4)}\t${U}\tBike\t\\N\t1000.00\t150.00\t\\N\tem_progresso\t${T}
\\.

COPY public.financial_goal_transactions (id, goal_id, user_id, tipo, valor, data, observacoes, created_at) FROM stdin;
${id(5)}\t${id(4)}\t${U}\tdeposito\t100.00\t2026-05-04\t\\N\t${T}
\\.

COPY public.health_habits (id, user_id, data, creatina, treino, pedal, created_at, whey, agua_litros, leitura_feita, notas) FROM stdin;
${id(6)}\t${U}\t2026-05-05\tt\tf\tf\t${T}\tt\t2.5\tf\tdia bom
\\.

COPY public.library (id, user_id, titulo, autor, capa_url, status, progresso_percentual, avaliacao, aprendizados, created_at) FROM stdin;
\\.
`
  it('traz tudo convertido, inclusive .gz, e pode rodar duas vezes', async () => {
    const send = (b: Buffer) => call('POST', '/api/legacy', new Uint8Array(b))
    const r = await send(gzipSync(Buffer.from(dump)))
    expect(r.body).toMatchObject({ problems: [], lostImages: 1, counts: { vehicles: 1, vehicle_logs: 1, transactions: 1, goals: 1, goal_moves: 1, habit_entries: 3, checkins: 1 } })
    const d = await data()
    expect(d.vehicle_logs[0]).toMatchObject({ service: 'Troca de óleo', cost_cents: 8050, notes: 'linha 1\nlinha 2' })
    expect(d.transactions[0]).toMatchObject({ amount_cents: 4590, status: 'pending', method: 'credit', category_id: 'pets' })
    expect(d.goal_moves.map((m) => m.amount_cents)).toEqual([10000, 5000])
    expect(d.checkins[0].note).toBe('dia bom')
    expect((await call('GET', '/api/data')).body.settings.name).toBe('Fulano')
    const again = await send(Buffer.from(dump))
    expect(again.body.counts).toEqual({})
    expect(await data()).toEqual(d)
  })
  it('explica quando o arquivo não serve', async () => {
    expect((await call('POST', '/api/legacy', new TextEncoder().encode('oi'))).body.error).toMatch(/não parece ser um backup/)
  })
})
