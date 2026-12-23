/**
 * Entende frases como "gastei 45,90 no mercado ontem, bebi 500ml e li 20 páginas".
 * São regras, não IA na nuvem: resposta instantânea, sem custo e sem mandar nada para fora.
 */
import type { Data, Draft, Row } from './entities.ts'
import { ACTIVITY_TYPES } from './entities.ts'
import { addDays, isISODate, relativeDay, weekday, formatShort, type ISODate } from './dates.ts'
import { classifier } from './finance.ts'
import { money, normalize, num, parseNumber } from './numbers.ts'

export type Intent =
  | { kind: 'transaction'; draft: Draft<'transactions'> & { description: string; amount_cents: number; type: 'expense' | 'income'; date: ISODate }; installments: number }
  | { kind: 'habit'; habit_id: string; date: ISODate; value: number; mode: 'add' | 'set' }
  | { kind: 'reading'; book_id: string; date: ISODate; pages?: number; page_end?: number; minutes?: number }
  | { kind: 'activity'; date: ISODate; type: (typeof ACTIVITY_TYPES)[number]; km: number | null; minutes: number | null }
  | { kind: 'measurement'; date: ISODate; weight_kg: number }
  | { kind: 'checkin'; date: ISODate; sleep_hours?: number; mood?: number; energy?: number; note?: string }
  | { kind: 'vehicle'; date: ISODate; draft: Draft<'vehicle_logs'> & { vehicle_id: string; type: 'fuel' | 'service' } }

export interface Understood { intent: Intent; area: 'money' | 'body' | 'mind' | 'garage'; title: string; detail: string }
export interface CaptureResult { items: Understood[]; ignored: string[] }

type Context = Pick<Data, 'categories' | 'transactions' | 'habits' | 'books' | 'vehicles'> & { today: ISODate; /** Dia aberto na tela: vale quando a frase não diz a data. */ day?: ISODate }

const NUM = '(\\d+(?:[.,]\\d+)*)'
const DATE_WORDS: Record<string, number> = { hoje: 0, ontem: -1, anteontem: -2 }
const DOW: Record<string, number> = { domingo: 0, segunda: 1, terca: 2, quarta: 3, quinta: 4, sexta: 5, sabado: 6 }

function takeDate(s: string, today: ISODate): { date: ISODate | null; rest: string } {
  const cut = (m: RegExpExecArray) => `${s.slice(0, m.index)} ${s.slice(m.index + m[0].length)}`.replace(/\s+/g, ' ').trim()
  let m = /\b(anteontem|ontem|hoje)\b/.exec(s)
  if (m) return { date: addDays(today, DATE_WORDS[m[1]]), rest: cut(m) }
  m = /\b(?:em |no dia |dia )?(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/.exec(s)
  if (m) {
    const year = m[3] ? (m[3].length === 2 ? `20${m[3]}` : m[3]) : today.slice(0, 4)
    const make = (y: string) => `${y}-${m![2].padStart(2, '0')}-${m![1].padStart(2, '0')}`
    let iso = make(year)
    if (!m[3] && iso > addDays(today, 60)) iso = make(String(+year - 1))
    if (isISODate(iso)) return { date: iso, rest: cut(m) }
  }
  m = /\b(?:no )?dia (\d{1,2})\b/.exec(s)
  if (m) {
    let iso = `${today.slice(0, 8)}${m[1].padStart(2, '0')}`
    if (iso > today) iso = `${addDays(`${today.slice(0, 7)}-01`, -1).slice(0, 8)}${m[1].padStart(2, '0')}`
    if (isISODate(iso)) return { date: iso, rest: cut(m) }
  }
  m = /\b(?:na |no )?(domingo|segunda|terca|quarta|quinta|sexta|sabado)(?:-feira)?(?: passad[ao])?\b/.exec(s)
  if (m) return { date: addDays(today, -(((weekday(today) - DOW[m[1]] + 6) % 7) + 1)), rest: cut(m) }
  return { date: null, rest: s }
}

function takeAmount(s: string): { cents: number; rest: string } | null {
  const done = (m: RegExpExecArray, n: number | null, times = 1) =>
    n && n > 0 ? { cents: Math.round(n * times * 100), rest: `${s.slice(0, m.index)} ${s.slice(m.index + m[0].length)}`.replace(/\s+/g, ' ').trim() } : null
  let m = new RegExp(`(?:r\\$ ?)?${NUM} ?mil\\b(?: reais| conto| pila)?`).exec(s)
  if (m) return done(m, parseNumber(m[1]), 1000)
  m = new RegExp(`r\\$ ?${NUM}`).exec(s) ?? new RegExp(`${NUM} ?(?:reais|real|conto|contos|pila|pilas)\\b`).exec(s)
  if (m) return done(m, parseNumber(m[1]))
  m = new RegExp(`(?<![\\w])${NUM}(?![\\w/%])`).exec(s)
  return m && done(m, parseNumber(m[1]))
}

const EXPENSE = /\b(gastei|gasto|paguei|comprei|compra de|torrei|deixei|custou|saiu)\b/
const INCOME = /\b(recebi|ganhei|entrou|caiu|vendi|salario|faturei)\b/
const METHOD: [RegExp, Row<'transactions'>['method']][] = [
  [/\b(?:no |de |com |via )?pix\b/, 'pix'], [/\b(?:no |com )?(?:cartao de )?credito\b/, 'credit'], [/\b(?:no |com )?(?:cartao de )?debito\b/, 'debit'],
  [/\b(?:em |no )?dinheiro\b/, 'cash'], [/\b(?:no |por )?boleto\b/, 'boleto'], [/\b(?:no |com )?cartao\b/, 'credit'],
]
const ACTIVITY: [RegExp, (typeof ACTIVITY_TYPES)[number]][] = [
  [/\b(pedalei|pedal|bike|bicicleta)\b/, 'pedal'], [/\b(corri|corrida)\b/, 'corrida'], [/\b(caminhei|caminhada|andei)\b/, 'caminhada'], [/\b(nadei|natacao)\b/, 'natação'],
]
const SERVICES: [RegExp, string][] = [
  [/troca de oleo|troquei (?:o )?oleo/, 'Troca de óleo'], [/pneus?/, 'Pneu'], [/relacao|corrente/, 'Relação'], [/pastilhas?|freios?/, 'Freios'],
  [/revisao/, 'Revisão'], [/bateria/, 'Bateria'], [/filtro/, 'Filtro'], [/alinhamento|balanceamento/, 'Alinhamento'],
]
const MOODS: [RegExp, number][] = [[/pessim|horrivel/, 1], [/ruim|mal\b|baix/, 2], [/normal|medi|ok\b|mais ou menos/, 3], [/bo[am]\b|bem\b|alt/, 4], [/otim|excelente|incrivel/, 5]]

function minutesIn(s: string): number | null {
  let m = /(\d+) ?h(?:oras?)?(?: ?e? ?(\d{1,2}) ?(?:min(?:utos?)?)?)?\b/.exec(s)
  if (m) return +m[1] * 60 + +(m[2] ?? 0)
  m = /(\d+) ?min(?:utos?)?\b/.exec(s)
  return m ? +m[1] : null
}
const hoursIn = (s: string): number | null => {
  const dec = new RegExp(`${NUM} ?(?:h|horas?)\\b`).exec(s)
  if (dec && /[.,]/.test(dec[1])) return parseNumber(dec[1])
  const min = minutesIn(s)
  if (min !== null) return min / 60 + (/hora e meia|horas e meia|h e meia/.test(s) ? 0.5 : 0)
  return null
}
const near = (s: string, unit: string) => {
  const m = new RegExp(`${NUM} ?(?:${unit})\\b`).exec(s)
  return m ? parseNumber(m[1]) : null
}

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/** Recupera a grafia original (com acento e maiúscula) de um trecho normalizado. */
function original(source: string, fragment: string): string {
  return fragment.split(' ').map((w) => {
    const hit = source.split(/\s+/).find((o) => normalize(o).replace(/[^\w-]/g, '') === w)
    return hit ? hit.replace(/[,.;:!?]+$/, '') : w
  }).join(' ')
}

export function understand(input: string, ctx: Context): CaptureResult {
  const classify = classifier(ctx.transactions, ctx.categories)
  const items: Understood[] = []
  const ignored: string[] = []
  // A data dita uma vez vale para o que vem depois: "ontem gastei 20 no lanche e bebi 2L".
  let carried = ctx.day ?? ctx.today

  const note = /^\s*(?:nota|anotar|anota|diario)\s*:\s*(.+)$/is.exec(input)
  if (note) {
    items.push({ intent: { kind: 'checkin', date: ctx.day ?? ctx.today, note: note[1].trim() }, area: 'mind', title: 'Diário', detail: note[1].trim() })
    return { items, ignored }
  }

  for (const raw of splitPhrases(input)) {
    const { date: said, rest } = takeDate(normalize(raw).replace(/\s+/g, ' ').trim(), ctx.today)
    if (said) carried = said
    const got = parsePhrase(rest, raw, carried, ctx, classify)
    if (got) items.push(got)
    else if (rest) ignored.push(raw.trim())
  }
  return { items, ignored }
}

/** Separa em frases, sem quebrar decimais ("45,90") nem descrições ("pão e leite"). */
export function splitPhrases(input: string): string[] {
  const starts = '(?:gastei|paguei|comprei|recebi|ganhei|bebi|tomei|li|treinei|pedalei|corri|caminhei|nadei|andei|dormi|peso|pesei|abasteci|troquei|humor|energia|fiz|vendi|entrou|caiu|ontem|anteontem|hoje|acordei|r\\$|\\d+(?!\\d*\\s*min))'
  return input
    .split(new RegExp(`;|\\n|,(?!\\d)|\\.(?=\\s)|\\s+e\\s+(?=${starts})`, 'iu'))
    .map((s) => s.trim()).filter(Boolean)
}

function parsePhrase(s: string, raw: string, date: ISODate, ctx: Context, classify: ReturnType<typeof classifier>): Understood | null {
  const when = date === ctx.today ? '' : ` · ${Math.abs(+new Date(date) - +new Date(ctx.today)) < 7 * 864e5 ? relativeDay(date, ctx.today) : formatShort(date)}`

  // Garagem: abastecimento e serviço
  const service = SERVICES.find(([re]) => re.test(s))
  const fuel = /\babastec|\b(gasolina|etanol|alcool|combustivel)\b/.test(s)
  if (ctx.vehicles.length && (fuel || (service && /\b(troca|troquei|fiz|revisao|arrumei|coloquei)\b/.test(s)))) {
    const vehicle = ctx.vehicles.find((v) => normalize(v.name).split(/\s+/).some((w) => w.length > 2 && s.includes(w))) ?? ctx.vehicles.find((v) => s.includes(v.type)) ?? ctx.vehicles[0]
    const liters = near(s, 'l|litros?')
    const kmText = new RegExp(`(?:(?:com|aos|nos|km) )?${NUM} ?km\\b|\\bkm ${NUM}`).exec(s)
    const km = kmText ? parseNumber(kmText[1] ?? kmText[2]) : null
    const left = s.replace(kmText?.[0] ?? '', ' ').replace(new RegExp(`${NUM} ?(?:l|litros?)\\b`), ' ')
    const cost = takeAmount(left)
    if (cost || liters) {
      const type = fuel ? 'fuel' : 'service'
      return {
        area: 'garage', title: `${type === 'fuel' ? 'Abastecimento' : service![1]} · ${vehicle.name}`,
        detail: [cost && money(cost.cents), liters && `${num(liters, 2)} L`, km && `${num(km, 0)} km`].filter(Boolean).join(' · ') + when,
        intent: { kind: 'vehicle', date, draft: { vehicle_id: vehicle.id, type, date, cost_cents: cost?.cents ?? null, liters: type === 'fuel' ? liters : null, km: km === null ? null : Math.round(km), service: type === 'service' ? service![1] : null } },
      }
    }
  }

  // Sono, humor e energia
  if (/\b(dormi|sono de)\b/.test(s)) {
    const h = hoursIn(s) ?? near(s, 'horas?|h') ?? (/dormi (\d+(?:[.,]\d+)?)$/.exec(s) ? parseNumber(/dormi (\d+(?:[.,]\d+)?)$/.exec(s)![1]) : null)
    if (h && h <= 24) return { area: 'body', title: 'Sono', detail: `${num(h)} h${when}`, intent: { kind: 'checkin', date, sleep_hours: Math.round(h * 100) / 100 } }
  }
  const feel = /\b(humor|energia)\b/.exec(s)
  if (feel) {
    const n = /\b([1-5])\b/.exec(s)
    const score = n ? +n[1] : MOODS.find(([re]) => re.test(s))?.[1]
    if (score) return { area: 'body', title: capitalize(feel[1]), detail: `${score} de 5${when}`, intent: { kind: 'checkin', date, [feel[1] === 'humor' ? 'mood' : 'energy']: score } }
  }

  // Peso
  const weight = /\b(peso|pesei|pesando|balanca)\b/.test(s) && (near(s, 'kg|quilos?|kilos?') ?? parseNumber(/(\d+(?:[.,]\d+)?)/.exec(s)?.[1] ?? ''))
  if (weight && weight >= 25 && weight <= 350) return { area: 'body', title: 'Peso', detail: `${num(weight)} kg${when}`, intent: { kind: 'measurement', date, weight_kg: weight } }

  // Leitura
  if (/\b(li|leitura|lendo)\b/.test(s) || /\bpaginas?\b/.test(s)) {
    const book = pickBook(s, ctx.books)
    const upTo = /(?:ate|pagina|pag\.?) (?:a )?(?:pagina |pag\.? )?(\d+)/.exec(s)
    const pages = near(s, 'paginas?|pags?|pgs?')
    const minutes = minutesIn(s)
    if (book && (pages || upTo)) {
      const intent = { kind: 'reading' as const, book_id: book.id, date, ...(pages ? { pages: Math.round(pages) } : { page_end: +upTo![1] }), ...(minutes ? { minutes } : {}) }
      return { area: 'mind', title: `Leitura · ${book.title}`, detail: (pages ? `${num(pages, 0)} páginas` : `até a página ${upTo![1]}`) + when, intent }
    }
  }

  // Pedal, corrida, caminhada
  const act = ACTIVITY.find(([re]) => re.test(s))
  if (act && !EXPENSE.test(s)) {
    const km = near(s, 'km|quilometros?')
    const minutes = minutesIn(s)
    if (km || minutes) return { area: 'body', title: capitalize(act[1]), detail: [km && `${num(km)} km`, minutes && `${minutes} min`].filter(Boolean).join(' · ') + when, intent: { kind: 'activity', date, type: act[1], km, minutes } }
  }

  // Hábitos pelo nome
  if (!EXPENSE.test(s) && !INCOME.test(s)) {
    for (const h of ctx.habits) {
      if (h.archived) continue
      const name = normalize(h.name)
      const named = name.split(/\s+/).some((w) => w.length > 2 && new RegExp(`\\b${w.replace(/[^\w]/g, '')}`).test(s))
      if (h.kind === 'amount') {
        const isWater = /agua/.test(name)
        if (!named && !(isWater && /\b(bebi|tomei)\b/.test(s))) continue
        const ml = near(s, 'ml')
        const liters = near(s, 'l|litros?')
        const cups = near(s, 'copos?')
        const inL = ml !== null ? ml / 1000 : liters ?? (cups !== null ? cups * 0.25 : null)
        const unit = normalize(h.unit ?? '')
        const value = unit === 'l' ? inL : unit === 'ml' ? (inL === null ? null : inL * 1000) : unit.startsWith('min') ? minutesIn(s) : parseNumber(/(\d+(?:[.,]\d+)?)/.exec(s)?.[1] ?? '')
        if (value) return { area: 'body', title: h.name, detail: `+${num(value, 2)} ${h.unit ?? ''}`.trim() + when, intent: { kind: 'habit', habit_id: h.id, date, value, mode: 'add' } }
      } else if (named || (h.source === 'workout' && /\btreinei\b/.test(s))) {
        // "creatina 80 reais" é compra; "tomei creatina" é hábito.
        if (/\d/.test(s) && !/\b(tomei|fiz|treinei)\b/.test(s)) continue
        return { area: 'body', title: h.name, detail: `feito${when}`, intent: { kind: 'habit', habit_id: h.id, date, value: 1, mode: 'set' } }
      }
    }
  }

  // Dinheiro
  const type = INCOME.test(s) ? 'income' : 'expense'
  let text = s
  let installments = 1
  const each = new RegExp(`(\\d{1,2}) ?(?:x|vezes)(?: de)? (?:r\\$ ?)?${NUM}`).exec(text)
  const split = /\b(?:em |por )?(\d{1,2}) ?(?:x|vezes)\b/.exec(text)
  let amount: ReturnType<typeof takeAmount>
  if (each) {
    installments = +each[1]
    const n = parseNumber(each[2])
    amount = n ? { cents: Math.round(n * 100) * installments, rest: text.replace(each[0], ' ').replace(/\b(em|reais)\s*$/, '') } : null
  } else {
    if (split) { installments = +split[1]; text = text.replace(split[0], ' ') }
    amount = takeAmount(text)
  }
  if (!amount) return null
  text = amount.rest
  let method: Row<'transactions'>['method'] = installments > 1 ? 'credit' : 'pix'
  for (const [re, m] of METHOD) if (re.test(text)) { method = m; text = text.replace(re, ' '); break }
  text = text.replace(EXPENSE, ' ').replace(/\b(recebi|ganhei|entrou|caiu|faturei)\b/, ' ').replace(/\breais\b/g, ' ').replace(/\s+/g, ' ').trim()
    .replace(/^(?:(?:um|uma|uns|umas|de|do|da|no|na|nos|nas|com|em|o|a|pelo|pela|por) )+/, '').replace(/(?: (?:de|do|da|no|na|com|em|por|e))+$/, '').trim()
  // Só um número solto não diz o que é; melhor perguntar do que gravar errado.
  if (!text && !EXPENSE.test(s) && !INCOME.test(s)) return null
  const description = text ? capitalize(original(raw, text)) : type === 'income' ? 'Recebimento' : 'Gasto'
  const category_id = classify(description, type)
  const cat = ctx.categories.find((c) => c.id === category_id)?.name
  return {
    area: 'money', title: `${type === 'income' ? 'Entrada' : 'Gasto'} · ${description}`,
    detail: [money(amount.cents) + (installments > 1 ? ` em ${installments}x` : ''), cat].filter(Boolean).join(' · ') + when,
    intent: { kind: 'transaction', installments: Math.max(1, Math.min(installments, 60)), draft: { description, amount_cents: amount.cents, type, date, category_id, method, status: date > ctx.today ? 'pending' : 'paid' } },
  }
}

function pickBook(s: string, books: Row<'books'>[]) {
  const words = (b: Row<'books'>) => normalize(b.title).split(/\W+/).filter((w) => w.length > 3)
  const named = books.filter((b) => b.status !== 'done').map((b) => ({ b, hits: words(b).filter((w) => s.includes(w)).length })).sort((a, b) => b.hits - a.hits)[0]
  if (named?.hits) return named.b
  return books.find((b) => b.status === 'reading') ?? null
}
