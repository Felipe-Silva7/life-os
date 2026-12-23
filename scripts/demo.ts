/** Abre o app com dados fictícios numa pasta temporária. Nunca toca nos seus dados. Uso: npm run demo */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { App } from '../server/app.ts'
import { create, finishWorkout, logReading, payRecurring, saveCheckin, setHabit } from '../server/ops.ts'
import { addDays, addMonths, dayInMonth, monthOf, todayISO, weekday } from '../shared/dates.ts'

const port = Number(process.env.LIFEOS_PORT ?? 4850)
const app = new App({ dataDir: mkdtempSync(join(tmpdir(), 'lifeos-demo-')), webDir: join(import.meta.dirname, '..', 'dist'), port, lanPort: port + 1 })
const s = app.store
const today = todayISO()
let seed = 7
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const pick = <T>(xs: T[]) => xs[Math.floor(rnd() * xs.length)]
const month = monthOf(today)

s.tx(() => {
  const start = `${addMonths(month, -4)}-01`
  const salary = s.insert('recurring', { name: 'Salário', type: 'income', category_id: 'trabalho', amount_cents: 480000, due_day: 5, start_date: start })
  const bills = [['Aluguel', 'moradia', 120000, 10], ['Internet', 'moradia', 9990, 15], ['Energia', 'moradia', 16000, Math.max(1, +today.slice(8) - 2)], ['Academia', 'saude', 8990, Math.min(28, +today.slice(8) + 2)]]
    .map(([name, category_id, amount_cents, due_day]) => s.insert('recurring', { name, category_id, amount_cents, due_day, start_date: start } as never))
  s.update('categories', 'alimentacao', { budget_cents: 90000 })
  s.update('categories', 'lazer', { budget_cents: 25000 })
  for (let k = -4; k <= 0; k++) {
    const m = addMonths(month, k)
    for (const r of [salary, ...bills]) { const date = dayInMonth(m, r.due_day); if (date < addDays(today, -4)) { const t = payRecurring(s, { recurring_id: r.id, date }); s.update('transactions', t.id, { date }) } }
    const net = dayInMonth(m, 4)
    if (net <= today) s.insert('transactions', { description: 'Netflix', amount_cents: 4490, category_id: 'assinaturas', date: net })
  }
  const shops: [string, string, number, number][] = [['Mercado', 'alimentacao', 4000, 14000], ['Padaria', 'alimentacao', 800, 2500], ['iFood', 'alimentacao', 2800, 6500], ['Uber', 'transporte', 1200, 3500], ['Farmácia', 'saude', 1500, 8000], ['Cinema', 'lazer', 3000, 6000], ['Bar com amigos', 'lazer', 4000, 12000], ['Shopee', 'compras', 3000, 12000]]
  for (let d = start; d <= today; d = addDays(d, 1)) {
    const n = rnd() < 0.55 ? 1 : rnd() < 0.3 ? 2 : 0
    for (let i = 0; i < n; i++) { const [description, category_id, a, b] = pick(shops); s.insert('transactions', { description, category_id, amount_cents: Math.round(a + rnd() * (b - a)), date: d, method: pick(['pix', 'credit', 'debit']) }) }
  }
  const goal = s.insert('goals', { title: 'Bicicleta nova', target_cents: 350000, deadline: addDays(today, 150) })
  for (const k of [100, 70, 40, 10]) s.insert('goal_moves', { goal_id: goal.id, amount_cents: 25000, date: addDays(today, -k) })

  const plans = [['Treino A: peito e tríceps', [['Supino Reto com Barra', 'Peito', 50], ['Supino Inclinado com Barra', 'Peito', 40], ['Tríceps na Polia Alta com Barra / Corda', 'Tríceps', 25]]], ['Treino B: costas e bíceps', [['Puxada Frontal na Polia Alta', 'Costas', 45], ['Remada Curvada com Barra', 'Costas', 40], ['Rosca Direta com Barra', 'Bíceps', 20]]], ['Treino C: pernas', [['Agachamento Livre com Barra', 'Quadríceps', 60], ['Leg Press 45 Graus', 'Quadríceps', 120], ['Stiff / RDL com Barra ou Halteres', 'Posterior', 50]]]] as [string, [string, string, number][]][]
  const made = plans.map(([name, list], position) => {
    const plan = s.insert('workout_plans', { name, position })
    return { plan, ex: list.map(([n, muscle, load_kg], i) => s.insert('plan_exercises', { plan_id: plan.id, name: n, muscle, load_kg, position: i, sets: 3, reps: '8-10' })) }
  })

  const book = s.insert('books', { title: 'Hábitos Atômicos', author: 'James Clear', status: 'reading', total_pages: 320 })
  s.insert('books', { title: 'Sapiens', author: 'Yuval Noah Harari', status: 'queue', total_pages: 464 })
  s.insert('books', { title: 'O Homem Mais Rico da Babilônia', author: 'George S. Clason', status: 'done', total_pages: 160, current_page: 160, rating: 5, end_date: addDays(today, -40) })
  s.insert('quotes', { book_id: book.id, text: 'Exemplo de destaque: melhorar um pouco por dia soma mais do que um grande esforço isolado.', page: 27, favorite: true })
  const moto = s.insert('vehicles', { name: 'Fazer 250', brand: 'Yamaha', type: 'moto', year: 2021, odometer: 11800 })
  s.insert('service_plans', { vehicle_id: moto.id, service: 'Troca de óleo', every_km: 1000, every_months: 6 })
  create(s, 'vehicle_logs', { vehicle_id: moto.id, type: 'service', service: 'Troca de óleo', date: addDays(today, -58), km: 12000, cost_cents: 9000 } as never)
  for (let i = 5; i >= 0; i--) create(s, 'vehicle_logs', { vehicle_id: moto.id, type: 'fuel', date: addDays(today, -i * 10 - 2), km: 12050 + (5 - i) * 175, liters: 5.6 + rnd(), cost_cents: 3700 + Math.round(rnd() * 500) } as never)

  let k = 0
  for (let i = 75; i >= 0; i--) {
    const date = addDays(today, -i)
    const gym = [1, 2, 4, 5].includes(weekday(date)) && rnd() < 0.85 && i > 0
    if (gym) {
      const { plan, ex } = made[k % 3]
      const lift = Math.floor(k / 9)
      finishWorkout(s, { session: { plan_id: plan.id, name: plan.name, date, minutes: 45 + Math.round(rnd() * 25) }, sets: ex.flatMap((e) => [1, 2, 3].map((set_no) => ({ exercise_id: e.id, exercise_name: e.name, muscle: e.muscle, set_no, reps: Math.min(10, 8 + (Math.floor(k / 3) % 3)), load_kg: e.load_kg + lift * 2.5 }))) })
      k++
    }
    if (weekday(date) === 6 && rnd() < 0.7) s.insert('activities', { date, type: 'pedal', km: Math.round(12 + rnd() * 20), minutes: Math.round(45 + rnd() * 50) })
    if (rnd() < 0.7 && i > 0 && book.current_page < 300) logReading(s, { book_id: book.id, date, pages: 2 + Math.floor(rnd() * 5) })
    if (rnd() < 0.85 || i < 9) setHabit(s, { habit_id: 'creatina', date, value: i ? 1 : 0 })
    if (rnd() < 0.7) setHabit(s, { habit_id: 'whey', date, value: 1 })
    setHabit(s, { habit_id: 'agua', date, value: i ? 1.5 + Math.round(rnd() * 8) / 4 : 1.25 })
    if (i > 0) { const sleep = 5.5 + rnd() * 3; saveCheckin(s, { date, sleep_hours: Math.round(sleep * 2) / 2, energy: Math.min(5, Math.round((gym ? 3.6 : 2.6) + rnd())), mood: Math.min(5, Math.round((sleep >= 7 ? 3.4 : 2.7) + rnd())), note: i % 9 === 1 ? 'Dia puxado, mas rendeu.' : null }) }
    if (i % 7 === 0) s.insert('measurements', { date, weight_kg: Math.round((80.5 - (75 - i) * 0.035 + rnd() * 0.5) * 10) / 10, waist: i % 28 === 0 ? 88 - (75 - i) * 0.02 : null })
  }
})
s.takeJournal()
await app.listen()
console.log(`Demonstração em http://localhost:${port} (dados fictícios, pasta temporária)`)
