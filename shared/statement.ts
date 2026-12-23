/** Leitura de extratos OFX e CSV dos bancos brasileiros. Tudo acontece na sua máquina. */
import { parseNumber, normalize } from './numbers.ts'
import { diffDays, isISODate, type ISODate } from './dates.ts'
import type { Tx } from './finance.ts'

export interface StatementLine {
  key: string
  date: ISODate
  description: string
  amount_cents: number
  type: 'expense' | 'income'
}

export function decodeText(bytes: Uint8Array): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    return new TextDecoder('windows-1252').decode(bytes)
  }
}

export function parseStatement(content: string): StatementLine[] {
  const lines = /<OFX>|<STMTTRN>/i.test(content) ? parseOFX(content) : parseCSV(content)
  if (!lines.length) throw new Error('Não encontrei lançamentos neste arquivo. Exporte o extrato do banco em OFX ou CSV e tente de novo.')
  return lines
}

const unescape = (s: string) =>
  s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim()

function parseOFX(content: string): StatementLine[] {
  const out: StatementLine[] = []
  const account = /<ACCTID>([^<\r\n]+)/i.exec(content)?.[1].trim() ?? ''
  for (const block of content.split(/<STMTTRN>/i).slice(1)) {
    const body = block.split(/<\/STMTTRN>|<\/BANKTRANLIST>/i)[0]
    const tag = (n: string) => unescape(new RegExp(`<${n}>([^<\\r\\n]*)`, 'i').exec(body)?.[1] ?? '')
    const d = tag('DTPOSTED')
    const date = `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6, 8)}`
    const amount = parseNumber(tag('TRNAMT'))
    if (!isISODate(date) || !amount) continue
    const description = tag('MEMO') || tag('NAME') || 'Lançamento'
    out.push(line(date, description, amount, `ofx:${account}:${tag('FITID') || `${date}:${amount}:${description}`}`))
  }
  return dedupeKeys(out)
}

const line = (date: ISODate, description: string, signed: number, key: string): StatementLine => ({
  key: key.slice(0, 300), date, description: description.slice(0, 200), amount_cents: Math.abs(Math.round(signed * 100)), type: signed < 0 ? 'expense' : 'income',
})

/** Duas compras idênticas no mesmo dia são legítimas: numera para não sumir com nenhuma. */
function dedupeKeys(lines: StatementLine[]) {
  const seen = new Map<string, number>()
  return lines.map((l) => {
    const n = (seen.get(l.key) ?? 0) + 1
    seen.set(l.key, n)
    return n > 1 ? { ...l, key: `${l.key}#${n}` } : l
  })
}

export function splitCSV(content: string, sep: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let quoted = false
  for (let i = 0; i < content.length; i++) {
    const c = content[i]
    if (quoted) {
      if (c === '"' && content[i + 1] === '"') { cell += '"'; i++ }
      else if (c === '"') quoted = false
      else cell += c
    } else if (c === '"') quoted = true
    else if (c === sep) { row.push(cell.trim()); cell = '' }
    else if (c === '\n') { row.push(cell.trim()); rows.push(row); row = []; cell = '' }
    else if (c !== '\r') cell += c
  }
  if (cell || row.length) { row.push(cell.trim()); rows.push(row) }
  return rows.filter((r) => r.some(Boolean))
}

function csvDate(s: string): ISODate | null {
  let m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s)
  if (m) return isISODate(m[0]) ? m[0] : null
  m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})/.exec(s)
  if (!m) return null
  const iso = `${m[3].length === 2 ? `20${m[3]}` : m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`
  return isISODate(iso) ? iso : null
}

function parseCSV(content: string): StatementLine[] {
  const text = content.replace(/^\uFEFF/, '')
  const sample = text.split('\n').slice(0, 15).join('\n')
  const sep = [';', '\t', ','].map((s) => [s, sample.split(s).length] as const).sort((a, b) => b[1] - a[1])[0][0]
  const rows = splitCSV(text, sep)
  const headerAt = rows.findIndex((r) => {
    const h = r.map(normalize)
    return h.some((c) => /^(data|date)/.test(c)) && h.some((c) => /valor|amount|credito|debito/.test(c))
  })
  if (headerAt < 0) return []
  const header = rows[headerAt].map(normalize)
  const col = (re: RegExp) => header.findIndex((h) => re.test(h))
  const cDate = col(/^(data|date)/)
  const cDesc = [/descricao|description|title|titulo/, /historico|lancamento|estabelecimento|memo|detalhe/].map(col).find((i) => i >= 0) ?? -1
  const cAmount = col(/valor|amount/)
  const cCredit = col(/^credito/)
  const cDebit = col(/^debito/)
  const cId = col(/identificador|^id$/)
  // Fatura de cartão (ex.: Nubank "date,title,amount"): compra vem positiva.
  const isCard = header.includes('title') && header.includes('amount') || header.some((h) => /estabelecimento|portador|parcela/.test(h))
  const out: StatementLine[] = []
  for (const r of rows.slice(headerAt + 1)) {
    const date = csvDate(r[cDate] ?? '')
    if (!date) continue
    let amount = cAmount >= 0 ? parseNumber(r[cAmount] ?? '') : null
    if (cAmount < 0) amount = (parseNumber(r[cCredit] ?? '') ?? 0) - Math.abs(parseNumber(r[cDebit] ?? '') ?? 0)
    if (!amount) continue
    if (isCard) amount = -amount
    const description = (cDesc >= 0 && r[cDesc]) || 'Lançamento'
    const id = cId >= 0 && r[cId]
    out.push(line(date, description, amount, `csv:${id || `${date}:${Math.round(amount * 100)}:${normalize(description)}`}`))
  }
  return dedupeKeys(out)
}

export type LineStatus = 'new' | 'imported' | 'similar'

/** Marca o que já foi importado e o que parece já ter sido lançado à mão. */
export function matchLines(lines: StatementLine[], txs: Tx[]): { line: StatementLine; status: LineStatus; match: Tx | null }[] {
  const byKey = new Map(txs.filter((t) => t.import_key).map((t) => [t.import_key!, t]))
  const manual = txs.filter((t) => !t.import_key)
  const used = new Set<string>()
  return lines.map((l) => {
    const same = byKey.get(l.key)
    if (same) return { line: l, status: 'imported', match: same }
    const near = manual.find((t) => !used.has(t.id) && t.type === l.type && t.amount_cents === l.amount_cents && Math.abs(diffDays(t.date, l.date)) <= 3)
    if (near) used.add(near.id)
    return { line: l, status: near ? 'similar' : 'new', match: near ?? null }
  })
}
