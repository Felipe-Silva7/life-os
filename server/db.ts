import { DatabaseSync } from 'node:sqlite'
import { existsSync, mkdirSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { Store } from '../core/store.ts'

export const DATA_DIR = process.env.LIFEOS_DATA_DIR || join(homedir(), 'LifeOS')
export const dbPath = (dir: string) => join(dir, 'lifeos.db')

export function openDb(path: string) {
  const db = new DatabaseSync(path)
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 4000;')
  return db
}

export function openStore(dir = DATA_DIR): Store {
  for (const d of [dir, join(dir, 'arquivos'), join(dir, 'backups')]) if (!existsSync(d)) mkdirSync(d, { recursive: true })
  const store = new Store(openDb(dbPath(dir)))
  store.migrate()
  return store
}
