/** Dinheiro é sempre inteiro em centavos: somas nunca acumulam erro de ponto flutuante. */
const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const brl0 = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 })

export const money = (cents: number) => brl.format(cents / 100)
/** Arredonda pelo valor absoluto, para um gasto e o saldo negativo dele mostrarem o mesmo número. */
export const moneyRound = (cents: number) => brl0.format(Math.sign(cents) * Math.round(Math.abs(cents) / 100) || 0)
export const num = (n: number, digits = 1) => new Intl.NumberFormat('pt-BR', { maximumFractionDigits: digits }).format(n)
export const percent = (ratio: number) => `${Math.round(ratio * 100)}%`
export const plural = (n: number, one: string, many: string) => `${num(n)} ${Math.abs(n) === 1 ? one : many}`

/** Lê "1.234,56", "1234.56", "45", "1.200" e "R$ 45,9". Devolve null quando não é número. */
export function parseNumber(input: string): number | null {
  let s = input.replace(/r\$|\s/gi, '')
  if (!/^[+-]?[\d.,]*\d[\d.,]*$/.test(s)) return null
  const comma = s.lastIndexOf(',')
  const dot = s.lastIndexOf('.')
  if (comma > dot) s = s.replace(/\./g, '').replace(',', '.')
  else if (comma >= 0) s = s.replace(/,/g, '')
  else if (/^[+-]?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '')
  const n = Number(s)
  return Number.isFinite(n) ? n : null
}

export const parseMoney = (input: string): number | null => {
  const n = parseNumber(input)
  return n === null ? null : Math.round(n * 100)
}

export const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)
export const mean = (xs: number[]) => (xs.length ? sum(xs) / xs.length : 0)
export function median(xs: number[]) {
  if (!xs.length) return 0
  const s = [...xs].sort((a, b) => a - b)
  const m = s.length >> 1
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}
export const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n))

export const normalize = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
