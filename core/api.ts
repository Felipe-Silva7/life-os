import { isTable, TABLES, type Data, type Draft, type Settings, type Table } from '../shared/entities.ts'
import { importLegacy, readLegacy } from './legacy.ts'
import { create, OPS, remove, update } from './ops.ts'
import { UserError, type Change, type Store } from './store.ts'

const object = <T>(v: unknown) => { if (typeof v !== 'object' || v === null) throw new UserError('Pedido inválido.'); return v as T }

/** Pedidos que o app faz aos dados. Quem chama cuida do transporte: HTTP no computador, chamada direta no celular. */
export class Api {
  store: Store
  /** Muda a cada gravação; o app compara para saber se outro aparelho alterou algo. */
  rev = Date.now()

  constructor(store: Store) {
    this.store = store
  }

  /** Executa uma gravação inteira ou nada, e devolve só as linhas que mudaram, com o necessário para desfazer. */
  write(fn: () => unknown) {
    this.store.takeJournal()
    const result = this.store.tx(fn) ?? null
    const undo = this.store.takeJournal()
    const changes: Partial<Record<Table, { upsert: unknown[]; remove: string[] }>> = {}
    const seen = new Set<string>()
    for (const { table, id } of undo) {
      if (seen.has(table + id)) continue
      seen.add(table + id)
      const slot = (changes[table] ??= { upsert: [], remove: [] })
      const row = this.store.find(table, id)
      if (row) slot.upsert.push(row)
      else slot.remove.push(id)
    }
    const previous = this.rev
    if (undo.length) this.rev++
    return { result, changes, undo, previous, rev: this.rev }
  }

  allData(): Data {
    return Object.fromEntries(TABLES.map((t) => [t, this.store.all(t)])) as unknown as Data
  }

  snapshot() {
    return { rev: this.rev, data: this.allData(), settings: this.store.settings() }
  }

  /** Devolve undefined quando o pedido não é daqui. */
  handle(method: string, [a, b, c]: string[], body: unknown): unknown {
    const s = this.store
    const route = `${method} ${a}`
    if (route === 'GET rev') return { rev: this.rev }
    if (a === 't') {
      if (!b || !isTable(b)) throw new UserError('Tabela desconhecida.', 404)
      if (method === 'POST') return this.write(() => create(s, b, object<Draft<Table>>(body)))
      if (!c) throw new UserError('Falta o identificador.', 400)
      if (method === 'PATCH') return this.write(() => update(s, b, c, object<Draft<Table>>(body)))
      if (method === 'DELETE') return this.write(() => remove(s, b, c))
    }
    if (route === 'POST op') {
      if (!b || !Object.hasOwn(OPS, b)) throw new UserError('Operação desconhecida.', 404)
      return this.write(() => OPS[b](s, object(body) as never))
    }
    if (route === 'POST undo') {
      const { changes } = object<{ changes: Change[] }>(body)
      if (!Array.isArray(changes) || !changes.every((x) => x && isTable(x.table) && typeof x.id === 'string')) throw new UserError('Pedido inválido.')
      return this.write(() => s.undo(changes))
    }
    if (route === 'PATCH settings') {
      const settings = s.tx(() => s.saveSettings(object<Partial<Settings>>(body)))
      this.rev++
      return { settings, rev: this.rev }
    }
    return undefined
  }

  /** O backup de segurança só é feito depois que o arquivo se mostra legível. */
  async legacy(bytes: Uint8Array<ArrayBuffer>, backup: () => void) {
    const tables = await readLegacy(bytes)
    backup()
    const report = this.store.tx(() => importLegacy(this.store, tables))
    this.store.takeJournal()
    this.rev++
    return report
  }
}
