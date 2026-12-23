import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http'
import { randomBytes, randomUUID, timingSafeEqual } from 'node:crypto'
import { copyFileSync, createReadStream, existsSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { networkInterfaces } from 'node:os'
import { extname, join, sep } from 'node:path'
import { isTable, TABLES, type Data, type Draft, type Settings, type Table } from '../shared/entities.ts'
import { openStore, Store, UserError, type Change } from './db.ts'
import { Backups } from './backup.ts'
import { importLegacy, readLegacy } from './legacy.ts'
import { create, OPS, remove, update } from './ops.ts'

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.woff2': 'font/woff2', '.ico': 'image/x-icon',
}
const HEADERS = {
  'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'no-referrer',
  'Content-Security-Policy': "default-src 'self'; img-src 'self' https: data: blob:; style-src 'self' 'unsafe-inline'; connect-src 'self' https://openlibrary.org; frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
}
const JSON_LIMIT = 8_000_000
const PHOTO_LIMIT = 12_000_000
const DUMP_LIMIT = 200_000_000

function imageExt(b: Buffer): string | null {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return '.jpg'
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return '.png'
  if (b.subarray(0, 4).toString() === 'RIFF' && b.subarray(8, 12).toString() === 'WEBP') return '.webp'
  if (b.subarray(0, 4).toString() === 'GIF8') return '.gif'
  return null
}

export const lanAddresses = () =>
  Object.entries(networkInterfaces())
    .flatMap(([name, list]) => (list ?? []).filter((i) => i.family === 'IPv4' && !i.internal).map((i) => ({ name, address: i.address })))
    // Placas virtuais (VirtualBox, WSL, Docker) não são alcançáveis pelo celular.
    .filter((i) => !/virtual|vbox|vethernet|wsl|docker|vmware/i.test(i.name) && !i.address.startsWith('192.168.56.') && !i.address.startsWith('169.254.'))
    .sort((a, b) => Number(/wi-?fi|wlan/i.test(b.name)) - Number(/wi-?fi|wlan/i.test(a.name)))
    .map((i) => i.address)

export interface AppOptions { dataDir: string; webDir: string; port: number; lanPort: number; devOrigins?: string[] }

export class App {
  store: Store
  backups: Backups
  opts: AppOptions
  local: Server
  lan: Server | null = null
  /** Muda a cada gravação; o app compara para saber se outro aparelho alterou algo. */
  rev = Date.now()
  backupWarning: string | null = null

  constructor(opts: AppOptions) {
    this.opts = opts
    this.store = openStore(opts.dataDir)
    this.backups = new Backups(opts.dataDir)
    this.runDailyBackup()
    this.local = createServer((req, res) => void this.handle(req, res, false))
  }

  async listen() {
    await new Promise<void>((ok, fail) => this.local.once('error', fail).listen(this.opts.port, '127.0.0.1', ok))
    if (this.store.settings().lan_enabled) await this.openLan().catch((e) => console.error('Acesso pelo celular indisponível:', e.message))
  }

  runDailyBackup() {
    const name = this.backups.daily(this.store)
    if (name) this.backupWarning = this.backups.mirror(name, this.store.settings().backup_dir)
  }

  private token(renew = false): string {
    const now = this.store.meta<string>('pair_token')
    if (now && !renew) return now
    const token = randomBytes(24).toString('base64url')
    this.store.setMeta('pair_token', token)
    return token
  }

  async openLan() {
    if (this.lan) return
    const server = createServer((req, res) => void this.handle(req, res, true))
    await new Promise<void>((ok, fail) => server.once('error', fail).listen(this.opts.lanPort, '0.0.0.0', ok))
    this.lan = server
  }
  closeLan() {
    this.lan?.close()
    this.lan?.closeAllConnections()
    this.lan = null
  }
  close() {
    this.closeLan()
    this.local.close()
    this.local.closeAllConnections()
    this.store.close()
  }

  // ——— HTTP ———

  private async handle(req: IncomingMessage, res: ServerResponse, remote: boolean) {
    try {
      const url = new URL(req.url ?? '/', 'http://app')
      this.guard(req, res, url, remote)
      if (res.writableEnded) return
      if (url.pathname.startsWith('/api/')) await this.api(req, res, url, remote)
      else this.file(req, res, url.pathname)
    } catch (e) {
      const known = e instanceof UserError
      if (!known) console.error(e)
      if (!res.headersSent) this.json(res, known ? e.status : 500, { error: known ? e.message : 'Erro inesperado no servidor. Nada foi gravado.' })
      else res.destroy()
    }
  }

  /**
   * Local: só aceita o próprio computador pelo nome certo (barra DNS rebinding) e gravações vindas do próprio app (barra CSRF).
   * Celular: além disso, exige a chave recebida no pareamento.
   */
  private guard(req: IncomingMessage, res: ServerResponse, url: URL, remote: boolean) {
    const host = req.headers.host ?? ''
    const { port, lanPort, devOrigins = [] } = this.opts
    const hosts = remote ? lanAddresses().map((a) => `${a}:${lanPort}`) : [`localhost:${port}`, `127.0.0.1:${port}`, ...devOrigins]
    if (!hosts.includes(host)) throw new UserError('Endereço não permitido.', 403)
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      const origin = req.headers.origin
      if (req.headers['x-lifeos'] !== '1' || (origin && origin !== `http://${host}`)) throw new UserError('Origem não permitida.', 403)
    }
    if (!remote) return
    const same = (a: string) => { const x = Buffer.from(a); const y = Buffer.from(this.token()); return x.length === y.length && timingSafeEqual(x, y) }
    if (url.pathname === '/parear' && same(url.searchParams.get('chave') ?? '')) {
      res.writeHead(302, { 'Set-Cookie': `lifeos=${this.token()}; HttpOnly; SameSite=Strict; Path=/; Max-Age=31536000`, Location: '/' })
      res.end()
      return
    }
    const cookie = /(?:^|;\s*)lifeos=([\w-]+)/.exec(req.headers.cookie ?? '')?.[1] ?? ''
    if (!same(cookie)) {
      res.writeHead(401, { ...HEADERS, 'Content-Type': 'text/html; charset=utf-8' })
      res.end('<!doctype html><meta name="viewport" content="width=device-width"><title>Life OS</title><body style="font:18px system-ui;padding:2rem;max-width:32rem"><h1>Aparelho não pareado</h1><p>No computador, abra o Life OS em Ajustes, Acesso pelo celular, e leia o código QR com a câmera.</p>')
    }
  }

  private json(res: ServerResponse, status: number, body: unknown) {
    res.writeHead(status, { ...HEADERS, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })
    res.end(JSON.stringify(body))
  }

  private async body(req: IncomingMessage, limit: number): Promise<Buffer> {
    const chunks: Buffer[] = []
    let size = 0
    for await (const c of req) {
      size += (c as Buffer).length
      if (size > limit) throw new UserError('Arquivo grande demais.', 413)
      chunks.push(c as Buffer)
    }
    return Buffer.concat(chunks)
  }
  private async read<T>(req: IncomingMessage): Promise<T> {
    try {
      const v: unknown = JSON.parse((await this.body(req, JSON_LIMIT)).toString('utf8') || '{}')
      if (typeof v !== 'object' || v === null) throw new Error()
      return v as T
    } catch (e) {
      if (e instanceof UserError) throw e
      throw new UserError('Pedido inválido.')
    }
  }

  /** Executa uma gravação inteira ou nada, e devolve só as linhas que mudaram, com o necessário para desfazer. */
  private write(res: ServerResponse, fn: () => unknown) {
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
    this.json(res, 200, { result, changes, undo, previous, rev: this.rev })
  }

  private allData(): Data {
    return Object.fromEntries(TABLES.map((t) => [t, this.store.all(t)])) as unknown as Data
  }

  private async api(req: IncomingMessage, res: ServerResponse, url: URL, remote: boolean) {
    const s = this.store
    const [, , a, b, c] = url.pathname.split('/')
    const route = `${req.method} ${a}`

    if (route === 'GET health') return this.json(res, 200, { app: 'life-os' })
    if (route === 'GET rev') return this.json(res, 200, { rev: this.rev })
    if (route === 'GET data') return this.json(res, 200, { rev: this.rev, data: this.allData(), settings: s.settings(), backupWarning: this.backupWarning, remote })
    if (route === 'GET export') {
      res.setHeader('Content-Disposition', 'attachment; filename="life-os.json"')
      return this.json(res, 200, { exported_at: new Date().toISOString(), settings: s.settings(), data: this.allData() })
    }

    if (a === 't') {
      if (!b || !isTable(b)) throw new UserError('Tabela desconhecida.', 404)
      if (req.method === 'POST') { const d = await this.read<Draft<Table>>(req); return this.write(res, () => create(s, b, d)) }
      if (!c) throw new UserError('Falta o identificador.', 400)
      if (req.method === 'PATCH') { const d = await this.read<Draft<Table>>(req); return this.write(res, () => update(s, b, c, d)) }
      if (req.method === 'DELETE') return this.write(res, () => remove(s, b, c))
    }
    if (route === 'POST op') {
      if (!b || !Object.hasOwn(OPS, b)) throw new UserError('Operação desconhecida.', 404)
      const args = await this.read(req)
      return this.write(res, () => OPS[b](s, args as never))
    }
    if (route === 'POST undo') {
      const { changes } = await this.read<{ changes: Change[] }>(req)
      if (!Array.isArray(changes) || !changes.every((x) => x && isTable(x.table) && typeof x.id === 'string')) throw new UserError('Pedido inválido.')
      return this.write(res, () => s.undo(changes))
    }
    if (route === 'PATCH settings') {
      const patch = await this.read<Partial<Settings>>(req)
      if ('lan_enabled' in patch) throw new UserError('Use a opção de acesso pelo celular.')
      if (patch.backup_dir) this.backups.checkDir(patch.backup_dir)
      const settings = s.tx(() => s.saveSettings(patch))
      if (patch.backup_dir !== undefined) this.backupWarning = null
      this.rev++
      return this.json(res, 200, { settings, rev: this.rev })
    }
    if (route === 'POST upload') {
      const bytes = await this.body(req, PHOTO_LIMIT)
      const ext = imageExt(bytes)
      if (!ext) throw new UserError('Envie uma imagem JPG, PNG, WebP ou GIF.')
      const name = `${randomUUID()}${ext}`
      writeFileSync(join(this.opts.dataDir, 'arquivos', name), bytes)
      return this.json(res, 200, { url: `/files/${name}` })
    }

    if (remote) throw new UserError('Isso só pode ser feito no computador.', 403)

    if (route === 'GET backups') return this.json(res, 200, { list: this.backups.list(), dir: this.backups.dir })
    if (route === 'POST backups') {
      const name = this.backups.make(s, `manual-${new Date().toTimeString().slice(0, 8).replace(/:/g, '')}`)
      this.backupWarning = this.backups.mirror(name, s.settings().backup_dir)
      return this.json(res, 200, { name, warning: this.backupWarning })
    }
    if (route === 'POST restore') {
      const { name } = await this.read<{ name: string }>(req)
      const from = this.backups.verify(String(name))
      const saved = this.backups.make(s, `antes-de-restaurar-${Date.now()}`)
      const path = s.path
      s.close()
      try {
        for (const x of ['-wal', '-shm']) rmSync(path + x, { force: true })
        copyFileSync(from, path)
      } finally {
        this.store = openStore(this.opts.dataDir)
      }
      this.rev++
      return this.json(res, 200, { saved })
    }
    if (route === 'POST legacy') {
      const tables = readLegacy(await this.body(req, DUMP_LIMIT))
      this.backups.make(s, `antes-de-importar-${Date.now()}`)
      const report = s.tx(() => importLegacy(s, tables))
      s.takeJournal()
      this.rev++
      return this.json(res, 200, report)
    }
    if (a === 'lan') {
      if (req.method === 'POST') {
        const { enabled, renew } = await this.read<{ enabled?: boolean; renew?: boolean }>(req)
        if (renew) this.token(true)
        if (enabled === true) {
          try { await this.openLan() } catch { throw new UserError(`Não consegui abrir a porta ${this.opts.lanPort}. Outro programa pode estar usando.`) }
          s.saveSettings({ lan_enabled: true })
        } else if (enabled === false) { this.closeLan(); s.saveSettings({ lan_enabled: false }) }
      }
      const urls = lanAddresses().map((ip) => `http://${ip}:${this.opts.lanPort}/parear?chave=${this.token()}`)
      return this.json(res, 200, { enabled: !!this.lan, urls: this.lan ? urls : [] })
    }
    throw new UserError('Rota não encontrada.', 404)
  }

  private file(req: IncomingMessage, res: ServerResponse, pathname: string) {
    if (req.method !== 'GET' && req.method !== 'HEAD') throw new UserError('Método não permitido.', 405)
    const upload = pathname.startsWith('/files/')
    const root = upload ? join(this.opts.dataDir, 'arquivos') : this.opts.webDir
    let path: string
    try { path = join(root, decodeURIComponent(upload ? pathname.slice('/files'.length) : pathname)) } catch { throw new UserError('Endereço inválido.', 400) }
    if (path !== root && !path.startsWith(root + sep)) throw new UserError('Endereço inválido.', 400)
    const isFile = (p: string) => existsSync(p) && statSync(p).isFile()
    if (!isFile(path)) {
      if (upload || extname(path)) throw new UserError('Arquivo não encontrado.', 404)
      path = join(root, 'index.html')
      if (!isFile(path)) throw new UserError('O app ainda não foi montado. Rode "npm run build".', 503)
    }
    const immutable = upload || pathname.startsWith('/assets/')
    res.writeHead(200, { ...HEADERS, 'Content-Type': MIME[extname(path).toLowerCase()] ?? 'application/octet-stream', 'Cache-Control': immutable ? 'private, max-age=31536000, immutable' : 'no-cache' })
    if (req.method === 'HEAD') res.end()
    else createReadStream(path).on('error', () => res.destroy()).pipe(res)
  }
}
