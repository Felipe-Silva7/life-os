import { DatabaseSync, type SQLInputValue } from 'node:sqlite'
import { randomUUID } from 'node:crypto'
import { existsSync, mkdirSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import {
  DEFAULT_CATEGORIES, DEFAULT_HABITS, DEFAULT_SETTINGS, ENTITIES, TABLES,
  type Draft, type Entity, type Field, type Row, type Settings, type Table,
} from '../shared/entities.ts'
import { isISODate } from '../shared/dates.ts'

export class UserError extends Error {
  status: number
  constructor(message: string, status = 400) {
    super(message)
    this.status = status
  }
}

export const DATA_DIR = process.env.LIFEOS_DATA_DIR || join(homedir(), 'LifeOS')

const SQL_TYPE: Record<Field['kind'], string> = {
  text: 'TEXT', int: 'INTEGER', real: 'REAL', bool: 'INTEGER', date: 'TEXT', json: 'TEXT',
}
const q = (name: string) => `"${name}"`
const spec = (t: Table) => ENTITIES[t] as Entity

function encode(f: Field, v: unknown): SQLInputValue {
  if (v === null || v === undefined) return null
  if (f.kind === 'bool') return v ? 1 : 0
  if (f.kind === 'json') return JSON.stringify(v)
  return v as SQLInputValue
}

function literal(f: Field): string {
  const v = encode(f, f.default)
  return typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`
}

function columnSQL(name: string, f: Field, adding = false) {
  let s = `${q(name)} ${SQL_TYPE[f.kind]}`
  // Coluna obrigatória só pode ser adicionada a tabela existente se tiver valor padrão.
  if (f.required && (!adding || f.default !== undefined)) s += ' NOT NULL'
  if (f.default !== undefined) s += ` DEFAULT ${literal(f)}`
  if (f.ref) s += ` REFERENCES ${q(f.ref.table)}(id) ON DELETE ${f.ref.onDelete.toUpperCase()}`
  return s
}

/** Confere e normaliza um valor vindo de fora. */
function check(t: Table, name: string, f: Field, v: unknown): unknown {
  const bad = (why: string) => new UserError(`Campo "${name}" de ${t} ${why}.`)
  if (typeof v === 'string' && f.kind !== 'json') v = v.trim()
  if (v === null || v === undefined || v === '') {
    if (f.default !== undefined) return f.default
    if (f.required) throw bad('é obrigatório')
    return null
  }
  switch (f.kind) {
    case 'text':
      if (typeof v !== 'string') throw bad('deve ser texto')
      if (v.length > 20_000) throw bad('é longo demais')
      if (f.oneOf && !f.oneOf.includes(v)) throw bad(`não aceita "${v.slice(0, 40)}"`)
      return v
    case 'date':
      if (!isISODate(v)) throw bad('deve ser uma data válida')
      return v
    case 'bool':
      if (typeof v !== 'boolean') throw bad('deve ser sim ou não')
      return v
    case 'json':
      if (Array.isArray(f.default) && !Array.isArray(v)) throw bad('deve ser uma lista')
      return v
    default:
      if (typeof v !== 'number' || !Number.isFinite(v)) throw bad('deve ser um número')
      if (f.kind === 'int' && !Number.isSafeInteger(v)) throw bad('deve ser um número inteiro')
      if (f.min !== undefined && v < f.min) throw bad(`deve ser no mínimo ${f.min}`)
      if (f.max !== undefined && v > f.max) throw bad(`deve ser no máximo ${f.max}`)
      return v
  }
}

/** Estado de uma linha antes da mudança (null = não existia). É o que permite desfazer qualquer coisa. */
export interface Change { table: Table; id: string; before: Row<Table> | null }

export class Store {
  db: DatabaseSync
  path: string
  /** Tudo que mudou desde o último takeJournal(), em ordem. */
  private journal: Change[] = []
  private depth = 0

  constructor(path: string) {
    this.path = path
    this.db = new DatabaseSync(path)
    this.db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 4000;')
  }

  /** Cria o que falta. Só acrescenta: nunca apaga nem altera dados existentes. */
  migrate() {
    this.tx(() => {
      this.db.exec('CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)')
      for (const t of TABLES) {
        const { fields, unique = [], index = [] } = spec(t)
        const have = new Set(this.db.prepare(`PRAGMA table_info(${q(t)})`).all().map((c) => c.name as string))
        if (!have.size) {
          const cols = Object.entries(fields).map(([n, f]) => columnSQL(n, f))
          this.db.exec(`CREATE TABLE ${q(t)} (id TEXT PRIMARY KEY, created_at TEXT NOT NULL, ${cols.join(', ')})`)
        } else {
          for (const [n, f] of Object.entries(fields))
            if (!have.has(n)) this.db.exec(`ALTER TABLE ${q(t)} ADD COLUMN ${columnSQL(n, f, true)}`)
        }
        for (const cols of unique)
          this.db.exec(`CREATE UNIQUE INDEX IF NOT EXISTS ${q(`ux_${t}_${cols.join('_')}`)} ON ${q(t)} (${cols.map(q).join(', ')})`)
        for (const cols of index)
          this.db.exec(`CREATE INDEX IF NOT EXISTS ${q(`ix_${t}_${cols.join('_')}`)} ON ${q(t)} (${cols.map(q).join(', ')})`)
      }
      if (!this.db.prepare(`SELECT 1 FROM settings WHERE key = 'seeded'`).get()) {
        DEFAULT_CATEGORIES.forEach((c, position) => this.insert('categories', { ...c, position }))
        DEFAULT_HABITS.forEach((h, position) => this.insert('habits', { ...h, position }))
        this.db.prepare(`INSERT INTO settings (key, value) VALUES ('seeded', 'true')`).run()
      }
    })
    this.takeJournal()
  }

  tx<T>(fn: () => T): T {
    if (this.depth > 0) return fn()
    this.db.exec('BEGIN IMMEDIATE')
    this.depth++
    try {
      const out = fn()
      this.db.exec('COMMIT')
      return out
    } catch (e) {
      this.db.exec('ROLLBACK')
      this.journal = []
      throw e
    } finally {
      this.depth--
    }
  }

  takeJournal(): Change[] {
    const j = this.journal
    this.journal = []
    return j
  }

  private decode<T extends Table>(t: T, raw: Record<string, unknown>): Row<T> {
    const out: Record<string, unknown> = { id: raw.id, created_at: raw.created_at }
    for (const [n, f] of Object.entries(spec(t).fields)) {
      const v = raw[n] ?? null
      out[n] = v === null ? null : f.kind === 'bool' ? v === 1 : f.kind === 'json' ? JSON.parse(v as string) : v
    }
    return out as Row<T>
  }

  all<T extends Table>(t: T): Row<T>[] {
    return this.db.prepare(`SELECT * FROM ${q(t)} ORDER BY created_at, rowid`).all().map((r) => this.decode(t, r))
  }

  where<T extends Table>(t: T, field: string & keyof Row<T>, value: SQLInputValue): Row<T>[] {
    if (field !== 'id' && !Object.hasOwn(spec(t).fields, field)) throw new Error(`coluna desconhecida: ${field}`)
    return this.db.prepare(`SELECT * FROM ${q(t)} WHERE ${q(field)} = ? ORDER BY created_at, rowid`).all(value).map((r) => this.decode(t, r))
  }

  find<T extends Table>(t: T, id: string): Row<T> | undefined {
    const r = this.db.prepare(`SELECT * FROM ${q(t)} WHERE id = ?`).get(id)
    return r && this.decode(t, r)
  }

  get<T extends Table>(t: T, id: string): Row<T> {
    const r = this.find(t, id)
    if (!r) throw new UserError('Registro não encontrado.', 404)
    return r
  }

  private guard<T>(fn: () => T): T {
    try {
      return fn()
    } catch (e) {
      const m = e instanceof Error ? e.message : ''
      if (m.includes('UNIQUE constraint')) throw new UserError('Esse registro já existe.', 409)
      if (m.includes('FOREIGN KEY constraint')) throw new UserError('O registro ligado a este não existe mais.', 409)
      throw e
    }
  }

  insert<T extends Table>(t: T, input: Draft<T>): Row<T> {
    const data = input as Record<string, unknown>
    const id = data.id === undefined ? randomUUID() : data.id
    if (typeof id !== 'string' || !/^[\w-]{1,80}$/.test(id)) throw new UserError('Identificador inválido.')
    const created = typeof data.created_at === 'string' && !Number.isNaN(Date.parse(data.created_at)) ? data.created_at : new Date().toISOString()
    const fields = Object.entries(spec(t).fields)
    const values = fields.map(([n, f]) => encode(f, check(t, n, f, data[n])))
    const cols = ['id', 'created_at', ...fields.map(([n]) => n)]
    this.guard(() =>
      this.db.prepare(`INSERT INTO ${q(t)} (${cols.map(q).join(', ')}) VALUES (${cols.map(() => '?').join(', ')})`).run(id, created, ...values),
    )
    this.journal.push({ table: t, id, before: null })
    return this.get(t, id)
  }

  update<T extends Table>(t: T, id: string, patch: Draft<T>): Row<T> {
    const before = this.get(t, id)
    const { fields } = spec(t)
    const set = Object.entries(patch).filter(([n]) => Object.hasOwn(fields, n))
    if (set.length) {
      const values = set.map(([n, v]) => encode(fields[n], check(t, n, fields[n], v)))
      this.guard(() => this.db.prepare(`UPDATE ${q(t)} SET ${set.map(([n]) => `${q(n)} = ?`).join(', ')} WHERE id = ?`).run(...values, id))
      this.journal.push({ table: t, id, before: before as Row<Table> })
    }
    return this.get(t, id)
  }

  /** Apaga registrando também o que sai junto (cascata) ou perde o vínculo, para o desfazer recriar igual. */
  remove(t: Table, id: string) {
    this.tx(() => {
      const seen = new Set<string>()
      const collect = (table: Table, rowId: string) => {
        if (seen.has(table + rowId)) return
        seen.add(table + rowId)
        const before = this.get(table, rowId)
        for (const child of TABLES)
          for (const [name, f] of Object.entries(spec(child).fields)) {
            if (f.ref?.table !== table) continue
            for (const kid of this.where(child, name as never, rowId)) {
              if (f.ref.onDelete === 'cascade') collect(child, kid.id)
              else this.journal.push({ table: child, id: kid.id, before: kid })
            }
          }
        this.journal.push({ table, id: rowId, before })
      }
      collect(t, id)
      this.db.prepare(`DELETE FROM ${q(t)} WHERE id = ?`).run(id)
    })
  }

  undo(changes: Change[]) {
    this.tx(() => {
      for (const { table, id, before } of [...changes].reverse()) {
        const now = this.find(table, id)
        if (!before) { if (now) this.remove(table, id) }
        else if (now) this.update(table, id, before)
        else this.insert(table, before)
      }
    })
  }

  settings(): Settings {
    const out: Record<string, unknown> = { ...DEFAULT_SETTINGS }
    for (const r of this.db.prepare('SELECT key, value FROM settings').all())
      if (Object.hasOwn(DEFAULT_SETTINGS, r.key as string)) out[r.key as string] = JSON.parse(r.value as string)
    return out as unknown as Settings
  }

  saveSettings(patch: Partial<Settings>): Settings {
    for (const [k, v] of Object.entries(patch)) {
      if (!Object.hasOwn(DEFAULT_SETTINGS, k)) throw new UserError(`Ajuste desconhecido: ${k}`)
      if (typeof v !== typeof DEFAULT_SETTINGS[k as keyof Settings]) throw new UserError(`Valor inválido para o ajuste ${k}.`)
      if (typeof v === 'number' && !(v >= 0)) throw new UserError(`O ajuste ${k} não pode ser negativo.`)
      this.setMeta(k, v)
    }
    return this.settings()
  }

  /** Valores internos (chave de pareamento etc.), nunca devolvidos por settings(). */
  meta<T>(key: string): T | undefined {
    const r = this.db.prepare('SELECT value FROM settings WHERE key = ?').get(key)
    return r && (JSON.parse(r.value as string) as T)
  }
  setMeta(key: string, value: unknown) {
    this.db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value').run(key, JSON.stringify(value))
  }

  close() {
    this.db.close()
  }
}

export function openStore(dir = DATA_DIR): Store {
  for (const d of [dir, join(dir, 'arquivos'), join(dir, 'backups')]) if (!existsSync(d)) mkdirSync(d, { recursive: true })
  const store = new Store(join(dir, 'lifeos.db'))
  store.migrate()
  return store
}
