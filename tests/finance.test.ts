import { describe, expect, it } from 'vitest'
import { categoryTotals, findSubscriptions, goalStatus, occurrences, outlook, variablePace } from '../shared/finance.ts'
import { moneyRound, parseMoney } from '../shared/numbers.ts'
import { decodeText, matchLines, parseStatement } from '../shared/statement.ts'
import { addMonths, addMonthsToDate, dayInMonth, startOfWeek } from '../shared/dates.ts'
import { row } from './helpers.ts'

const tx = (date: string, amount_cents: number, o = {}) => row('transactions', { description: 'Mercado', date, amount_cents, category_id: 'alimentacao', ...o })
const today = '2026-12-10'

describe('datas e valores', () => {
  it('encaixa dia 31 e vira o ano', () => {
    expect(dayInMonth('2026-02', 31)).toBe('2026-02-28')
    expect(addMonths('2026-11', 3)).toBe('2027-02')
    expect(addMonths('2026-01', -1)).toBe('2025-12')
    expect(addMonthsToDate('2026-01-31', 1)).toBe('2026-02-28')
    expect(startOfWeek('2026-12-20')).toBe('2026-12-14')
  })
  it('lê valores brasileiros', () => {
    expect(['1.234,56', '45', '1.200', '45.90', 'R$ 3,5', 'abc'].map(parseMoney)).toEqual([123456, 4500, 120000, 4590, 350, null])
  })
})

describe('contas fixas', () => {
  const rent = row('recurring', { name: 'Aluguel', amount_cents: 90000, due_day: 31 })
  it('casa pagamento, respeita início e mês curto', () => {
    expect(occurrences([rent], [], '2026-02')).toMatchObject([{ date: '2026-02-28', tx: null }])
    const paid = tx('2026-12-05', 90000, { recurring_id: rent.id })
    expect(occurrences([rent], [paid], '2026-12')[0].tx).toBe(paid)
    expect(occurrences([{ ...rent, start_date: '2027-01-01' }], [], '2026-12')).toEqual([])
  })
  it('semanal gera cada semana; anual só no mês certo', () => {
    expect(occurrences([row('recurring', { name: 'Feira', amount_cents: 1, frequency: 'weekly', due_weekday: 6 })], [], '2026-12')).toHaveLength(4)
    const ipva = row('recurring', { name: 'IPVA', amount_cents: 1, frequency: 'yearly', due_month: 1, due_day: 15 })
    expect(occurrences([ipva], [], '2026-12')).toHaveLength(0)
    expect(occurrences([ipva], [], '2027-01')).toHaveLength(1)
  })
})

describe('previsão do mês', () => {
  const salary = row('recurring', { name: 'Salário', type: 'income', amount_cents: 300000, due_day: 5 })
  const rent = row('recurring', { name: 'Aluguel', amount_cents: 100000, due_day: 20 })
  const txs = [
    tx('2026-12-05', 300000, { type: 'income', recurring_id: salary.id }),
    tx('2026-12-08', 30000), tx('2026-12-10', 2000), tx('2026-12-28', 16000, { status: 'pending' }),
    tx('2026-11-10', 90000), tx('2026-10-10', 93000),
  ]
  it('desconta o que ainda vence e divide pelos dias que faltam', () => {
    const o = outlook({ txs, recurring: [salary, rent], month: '2026-12', today, savingsTarget: 20000 })
    expect(o).toMatchObject({ income: 300000, expense: 32000, incomeExpected: 0, committed: 116000, daysLeft: 22, spentToday: 2000 })
    expect(o.perDay).toBe(Math.round((300000 - 30000 - 116000 - 20000) / 22))
    expect(o.leftToday).toBe(o.perDay! - 2000)
    expect(o.dailyPace).toBe(3000)
    expect(o.projectedBalance).toBe(300000 - 32000 - 116000 - 3000 * 21)
  })
  it('não chuta sem histórico nem sem renda', () => {
    const o = outlook({ txs: [tx('2026-12-02', 5000)], recurring: [], month: '2026-12', today: '2026-12-03' })
    expect(o.dailyPace).toBeNull()
    expect(o.projectedBalance).toBeNull()
    expect(o.perDay).toBeNull()
  })
  it('mês passado mostra o saldo real', () => {
    expect(outlook({ txs, recurring: [salary, rent], month: '2026-11', today })).toMatchObject({ projectedBalance: -90000, daysLeft: 0 })
  })
  it('ritmo ignora contas fixas', () => {
    expect(variablePace([tx('2026-11-01', 30000), tx('2026-11-02', 500000, { recurring_id: 'x' })], '2026-12', today)).toBe(1000)
  })
})

it('compara categoria com o mesmo trecho dos meses anteriores', () => {
  const t = categoryTotals([tx('2026-12-02', 9000), tx('2026-11-03', 3000), tx('2026-11-25', 99999)], '2026-12', today)
  expect(t).toEqual([{ category_id: 'alimentacao', spent: 9000, usual: 3000 }])
})

it('encontra assinatura não cadastrada e ignora compra frequente', () => {
  const sub = ['2026-10-04', '2026-11-04', '2026-12-04'].map((d) => tx(d, 3990, { description: 'NETFLIX.COM 123' }))
  const often = ['2026-10-04', '2026-10-09', '2026-11-04', '2026-12-04'].map((d) => tx(d, 4000, { description: 'Padaria Sol' }))
  expect(findSubscriptions([...sub, ...often], [], today)).toMatchObject([{ description: 'NETFLIX.COM 123', months: 3, day: 4 }])
  expect(findSubscriptions(sub, [row('recurring', { name: 'Netflix com', amount_cents: 1 })], today)).toEqual([])
})

it('cofrinho soma movimentos e calcula o necessário por mês', () => {
  const g = row('goals', { title: 'Bike', target_cents: 100000, deadline: '2027-03-10' })
  const mv = (type: 'deposit' | 'withdraw', amount_cents: number) => row('goal_moves', { goal_id: g.id, type, amount_cents, date: '2026-12-01' })
  const s = goalStatus(g, [mv('deposit', 50000), mv('withdraw', 10000)], today)
  expect(s).toMatchObject({ saved: 40000, ratio: 0.4, done: false })
  expect(s.monthlyNeeded).toBeGreaterThan(19000)
  expect(s.monthlyNeeded).toBeLessThan(21000)
})

describe('extratos', () => {
  const ofx = `OFXHEADER:100\n<OFX><BANKACCTFROM><ACCTID>99\n</BANKACCTFROM><BANKTRANLIST>
<STMTTRN><TRNTYPE>DEBIT<DTPOSTED>20261203120000[-3:BRT]<TRNAMT>-45.90<FITID>a1<MEMO>PADARIA &amp; CIA</STMTTRN>
<STMTTRN><TRNTYPE>CREDIT<DTPOSTED>20261205<TRNAMT>3000,00<FITID>a2<NAME>SALARIO</STMTTRN></BANKTRANLIST></OFX>`
  it('OFX', () => {
    expect(parseStatement(ofx)).toEqual([
      { key: 'ofx:99:a1', date: '2026-12-03', description: 'PADARIA & CIA', amount_cents: 4590, type: 'expense' },
      { key: 'ofx:99:a2', date: '2026-12-05', description: 'SALARIO', amount_cents: 300000, type: 'income' },
    ])
  })
  it('CSV de conta (Nubank) usa o sinal', () => {
    expect(parseStatement('Data,Valor,Identificador,Descrição\n03/12/2026,-45.90,abc,Compra no débito - Padaria\n')).toMatchObject([{ key: 'csv:abc', type: 'expense', amount_cents: 4590 }])
  })
  it('CSV de fatura trata compra positiva como gasto e mantém compras iguais', () => {
    const l = parseStatement('date,title,amount\n2026-12-03,Uber,12.50\n2026-12-03,Uber,12.50\n2026-12-04,Pagamento recebido,-300.00')
    expect(l.map((x) => x.type)).toEqual(['expense', 'expense', 'income'])
    expect(new Set(l.map((x) => x.key)).size).toBe(3)
  })
  it('CSV com ponto e vírgula, aspas e linhas antes do cabeçalho', () => {
    expect(parseStatement('Conta;123\n\nData;Histórico;Valor\n03/12/2026;"PIX; João";"-1.234,56"')).toMatchObject([{ description: 'PIX; João', amount_cents: 123456, type: 'expense' }])
  })
  it('lê acento em Windows-1252 e recusa arquivo sem lançamentos', () => {
    expect(decodeText(new Uint8Array([0x70, 0xe3, 0x6f]))).toBe('pão')
    expect(() => parseStatement('oi;tudo\n1;2')).toThrow(/OFX ou CSV/)
  })
  it('reconhece o que já foi importado ou lançado à mão', () => {
    const lines = parseStatement(ofx)
    const r = matchLines(lines, [tx('2026-12-02', 4590), tx('2026-12-05', 300000, { type: 'income', import_key: 'ofx:99:a2' })])
    expect(r.map((x) => x.status)).toEqual(['similar', 'imported'])
  })
})

it('valor arredondado é o mesmo com sinal trocado', () => {
  const plain = (c: number) => moneyRound(c).replace(/\s/g, ' ')
  expect(plain(13250)).toBe('R$ 133')
  expect(plain(-13250)).toBe('-R$ 133')
  expect(plain(-30)).toBe('R$ 0')
})
