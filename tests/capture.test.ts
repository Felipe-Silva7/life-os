import { describe, expect, it } from 'vitest'
import { splitPhrases, understand } from '../shared/capture.ts'
import { data, row } from './helpers.ts'

const today = '2026-12-23' // quarta
const ctx = {
  ...data({
    books: [row('books', { id: 'b1', title: 'Hábitos Atômicos', status: 'reading' }), row('books', { id: 'b2', title: 'Sapiens', status: 'queue' })],
    vehicles: [row('vehicles', { id: 'v1', name: 'Fazer 250', type: 'moto' }), row('vehicles', { id: 'v2', name: 'Gol', type: 'carro' })],
  }),
  today,
}
const one = (s: string) => {
  const r = understand(s, ctx)
  expect(r.ignored).toEqual([])
  expect(r.items).toHaveLength(1)
  return r.items[0].intent
}
const tx = (s: string) => {
  const i = one(s)
  if (i.kind !== 'transaction') throw new Error(`esperava lançamento, veio ${i.kind}`)
  return { ...i.draft, installments: i.installments }
}

describe('dinheiro', () => {
  it.each([
    ['gastei 45,90 no mercado ontem', { amount_cents: 4590, description: 'Mercado', date: '2026-12-22', category_id: 'alimentacao', type: 'expense' }],
    ['paguei 120 de luz', { amount_cents: 12000, description: 'Luz', category_id: 'moradia' }],
    ['uber 23', { amount_cents: 2300, description: 'Uber', category_id: 'transporte' }],
    ['R$ 1.234,56 aluguel', { amount_cents: 123456, description: 'Aluguel', category_id: 'moradia' }],
    ['recebi 3 mil de salário', { amount_cents: 300000, type: 'income', category_id: 'trabalho' }],
    ['comprei pão e leite 12 reais', { amount_cents: 1200, category_id: 'outros' }],
    ['almoço 32 no crédito', { amount_cents: 3200, method: 'credit', category_id: 'alimentacao', description: 'Almoço' }],
    ['gastei 50 na farmácia dia 12', { amount_cents: 5000, date: '2026-12-12', category_id: 'saude' }],
    ['cinema 40 sábado', { amount_cents: 4000, date: '2026-12-19', category_id: 'lazer' }],
    ['ifood 38,5 em 20/12', { amount_cents: 3850, date: '2026-12-20' }],
    ['creatina 80 reais', { amount_cents: 8000, category_id: 'saude' }],
  ])('%s', (s, want) => expect(tx(s)).toMatchObject(want))

  it('divide parcelas pelo total ou multiplica pelo valor de cada uma', () => {
    expect(tx('comprei tênis 300 em 3x')).toMatchObject({ amount_cents: 30000, installments: 3, method: 'credit', description: 'Tênis' })
    expect(tx('tênis 3x de 100')).toMatchObject({ amount_cents: 30000, installments: 3 })
  })
  it('aprende com o histórico em vez da palavra conhecida', () => {
    const transactions = [1, 2].map(() => row('transactions', { description: 'Uber', amount_cents: 1, date: today, category_id: 'lazer' }))
    const i = understand('uber 20', { ...ctx, transactions }).items[0].intent
    expect(i.kind === 'transaction' && i.draft.category_id).toBe('lazer')
  })
  it('data futura vira pendente', () => expect(tx('aluguel 900 dia 28/12')).toMatchObject({ status: 'pending', date: '2026-12-28' }))
})

describe('outras áreas', () => {
  it.each([
    ['bebi 500ml de água', { kind: 'habit', habit_id: 'agua', value: 0.5, mode: 'add' }],
    ['bebi 2 litros', { kind: 'habit', habit_id: 'agua', value: 2 }],
    ['tomei 2 copos de água', { kind: 'habit', habit_id: 'agua', value: 0.5 }],
    ['tomei creatina', { kind: 'habit', habit_id: 'creatina', value: 1, mode: 'set' }],
    ['tomei whey ontem', { kind: 'habit', habit_id: 'whey', date: '2026-12-22' }],
    ['treinei', { kind: 'habit', habit_id: 'treino' }],
    ['li 20 páginas', { kind: 'reading', book_id: 'b1', pages: 20 }],
    ['li sapiens até a página 90', { kind: 'reading', book_id: 'b2', page_end: 90 }],
    ['pedalei 18,5 km em 1h10', { kind: 'activity', type: 'pedal', km: 18.5, minutes: 70 }],
    ['peso 78,4', { kind: 'measurement', weight_kg: 78.4 }],
    ['dormi 7h30', { kind: 'checkin', sleep_hours: 7.5 }],
    ['dormi 6 horas e meia', { kind: 'checkin', sleep_hours: 6.5 }],
    ['humor 4', { kind: 'checkin', mood: 4 }],
    ['energia baixa', { kind: 'checkin', energy: 2 }],
  ])('%s', (s, want) => expect(one(s)).toMatchObject(want))

  it('abastecimento separa valor, litros e quilometragem', () => {
    expect(one('abasteci a fazer 60 reais 10,2 litros com 12.500 km')).toMatchObject({ kind: 'vehicle', draft: { vehicle_id: 'v1', type: 'fuel', cost_cents: 6000, liters: 10.2, km: 12500 } })
    expect(one('troca de óleo do gol 180')).toMatchObject({ kind: 'vehicle', draft: { vehicle_id: 'v2', type: 'service', service: 'Troca de óleo', cost_cents: 18000 } })
  })
  it('nota vai inteira para o diário', () => expect(one('nota: dia bom, gastei 0 e descansei')).toMatchObject({ kind: 'checkin', note: 'dia bom, gastei 0 e descansei' }))
})

describe('várias coisas numa frase', () => {
  it('separa e mantém a data dita antes', () => {
    const r = understand('ontem gastei 45,90 no mercado, bebi 500ml e li 20 páginas', ctx)
    expect(r.items.map((i) => i.intent.kind)).toEqual(['transaction', 'habit', 'reading'])
    expect(r.items.every((i) => 'date' in i.intent ? i.intent.date === '2026-12-22' : i.intent.kind === 'transaction' && i.intent.draft.date === '2026-12-22')).toBe(true)
  })
  it('não quebra decimais nem duração', () => {
    expect(splitPhrases('gastei 45,90 no mercado')).toEqual(['gastei 45,90 no mercado'])
    expect(splitPhrases('pedalei 1h e 30min')).toEqual(['pedalei 1h e 30min'])
  })
  it('não inventa: devolve o que não entendeu', () => {
    expect(understand('45', ctx)).toEqual({ items: [], ignored: ['45'] })
    expect(understand('preciso ligar pro banco', ctx).ignored).toEqual(['preciso ligar pro banco'])
  })
})
