import { useState } from 'react'
import { Search } from 'lucide-react'
import { ACTIVITY_TYPES, BOOK_STATUS, METHODS, MUSCLES, VEHICLE_TYPES, type Draft, type Row, type Table } from '../shared/entities.ts'
import { todayISO, WEEKDAYS, type ISODate } from '../shared/dates.ts'
import { classifier } from '../shared/finance.ts'
import { add, op, save, useData } from './store.ts'
import { FormSheet, inputClass, type FieldSpec, type Values } from './form.tsx'
import { openSheet } from './sheets.tsx'
import { Button, ICONS } from './ui.tsx'
import { CATALOG } from './catalog.ts'

export const METHOD_LABEL: Record<(typeof METHODS)[number], string> = { pix: 'Pix', credit: 'Crédito', debit: 'Débito', cash: 'Dinheiro', boleto: 'Boleto', other: 'Outro' }
export const STATUS_LABEL: Record<(typeof BOOK_STATUS)[number], string> = { reading: 'Lendo', queue: 'Na fila', wishlist: 'Desejo', done: 'Lido', dropped: 'Abandonado' }
const MONTHS = Array.from({ length: 12 }, (_, i) => ({ value: String(i + 1), label: new Intl.DateTimeFormat('pt-BR', { month: 'long' }).format(new Date(2026, i, 1)) }))
const opts = (xs: readonly string[]) => xs.map((value) => ({ value, label: value.charAt(0).toUpperCase() + value.slice(1) }))
const TYPE = [{ value: 'expense', label: 'Gasto' }, { value: 'income', label: 'Entrada' }]

const store = <T extends Table>(t: T, row: { id?: string } | undefined, v: Values, msg?: string) => save(t, row?.id, v as Draft<T>, msg)
const vals = (row: object | undefined, defaults: Values = {}): Values => ({ ...defaults, ...(row as Values) })

// ——— Dinheiro ———

function TxForm({ row, defaults, close }: { row?: Row<'transactions'>; defaults?: Draft<'transactions'>; close: () => void }) {
  const d = useData()
  const cats = d.categories.filter((c) => !c.archived || c.id === row?.category_id)
  const fields: FieldSpec[] = [
    { name: 'type', label: 'Tipo', type: 'choice', options: TYPE },
    { name: 'amount_cents', label: 'Valor', type: 'money', required: true, half: true },
    { name: 'date', label: 'Data', type: 'date', required: true, half: true },
    { name: 'description', label: 'Descrição', type: 'text', required: true, placeholder: 'Mercado, uber, aluguel…', suggestions: [...new Set(d.transactions.map((t) => t.description))].slice(-80) },
    { name: 'cat_expense', label: 'Categoria', type: 'select', options: cats.filter((c) => c.type === 'expense').map((c) => ({ value: c.id, label: c.name })), empty: 'Escolher sozinho', show: (v) => v.type === 'expense', half: true },
    { name: 'cat_income', label: 'Categoria', type: 'select', options: cats.filter((c) => c.type === 'income').map((c) => ({ value: c.id, label: c.name })), empty: 'Escolher sozinho', show: (v) => v.type === 'income', half: true },
    { name: 'method', label: 'Forma', type: 'select', required: true, options: METHODS.map((value) => ({ value, label: METHOD_LABEL[value] })), half: true },
    ...(row ? [] : [{ name: 'installments', label: 'Parcelas', type: 'number', integer: true, min: 1, max: 60, suffix: 'x', half: true, show: (v: Values) => v.type === 'expense' } as FieldSpec]),
    { name: 'pending', label: 'Ainda não foi pago', type: 'toggle' },
    { name: 'notes', label: 'Observação', type: 'textarea' },
  ]
  const base = vals(row, { type: 'expense', date: todayISO(), method: 'pix', ...(defaults as Values) })
  return (
    <FormSheet
      title={row ? 'Editar lançamento' : 'Novo lançamento'} fields={fields} onClose={close}
      initial={{ ...base, cat_expense: base.category_id, cat_income: base.category_id, pending: base.status === 'pending' }}
      onSubmit={({ cat_expense, cat_income, installments, pending, ...v }) => {
        const chosen = (v.type === 'income' ? cat_income : cat_expense) as string | null
        const draft = { ...v, status: pending ? 'pending' : 'paid', category_id: chosen ?? classifier(d.transactions, d.categories)(String(v.description), v.type as 'expense') } as Draft<'transactions'>
        return row ? save('transactions', row.id, draft) : op('addTransaction', { draft, installments: installments ?? 1 }, 'Lançamento salvo')
      }}
    />
  )
}
export const openTx = (row?: Row<'transactions'>, defaults?: Draft<'transactions'>) => openSheet((close) => <TxForm row={row} defaults={defaults} close={close} />)

function RecurringForm({ row, defaults, close }: { row?: Row<'recurring'>; defaults?: Draft<'recurring'>; close: () => void }) {
  const cats = useData().categories.filter((c) => !c.archived)
  const init = vals(row, { type: 'expense', frequency: 'monthly', due_day: 5, active: true, start_date: `${todayISO().slice(0, 8)}01`, ...(defaults as Values) })
  return (
    <FormSheet
      title={row ? 'Editar conta fixa' : 'Nova conta fixa'} onClose={close}
      initial={{ ...init, due_month: init.due_month ? String(init.due_month) : '', due_weekday: init.due_weekday === null || init.due_weekday === undefined ? '1' : String(init.due_weekday) }}
      fields={[
        { name: 'type', label: 'Tipo', type: 'choice', options: [{ value: 'expense', label: 'Conta a pagar' }, { value: 'income', label: 'Renda a receber' }] },
        { name: 'name', label: 'Nome', type: 'text', required: true, placeholder: 'Aluguel, internet, salário…' },
        { name: 'amount_cents', label: 'Valor', type: 'money', required: true, half: true },
        { name: 'frequency', label: 'Repete', type: 'select', required: true, half: true, options: [{ value: 'monthly', label: 'Todo mês' }, { value: 'weekly', label: 'Toda semana' }, { value: 'yearly', label: 'Todo ano' }] },
        { name: 'due_day', label: 'Dia do vencimento', type: 'number', integer: true, min: 1, max: 31, required: true, half: true, show: (v) => v.frequency !== 'weekly' },
        { name: 'due_month', label: 'Mês', type: 'select', required: true, half: true, options: MONTHS, show: (v) => v.frequency === 'yearly' },
        { name: 'due_weekday', label: 'Dia da semana', type: 'select', required: true, half: true, options: WEEKDAYS.map((l, i) => ({ value: String(i), label: l })), show: (v) => v.frequency === 'weekly' },
        { name: 'category_id', label: 'Categoria', type: 'select', options: cats.map((c) => ({ value: c.id, label: c.name })), half: true },
        { name: 'start_date', label: 'Vale a partir de', type: 'date', half: true },
        { name: 'active', label: 'Ativa', type: 'toggle' },
        { name: 'notes', label: 'Observação', type: 'textarea' },
      ]}
      onSubmit={(v) => store('recurring', row, { ...v, due_month: v.due_month ? Number(v.due_month) : null, due_weekday: v.due_weekday ? Number(v.due_weekday) : null })}
    />
  )
}
export const openRecurring = (row?: Row<'recurring'>, defaults?: Draft<'recurring'>) => openSheet((close) => <RecurringForm row={row} defaults={defaults} close={close} />)

export const openCategory = (row?: Row<'categories'>) => openSheet((close) => (
  <FormSheet title={row ? row.name : 'Nova categoria'} onClose={close} initial={vals(row, { type: 'expense' })} fields={[
    { name: 'name', label: 'Nome', type: 'text', required: true },
    { name: 'type', label: 'Tipo', type: 'choice', options: TYPE },
    { name: 'budget_cents', label: 'Orçamento por mês', type: 'money', hint: 'Você recebe um aviso ao chegar perto do limite.', show: (v) => v.type === 'expense' },
    ...(row ? [{ name: 'archived', label: 'Esconder esta categoria', type: 'toggle' } as FieldSpec] : []),
  ]} onSubmit={(v) => store('categories', row, v)} />
))

export const openGoal = (row?: Row<'goals'>) => openSheet((close) => (
  <FormSheet title={row ? 'Editar cofrinho' : 'Novo cofrinho'} onClose={close} initial={vals(row)} fields={[
    { name: 'title', label: 'Objetivo', type: 'text', required: true, placeholder: 'Bicicleta nova, reserva…' },
    { name: 'target_cents', label: 'Valor', type: 'money', required: true, half: true },
    { name: 'deadline', label: 'Prazo', type: 'date', half: true },
    { name: 'notes', label: 'Observação', type: 'textarea' },
    ...(row ? [{ name: 'paused', label: 'Pausado', type: 'toggle' } as FieldSpec] : []),
  ]} onSubmit={(v) => store('goals', row, v)} />
))
export const openGoalMove = (goal: Row<'goals'>, type: 'deposit' | 'withdraw') => openSheet((close) => (
  <FormSheet title={type === 'deposit' ? `Guardar em ${goal.title}` : `Resgatar de ${goal.title}`} submit={type === 'deposit' ? 'Guardar' : 'Resgatar'} onClose={close} initial={{ date: todayISO() }} fields={[
    { name: 'amount_cents', label: 'Valor', type: 'money', required: true, half: true },
    { name: 'date', label: 'Data', type: 'date', required: true, half: true },
    { name: 'notes', label: 'Observação', type: 'text' },
  ]} onSubmit={(v) => add('goal_moves', { ...v, goal_id: goal.id, type } as Draft<'goal_moves'>, type === 'deposit' ? 'Guardado' : 'Resgatado')} />
))

// ——— Corpo ———

const ICON_NAMES: Record<string, string> = { Check: 'Certo', Droplets: 'Gota', Zap: 'Raio', Milk: 'Garrafa', Dumbbell: 'Haltere', Bike: 'Bicicleta', BookOpen: 'Livro', Pill: 'Remédio', Moon: 'Lua', Sun: 'Sol', Heart: 'Coração', Salad: 'Salada', Leaf: 'Folha', Coffee: 'Café', Footprints: 'Passos', Brain: 'Mente', Star: 'Estrela', Flame: 'Fogo' }
export const openHabit = (row?: Row<'habits'>) => openSheet((close) => (
  <FormSheet title={row ? 'Editar hábito' : 'Novo hábito'} onClose={close} initial={vals(row, { kind: 'check', source: 'manual', days: [0, 1, 2, 3, 4, 5, 6], icon: 'Star', target: 1, step: 1 })} fields={[
    { name: 'name', label: 'Nome', type: 'text', required: true, placeholder: 'Meditar, vitamina, inglês…' },
    { name: 'kind', label: 'Como marcar', type: 'choice', options: [{ value: 'check', label: 'Feito ou não' }, { value: 'amount', label: 'Quantidade' }] },
    { name: 'target', label: 'Meta por dia', type: 'number', min: 0.01, required: true, half: true, show: (v) => v.kind === 'amount' },
    { name: 'unit', label: 'Unidade', type: 'text', half: true, placeholder: 'L, min, copos', show: (v) => v.kind === 'amount' },
    { name: 'step', label: 'Cada toque soma', type: 'number', min: 0.01, required: true, half: true, show: (v) => v.kind === 'amount' },
    { name: 'days', label: 'Dias', type: 'weekdays', hint: 'Dias de folga não quebram a sequência.' },
    { name: 'icon', label: 'Ícone', type: 'select', required: true, half: true, options: Object.keys(ICONS).map((value) => ({ value, label: ICON_NAMES[value] ?? value })) },
    { name: 'reminder', label: 'Lembrar às', type: 'time', half: true },
    { name: 'source', label: 'Marca sozinho quando', type: 'select', required: true, show: (v) => v.kind === 'check', options: [{ value: 'manual', label: 'Nunca, eu marco' }, { value: 'workout', label: 'Registro um treino' }, { value: 'activity', label: 'Registro pedal ou corrida' }, { value: 'reading', label: 'Registro leitura' }] },
    ...(row ? [{ name: 'archived', label: 'Arquivado', type: 'toggle' } as FieldSpec] : []),
  ]} onSubmit={(v) => store('habits', row, v.kind === 'check' ? { ...v, target: 1, step: 1, unit: null } : { ...v, source: 'manual' })} />
))
export const openActivity = (row?: Row<'activities'>, date: ISODate = todayISO()) => openSheet((close) => (
  <FormSheet title={row ? 'Editar atividade' : 'Nova atividade'} onClose={close} initial={vals(row, { type: 'pedal', date })} fields={[
    { name: 'type', label: 'Atividade', type: 'choice', options: opts(ACTIVITY_TYPES) },
    { name: 'km', label: 'Distância', type: 'number', suffix: 'km', min: 0, half: true },
    { name: 'minutes', label: 'Tempo', type: 'number', suffix: 'min', integer: true, min: 0, half: true },
    { name: 'date', label: 'Data', type: 'date', required: true, half: true },
    { name: 'notes', label: 'Observação', type: 'textarea' },
  ]} onSubmit={(v) => store('activities', row, v)} />
))
export const openMeasurement = (row?: Row<'measurements'>) => openSheet((close) => {
  const cm = (name: string, label: string): FieldSpec => ({ name, label, type: 'number', suffix: 'cm', min: 0, half: true })
  return (
    <FormSheet title={row ? 'Editar medidas' : 'Novas medidas'} onClose={close} initial={vals(row, { date: todayISO() })} fields={[
      { name: 'date', label: 'Data', type: 'date', required: true, half: true },
      { name: 'weight_kg', label: 'Peso', type: 'number', suffix: 'kg', min: 1, half: true },
      { name: 'body_fat', label: 'Gordura', type: 'number', suffix: '%', min: 0, max: 100, half: true }, cm('waist', 'Cintura'), cm('chest', 'Peitoral'),
      cm('arm_right', 'Braço direito'), cm('arm_left', 'Braço esquerdo'), cm('thigh_right', 'Coxa direita'), cm('thigh_left', 'Coxa esquerda'),
      { name: 'photo', label: 'Foto', type: 'image' }, { name: 'notes', label: 'Observação', type: 'textarea' },
    ]} onSubmit={(v) => store('measurements', row, v)} />
  )
})
export const openPlan = (row?: Row<'workout_plans'>, position = 0) => openSheet((close) => (
  <FormSheet title={row ? 'Editar ficha' : 'Nova ficha'} onClose={close} initial={vals(row, { active: true, weekdays: [], position })} fields={[
    { name: 'name', label: 'Nome', type: 'text', required: true, placeholder: 'Treino A: peito e tríceps' },
    { name: 'weekdays', label: 'Dias fixos', type: 'weekdays', hint: 'Sem dia marcado, as fichas seguem em rodízio.' },
    { name: 'description', label: 'Descrição', type: 'textarea' },
    ...(row ? [{ name: 'active', label: 'Ativa', type: 'toggle' } as FieldSpec] : []),
  ]} onSubmit={(v) => store('workout_plans', row, row ? v : { ...v, position })} />
))
export const openExercise = (plan_id: string, row?: Row<'plan_exercises'>, defaults?: Draft<'plan_exercises'>) => openSheet((close) => (
  <FormSheet title={row ? 'Editar exercício' : 'Novo exercício'} onClose={close} initial={vals(row, { sets: 3, reps: '8-12', load_kg: 0, rest_seconds: 90, muscle: 'Peito', ...(defaults as Values) })} fields={[
    { name: 'name', label: 'Exercício', type: 'text', required: true, suggestions: CATALOG.map((c) => c.name) },
    { name: 'muscle', label: 'Músculo', type: 'select', required: true, options: opts(MUSCLES), half: true },
    { name: 'sets', label: 'Séries', type: 'number', integer: true, min: 1, max: 20, required: true, half: true },
    { name: 'reps', label: 'Repetições', type: 'text', required: true, placeholder: '8-12', half: true },
    { name: 'load_kg', label: 'Carga', type: 'number', suffix: 'kg', min: 0, half: true },
    { name: 'rest_seconds', label: 'Descanso', type: 'number', suffix: 's', integer: true, min: 0, half: true },
    { name: 'notes', label: 'Observação', type: 'textarea' },
  ]} onSubmit={(v) => {
    const hit = CATALOG.find((c) => c.name === v.name)
    return store('plan_exercises', row, { ...v, plan_id, load_kg: v.load_kg ?? 0, rest_seconds: v.rest_seconds ?? 90, catalog_id: hit?.id ?? row?.catalog_id ?? null, position: row?.position ?? (defaults?.position ?? 0) })
  }} />
))

// ——— Mente ———

interface OpenBook { title: string; author_name?: string[]; number_of_pages_median?: number; cover_i?: number }
function BookForm({ row, close }: { row?: Row<'books'>; close: () => void }) {
  const [found, setFound] = useState<OpenBook | null>(null)
  const [stage, setStage] = useState<'search' | 'form'>(row ? 'form' : 'search')
  if (stage === 'search') return <BookSearch close={close} onPick={(b) => { setFound(b); setStage('form') }} />
  return (
    <FormSheet title={row ? 'Editar livro' : 'Novo livro'} onClose={close}
      initial={vals(row, { status: 'queue', title: found?.title, author: found?.author_name?.[0], total_pages: found?.number_of_pages_median, cover: found?.cover_i ? `https://covers.openlibrary.org/b/id/${found.cover_i}-M.jpg` : null, current_page: 0 })}
      fields={[
        { name: 'title', label: 'Título', type: 'text', required: true },
        { name: 'author', label: 'Autor', type: 'text' },
        { name: 'status', label: 'Situação', type: 'choice', options: BOOK_STATUS.map((value) => ({ value, label: STATUS_LABEL[value] })) },
        { name: 'total_pages', label: 'Páginas', type: 'number', integer: true, min: 1, half: true },
        { name: 'current_page', label: 'Página atual', type: 'number', integer: true, min: 0, half: true },
        { name: 'format', label: 'Formato', type: 'select', half: true, options: opts(['físico', 'kindle', 'audiobook', 'pdf']) },
        { name: 'rating', label: 'Nota', type: 'number', integer: true, min: 1, max: 5, suffix: 'de 5', half: true, show: (v) => v.status === 'done' },
        { name: 'end_date', label: 'Terminei em', type: 'date', half: true, show: (v) => v.status === 'done' },
        { name: 'learnings', label: 'O que aprendi', type: 'textarea', show: (v) => v.status === 'done' || v.status === 'reading' },
        { name: 'cover', label: 'Capa', type: 'image' },
      ]}
      onSubmit={(v) => {
        const done = v.status === 'done'
        return store('books', row, { ...v, current_page: done && v.total_pages ? v.total_pages : v.current_page ?? 0, ...(done && !v.end_date ? { end_date: row?.end_date ?? todayISO() } : {}), ...(v.status === 'reading' && !row?.start_date ? { start_date: todayISO() } : {}) })
      }} />
  )
}
function BookSearch({ close, onPick }: { close: () => void; onPick: (b: OpenBook | null) => void }) {
  const [q, setQ] = useState('')
  const [state, setState] = useState<'idle' | 'busy' | 'error'>('idle')
  const [list, setList] = useState<OpenBook[] | null>(null)
  async function search() {
    if (!q.trim()) return
    setState('busy')
    try {
      const r = await fetch(`https://openlibrary.org/search.json?limit=6&fields=title,author_name,number_of_pages_median,cover_i&q=${encodeURIComponent(q)}`)
      if (!r.ok) throw new Error()
      setList(((await r.json()) as { docs: OpenBook[] }).docs)
      setState('idle')
    } catch { setState('error') }
  }
  return (
    <FormSheet title="Novo livro" submit="Preencher à mão" fields={[]} onClose={close} onSubmit={async () => { onPick(q.trim() ? { title: q.trim() } : null); return undefined }} extra={
      <div>
        <label htmlFor="busca-livro" className="mb-1 block text-sm font-semibold">Título ou autor</label>
        <div className="flex gap-2">
          <input id="busca-livro" autoFocus value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void search() } }} className={inputClass} />
          <Button variant="line" onClick={() => void search()} disabled={state === 'busy'}><Search size={16} aria-hidden />{state === 'busy' ? 'Buscando…' : 'Buscar'}</Button>
        </div>
        <p className="mt-1 text-sm text-soft">A busca usa a Open Library na internet e envia só o que você digitou aqui.</p>
        {state === 'error' && <p className="mt-3 text-warn">Sem resposta da Open Library. Preencha à mão.</p>}
        {list?.length === 0 && <p className="mt-3">Nada encontrado. Preencha à mão.</p>}
        {!!list?.length && <ul className="mt-3 flex flex-col gap-1">{list.map((b, i) => (
          <li key={i}><button type="button" onClick={() => onPick(b)} className="flex w-full items-center gap-3 rounded-lg p-2 text-left hover:bg-sunken">
            {b.cover_i ? <img src={`https://covers.openlibrary.org/b/id/${b.cover_i}-S.jpg`} alt="" className="h-14 w-10 rounded object-cover" /> : <span className="h-14 w-10 rounded bg-sunken" />}
            <span className="min-w-0"><b className="block font-semibold">{b.title}</b><span className="text-soft">{b.author_name?.[0]}{b.number_of_pages_median ? ` · ${b.number_of_pages_median} páginas` : ''}</span></span>
          </button></li>))}</ul>}
      </div>} />
  )
}
export const openBook = (row?: Row<'books'>) => openSheet((close) => <BookForm row={row} close={close} />)
export const openReading = (book: Row<'books'>, date: ISODate = todayISO()) => openSheet((close) => (
  <FormSheet title={book.title} submit="Registrar leitura" onClose={close} initial={{ how: 'end', date }} fields={[
    { name: 'how', label: 'Informar', type: 'choice', options: [{ value: 'end', label: 'Página em que parei' }, { value: 'pages', label: 'Quantas páginas li' }] },
    { name: 'page_end', label: 'Parei na página', type: 'number', integer: true, min: 1, required: true, half: true, hint: `Você estava na ${book.current_page}${book.total_pages ? ` de ${book.total_pages}` : ''}.`, show: (v) => v.how === 'end' },
    { name: 'pages', label: 'Páginas lidas', type: 'number', integer: true, min: 1, required: true, half: true, show: (v) => v.how === 'pages' },
    { name: 'minutes', label: 'Tempo', type: 'number', integer: true, min: 1, suffix: 'min', half: true },
    { name: 'date', label: 'Data', type: 'date', required: true, half: true },
    { name: 'notes', label: 'Anotação', type: 'textarea' },
  ]} onSubmit={({ how: _how, ...v }) => op('logReading', { ...v, book_id: book.id }, 'Leitura registrada')} />
))
function QuoteForm({ row, book_id, close }: { row?: Row<'quotes'>; book_id?: string; close: () => void }) {
  const books = useData().books
  return <FormSheet title={row ? 'Editar destaque' : 'Novo destaque'} onClose={close} initial={vals(row, { book_id })} fields={[
    { name: 'text', label: 'Trecho ou ideia', type: 'textarea', required: true },
    { name: 'book_id', label: 'Livro', type: 'select', options: books.map((b) => ({ value: b.id, label: b.title })) },
    { name: 'page', label: 'Página', type: 'number', integer: true, min: 0, half: true },
    { name: 'chapter', label: 'Capítulo', type: 'text', half: true },
    { name: 'favorite', label: 'Favorito, para reaparecer mais vezes', type: 'toggle' },
  ]} onSubmit={(v) => store('quotes', row, v)} />
}
export const openQuote = (row?: Row<'quotes'>, book_id?: string) => openSheet((close) => <QuoteForm row={row} book_id={book_id} close={close} />)

// ——— Garagem ———

export const openVehicle = (row?: Row<'vehicles'>) => openSheet((close) => (
  <FormSheet title={row ? 'Editar veículo' : 'Novo veículo'} onClose={close} initial={vals(row, { type: 'moto' })} fields={[
    { name: 'name', label: 'Nome', type: 'text', required: true, placeholder: 'Fazer 250' },
    { name: 'type', label: 'Tipo', type: 'choice', options: opts(VEHICLE_TYPES) },
    { name: 'odometer', label: 'Quilometragem', type: 'number', suffix: 'km', integer: true, min: 0, required: true, half: true },
    { name: 'year', label: 'Ano', type: 'number', integer: true, min: 1900, max: 2100, half: true },
    { name: 'brand', label: 'Marca', type: 'text', half: true }, { name: 'plate', label: 'Placa', type: 'text', half: true }, { name: 'color', label: 'Cor', type: 'text', half: true },
    { name: 'photo', label: 'Foto', type: 'image' },
  ]} onSubmit={(v) => store('vehicles', row, v)} />
))
export const SERVICES = ['Troca de óleo', 'Filtro', 'Pneu', 'Freios', 'Relação', 'Bateria', 'Revisão', 'Alinhamento', 'Suspensão', 'Elétrica']
export const openVehicleLog = (vehicle: Row<'vehicles'>, type: 'fuel' | 'service', row?: Row<'vehicle_logs'>) => openSheet((close) => (
  <FormSheet title={`${row ? 'Editar' : 'Novo'} ${type === 'fuel' ? 'abastecimento' : 'serviço'}`} onClose={close} initial={vals(row, { date: todayISO() })} fields={[
    ...(type === 'service' ? [{ name: 'service', label: 'Serviço', type: 'text', required: true, suggestions: SERVICES } as FieldSpec] : []),
    { name: 'cost_cents', label: 'Valor', type: 'money', half: true, hint: 'Entra sozinho nos gastos.' },
    ...(type === 'fuel' ? [{ name: 'liters', label: 'Litros', type: 'number', suffix: 'L', min: 0, half: true, hint: 'Usado no consumo.' } as FieldSpec] : []),
    { name: 'km', label: 'Quilometragem', type: 'number', suffix: 'km', integer: true, min: 0, half: true, hint: `Atual: ${vehicle.odometer}` },
    { name: 'date', label: 'Data', type: 'date', required: true, half: true },
    { name: 'place', label: type === 'fuel' ? 'Posto' : 'Oficina', type: 'text' },
    ...(type === 'service' ? [{ name: 'receipt', label: 'Nota fiscal', type: 'image' } as FieldSpec] : []),
    { name: 'notes', label: 'Observação', type: 'textarea' },
  ]} onSubmit={(v) => store('vehicle_logs', row, { ...v, vehicle_id: vehicle.id, type })} />
))
export const openServicePlan = (vehicle_id: string, row?: Row<'service_plans'>) => openSheet((close) => (
  <FormSheet title={row ? 'Editar aviso' : 'Novo aviso de manutenção'} onClose={close} initial={vals(row)} fields={[
    { name: 'service', label: 'Serviço', type: 'text', required: true, suggestions: SERVICES, hint: 'Use o mesmo nome que você usa ao registrar o serviço.' },
    { name: 'every_km', label: 'A cada', type: 'number', suffix: 'km', integer: true, min: 1, half: true },
    { name: 'every_months', label: 'Ou a cada', type: 'number', suffix: 'meses', integer: true, min: 1, half: true },
  ]} onSubmit={(v) => store('service_plans', row, { ...v, vehicle_id })} />
))
