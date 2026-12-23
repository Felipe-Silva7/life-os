/** Life OS dentro do Android: banco, arquivos e avisos ficam no próprio celular, sem servidor. */
import { Api } from '../core/api.ts'
import { Store, UserError, type Db, type SQLValue } from '../core/store.ts'
import { addDays, todayISO, type ISODate } from '../shared/dates.ts'
import { habitValues, isDone, isScheduled } from '../shared/body.ts'
import type { Data } from '../shared/entities.ts'

/** Métodos de Bridge.java. Tudo é síncrono e troca textos JSON; falhas vêm em { error }. */
interface Bridge {
  sql(sql: string, args: string): string
  saveImage(base64: string): string
  backups(): string
  daily(day: string): string
  backup(name: string): string
  restore(name: string, safety: string): string
  applyPicked(safety: string): string
  pickBackup(): void
  share(): string
  notifications(): string
  askNotifications(): void
  reminders(json: string): void
  rest(at: number): void
  dark(on: boolean): void
  print(): void
}
type NativeEvent = 'picked' | 'permission'

const bridge = (globalThis as { LifeAndroid?: Bridge }).LifeAndroid

function parse<T>(json: string): T {
  const v = JSON.parse(json) as T & { error?: string }
  if (v?.error) throw new UserError(v.error)
  return v
}

export function androidDb(b: Pick<Bridge, 'sql'>): Db {
  const run = (sql: string, args: SQLValue[] = []) => {
    const r = JSON.parse(b.sql(sql, JSON.stringify(args))) as { rows?: Record<string, unknown>[]; error?: string }
    if (r.error) throw new Error(r.error)
    return r.rows ?? []
  }
  return {
    exec: (sql) => void run(sql),
    prepare: (sql) => ({ all: (...a) => run(sql, a), get: (...a) => run(sql, a)[0], run: (...a) => run(sql, a) }),
    close() {},
  }
}

const stamp = () => new Date().toTimeString().slice(0, 8).replace(/:/g, '')
const named = (suffix: string) => `lifeos-${todayISO()}-${suffix}-${stamp()}.db`
const base64 = (blob: Blob) => new Promise<string>((ok, fail) => {
  const r = new FileReader()
  r.onload = () => ok(String(r.result).split(',')[1] ?? '')
  r.onerror = () => fail(new UserError('Não consegui ler esse arquivo.'))
  r.readAsDataURL(blob)
})

export function createPhone(b: Bridge) {
  let api: Api | null = null
  let backedUp = ''
  let backupWarning: string | null = null
  const listeners = new Map<NativeEvent, () => void>()
  ;(globalThis as { lifeEvent?: (e: NativeEvent) => void }).lifeEvent = (e) => listeners.get(e)?.()

  const open = () => {
    if (!api) {
      const store = new Store(androidDb(b))
      store.migrate()
      api = new Api(store)
    }
    return api
  }
  /** O arquivo do banco foi trocado: atualiza a estrutura e avisa a tela para reler tudo. */
  const replaced = () => { const a = open(); a.store.migrate(); a.rev++ }
  const daily = () => {
    if (backedUp === todayISO()) return
    try { backupWarning = parse<{ warning: string | null }>(b.daily(todayISO())).warning } catch (e) { backupWarning = (e as Error).message }
    backedUp = todayISO()
  }

  return {
    async request(method: string, path: string, body?: unknown): Promise<unknown> {
      const a = open()
      const parts = path.split('/')
      const route = `${method} ${parts[0]}`
      if (route === 'GET data') { daily(); return { ...a.snapshot(), backupWarning, remote: false } }
      if (route === 'GET rev') daily()
      if (route === 'POST upload') return parse(b.saveImage(await base64(body as Blob)))
      if (route === 'GET backups') return parse(b.backups())
      if (route === 'POST backups') { const r = parse<{ warning: string | null }>(b.backup(named('manual'))); backupWarning = r.warning; return r }
      if (route === 'POST restore') { parse(b.restore((body as { name: string }).name, named('antes-de-restaurar'))); replaced(); return {} }
      if (route === 'POST legacy') return a.legacy(new Uint8Array(await (body as Blob).arrayBuffer()), () => { parse(b.backup(named('antes-de-importar'))) })
      const out = a.handle(method, parts, body)
      if (out === undefined) throw new UserError('Isso não está disponível no celular.')
      // A tela não pode dividir objetos com a camada de dados.
      return JSON.parse(JSON.stringify(out))
    },
    /** Escolhe um arquivo guardado fora do app; `then` roda quando ele estiver pronto para restaurar. */
    pickBackup(then: () => void) { listeners.set('picked', then); b.pickBackup() },
    applyPicked() { parse(b.applyPicked(named('antes-de-restaurar'))); replaced() },
    share() { parse(b.share()) },
    notifications: () => b.notifications() as 'granted' | 'denied' | 'default',
    askNotifications(then: () => void) { listeners.set('permission', then); b.askNotifications() },
    rest(at: number | null) { b.rest(at ?? 0) },
    /** Agenda as próximas duas semanas; cada abertura do app renova. */
    schedule(data: Data, today: ISODate, now = Date.now()) { b.reminders(JSON.stringify(reminders(data, today, now))) },
    dark(on: boolean) { b.dark(on) },
    print() { b.print() },
  }
}

export function reminders(data: Data, today: ISODate, now: number) {
  return data.habits.filter((h) => h.reminder && !h.archived).flatMap((h) => {
    const done = isDone(h, habitValues(h, data).get(today))
    return Array.from({ length: 14 }, (_, i) => addDays(today, i))
      .filter((d) => isScheduled(h, d) && !(d === today && done))
      .map((d) => ({ at: new Date(`${d}T${h.reminder}:00`).getTime(), title: h.name, body: 'Ainda não foi marcado hoje.' }))
      .filter((r) => r.at > now)
  }).sort((a, b) => a.at - b.at).slice(0, 200)
}

export const phone = bridge ? createPhone(bridge) : null

/** Barras do sistema acompanham o tema; impressão usa a do Android. */
export function startPhone() {
  if (!phone) return
  const media = matchMedia('(prefers-color-scheme: dark)')
  const paint = () => { const t = document.documentElement.dataset.theme; phone.dark(t ? t === 'dark' : media.matches) }
  paint()
  media.addEventListener('change', paint)
  new MutationObserver(paint).observe(document.documentElement, { attributeFilter: ['data-theme'] })
  window.print = () => phone.print()
}
