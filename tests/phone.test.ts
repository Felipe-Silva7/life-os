import { beforeEach, describe, expect, it } from 'vitest'
import { DatabaseSync } from 'node:sqlite'
import { createPhone, reminders } from '../src/phone.ts'
import { todayISO } from '../shared/dates.ts'
import type { Data } from '../shared/entities.ts'
import { data, row } from './helpers.ts'

/** Imita Bridge.java com o SQLite do Node: mesma troca de textos JSON. */
function fake() {
  const db = new DatabaseSync(':memory:')
  db.exec('PRAGMA foreign_keys = ON')
  const calls: string[] = []
  const b = {
    sql(sql: string, args: string) {
      try { return JSON.stringify({ rows: db.prepare(sql).all(...(JSON.parse(args) as never[])) }) } catch (e) { return JSON.stringify({ error: (e as Error).message }) }
    },
    daily: (d: string) => { calls.push(`daily ${d}`); return '{"warning":null}' },
    backup: (n: string) => { calls.push(n); return '{"warning":null}' },
  }
  return { phone: createPhone(b as never), calls }
}

describe('app no celular', () => {
  let f: ReturnType<typeof fake>
  beforeEach(() => { f = fake() })
  const all = async () => (await f.phone.request('GET', 'data')) as { data: Data; rev: number; settings: { daily_pages: number } }

  it('grava, devolve o que mudou e desfaz, sem servidor', async () => {
    const start = await all()
    expect(start.data.categories.length).toBeGreaterThan(5)
    const w = (await f.phone.request('POST', 'op/saveIntents', { intents: [{ kind: 'transaction', draft: { description: 'Pão', amount_cents: 850, date: todayISO(), category_id: 'alimentacao' } }] })) as { undo: unknown[]; previous: number }
    expect(w.previous).toBe(start.rev)
    expect((await all()).data.transactions).toMatchObject([{ description: 'Pão', amount_cents: 850 }])
    await f.phone.request('POST', 'undo', { changes: w.undo })
    expect((await all()).data.transactions).toEqual([])
  })
  it('uma falha no meio não deixa nada pela metade', async () => {
    const good = { kind: 'transaction', draft: { description: 'A', amount_cents: 1, date: todayISO() } }
    await expect(f.phone.request('POST', 'op/saveIntents', { intents: [good, { kind: 'transaction', draft: { description: 'B' } }] })).rejects.toThrow(/obrigatório/)
    expect((await all()).data.transactions).toEqual([])
    await expect(f.phone.request('POST', 't/goal_moves', { goal_id: 'nao-existe', amount_cents: 1, date: todayISO() })).rejects.toThrow(/não existe mais/)
  })
  it('guarda ajustes e faz a cópia diária uma vez só', async () => {
    await f.phone.request('PATCH', 'settings', { daily_pages: 22 })
    await f.phone.request('PATCH', 'settings', { daily_pages: 23 })
    expect((await all()).settings.daily_pages).toBe(23)
    await all()
    expect(f.calls).toEqual([`daily ${todayISO()}`])
  })
  it('importa o backup antigo e guarda uma cópia antes', async () => {
    const dump = 'COPY public.library (id, titulo, autor, status, created_at) FROM stdin;\nabc\tSapiens\tHarari\tlendo\t2026-05-01 10:00:00+00\n\\.\n'
    const gz = new Blob([dump]).stream().pipeThrough(new CompressionStream('gzip'))
    expect(await f.phone.request('POST', 'legacy', await new Response(gz).blob())).toMatchObject({ counts: { books: 1 } })
    expect(f.calls.at(-1)).toMatch(/^lifeos-\d{4}-\d{2}-\d{2}-antes-de-importar-\d{6}\.db$/)
  })
})

describe('lembretes', () => {
  it('agenda só o que falta, nos dias certos e no futuro', () => {
    const h = row('habits', { name: 'Creatina', reminder: '08:00' })
    const d = data({ habits: [h, row('habits', { name: 'Sem aviso' })] })
    const at = (t: string) => new Date(`2026-12-23T${t}:00`).getTime()
    expect(reminders(d, '2026-12-23', at('07:00'))).toHaveLength(14)
    expect(reminders(d, '2026-12-23', at('07:00'))[0]).toEqual({ at: at('08:00'), title: 'Creatina', body: 'Ainda não foi marcado hoje.' })
    expect(reminders(d, '2026-12-23', at('09:00'))).toHaveLength(13)
    expect(reminders({ ...d, habit_entries: [row('habit_entries', { habit_id: h.id, date: '2026-12-23', value: 1 })] }, '2026-12-23', at('07:00'))).toHaveLength(13)
  })
})
