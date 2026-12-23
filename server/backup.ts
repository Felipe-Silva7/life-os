import { DatabaseSync } from 'node:sqlite'
import { copyFileSync, cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync } from 'node:fs'
import { isAbsolute, join } from 'node:path'
import { todayISO } from '../shared/dates.ts'
import { UserError, type Store } from '../core/store.ts'

const NAME = /^lifeos-(\d{4}-\d{2}-\d{2})(-[\w-]+)?\.db$/
const KEEP_DAILY = 30

export interface BackupInfo { name: string; size: number; date: string; when: string }

export class Backups {
  dir: string
  files: string
  constructor(dataDir: string) {
    this.dir = join(dataDir, 'backups')
    this.files = join(dataDir, 'arquivos')
  }

  list(): BackupInfo[] {
    return readdirSync(this.dir).flatMap((name) => {
      const m = NAME.exec(name)
      if (!m) return []
      const st = statSync(join(this.dir, name))
      return [{ name, size: st.size, date: m[1], when: st.mtime.toISOString() }]
    }).sort((a, b) => b.when.localeCompare(a.when))
  }

  /** VACUUM INTO gera uma cópia íntegra mesmo com o app em uso. */
  make(store: Store, suffix = ''): string {
    const name = `lifeos-${todayISO()}${suffix && `-${suffix}`}.db`
    const target = join(this.dir, name)
    rmSync(target, { force: true })
    store.db.prepare('VACUUM INTO ?').run(target)
    return name
  }

  /** Cópia extra em outra pasta (outro disco, OneDrive…). Falha aqui não pode derrubar o app. */
  mirror(name: string, extra: string): string | null {
    if (!extra) return null
    try {
      this.checkDir(extra)
      const to = join(extra, 'LifeOS-backup')
      mkdirSync(to, { recursive: true })
      copyFileSync(join(this.dir, name), join(to, name))
      if (existsSync(this.files)) cpSync(this.files, join(to, 'arquivos'), { recursive: true, force: false })
      return null
    } catch (e) {
      return e instanceof Error ? e.message : 'falha ao copiar'
    }
  }

  checkDir(dir: string) {
    if (!isAbsolute(dir) || !existsSync(dir) || !statSync(dir).isDirectory()) throw new UserError('Essa pasta não existe. Informe o caminho completo, por exemplo D:\\Backups.')
  }

  daily(store: Store) {
    if (existsSync(join(this.dir, `lifeos-${todayISO()}.db`))) return
    const name = this.make(store)
    this.prune()
    return name
  }

  /** Mantém 30 diários e o primeiro de cada mês. Cópias manuais nunca são apagadas. */
  private prune() {
    const daily = this.list().filter((b) => NAME.exec(b.name)![2] === undefined).sort((a, b) => b.date.localeCompare(a.date))
    const firstOfMonth = new Set<string>()
    for (const b of [...daily].reverse()) if (![...firstOfMonth].some((d) => d.slice(0, 7) === b.date.slice(0, 7))) firstOfMonth.add(b.date)
    for (const b of daily.slice(KEEP_DAILY)) if (!firstOfMonth.has(b.date)) rmSync(join(this.dir, b.name))
  }

  /** Confere o arquivo antes de confiar nele. Devolve o caminho. */
  verify(name: string): string {
    if (!NAME.test(name)) throw new UserError('Backup inválido.')
    const path = join(this.dir, name)
    if (!existsSync(path)) throw new UserError('Backup não encontrado.', 404)
    let db: DatabaseSync | undefined
    try {
      db = new DatabaseSync(path, { readOnly: true })
      const ok = db.prepare('PRAGMA integrity_check').get()?.integrity_check === 'ok'
      if (!ok || !db.prepare(`SELECT 1 FROM sqlite_master WHERE name = 'transactions'`).get()) throw new Error('ruim')
    } catch {
      throw new UserError('Este backup está danificado e não foi usado. Seus dados atuais continuam intactos.')
    } finally {
      db?.close()
    }
    return path
  }
}
