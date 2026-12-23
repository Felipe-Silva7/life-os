import { useMemo, useState, type DragEvent } from 'react'
import { Route, Routes } from 'react-router-dom'
import { ArrowDownLeft, ArrowUpRight, ChevronLeft, ChevronRight, FileUp, Plus, Search } from 'lucide-react'
import { addMonths, dayInMonth, daysInMonth, diffDays, formatDay, formatFull, formatMonth, formatMonthShort, formatShort, monthOf, WEEKDAYS, weekday, type Month } from '../../shared/dates.ts'
import type { Row } from '../../shared/entities.ts'
import { categoryTotals, classifier, cumulative, findSubscriptions, goalStatus, outlook, total } from '../../shared/finance.ts'
import { decodeText, matchLines, parseStatement, type LineStatus, type StatementLine } from '../../shared/statement.ts'
import { money, moneyRound, normalize, plural, sum } from '../../shared/numbers.ts'
import { drop, edit, op, toast, useData, useLife, useToday } from '../store.ts'
import { METHOD_LABEL, openCategory, openGoal, openGoalMove, openRecurring, openTx } from '../forms.tsx'
import { inputClass } from '../form.tsx'
import { LineChart, Columns } from '../charts.tsx'
import { openSheet } from '../sheets.tsx'
import { areaStyle, Button, cx, Empty, IconButton, Menu, Meter, PageHead, Panel, Segmented, Sheet, Stat, Tabs } from '../ui.tsx'

const TABS = [
  { to: '/dinheiro', label: 'Mês' }, { to: '/dinheiro/lancamentos', label: 'Lançamentos' }, { to: '/dinheiro/contas', label: 'Contas fixas' },
  { to: '/dinheiro/cofrinhos', label: 'Cofrinhos' }, { to: '/dinheiro/extrato', label: 'Importar extrato' },
]

export default function Money() {
  const today = useToday()
  const [month, setMonth] = useState<Month>(monthOf(today))
  const nav = (
    <div className="flex items-center rounded-lg border border-line bg-surface">
      <IconButton label="Mês anterior" onClick={() => setMonth(addMonths(month, -1))}><ChevronLeft size={18} /></IconButton>
      <button type="button" onClick={() => setMonth(monthOf(today))} title="Ir para o mês atual" className="min-h-10 text-center font-semibold max-sm:text-sm sm:min-w-36 first-letter:uppercase">{formatMonth(month)}</button>
      <IconButton label="Próximo mês" onClick={() => setMonth(addMonths(month, 1))}><ChevronRight size={18} /></IconButton>
    </div>
  )
  return (
    <div style={areaStyle('money')}>
      <PageHead title="Dinheiro"><Routes><Route index element={nav} /><Route path="lancamentos" element={nav} /><Route path="*" element={null} /></Routes><Button aria-label="Novo lançamento" onClick={() => openTx()}><Plus size={18} aria-hidden /><span className="max-sm:hidden">Lançamento</span></Button></PageHead>
      <Tabs items={TABS} area="money" />
      <Routes>
        <Route index element={<Overview month={month} />} />
        <Route path="lancamentos" element={<List month={month} />} />
        <Route path="contas" element={<Bills />} />
        <Route path="cofrinhos" element={<Goals />} />
        <Route path="extrato" element={<Import />} />
      </Routes>
    </div>
  )
}

function Overview({ month }: { month: Month }) {
  const { data, settings } = useLife()
  const today = useToday()
  const o = useMemo(() => outlook({ txs: data.transactions, recurring: data.recurring, month, today, savingsTarget: settings.savings_target_cents }), [data, settings, month, today])
  const cats = useMemo(() => categoryTotals(data.transactions, month, today), [data.transactions, month, today])
  const isCurrent = month === monthOf(today)
  const prev = addMonths(month, -1)
  const now = cumulative(data.transactions, month, isCurrent ? today : undefined)
  const before = cumulative(data.transactions, prev)
  const days = Math.max(daysInMonth(month), daysInMonth(prev))
  const pad = (v: number[]) => Array.from({ length: days }, (_, i) => v[i] ?? null)
  const months = Array.from({ length: 6 }, (_, i) => addMonths(month, i - 5))
  const hasPrev = before.some((v) => v > 0)

  return (
    <div className="grid gap-5">
      <section className="grid gap-x-10 gap-y-5 lg:grid-cols-[auto_1fr] lg:items-end">
        <div>
          {o.leftToday !== null ? (
            <>
              <p className="text-soft">{o.leftToday >= 0 ? 'Hoje ainda dá para gastar' : 'Hoje você passou do ritmo em'}</p>
              <p className={cx('text-6xl leading-none font-bold tracking-tight', o.leftToday < 0 && 'text-warn')}>{moneyRound(Math.abs(o.leftToday))}</p>
              <p className="mt-2 text-soft">{o.perDay! >= 0 ? <>Ritmo de {moneyRound(o.perDay!)} por dia até {formatDay(dayInMonth(month, 31))}, já descontando as contas a pagar{settings.savings_target_cents ? ' e a sua meta de guardar' : ''}.</> : <>O que falta pagar já é maior do que sobra da renda do mês.</>}</p>
            </>
          ) : (
            <>
              <p className="text-soft">{o.daysLeft ? 'Saldo até agora' : 'O mês fechou em'}</p>
              <p className={cx('text-6xl leading-none font-bold tracking-tight', o.balance < 0 && 'text-warn')}>{moneyRound(o.balance)}</p>
              {isCurrent && <p className="mt-2 max-w-md text-soft">Cadastre sua renda para ver quanto dá para gastar por dia. <button type="button" onClick={() => openRecurring(undefined, { type: 'income', name: 'Salário', category_id: 'trabalho' })} className="font-semibold text-ink underline underline-offset-4">Cadastrar renda</button></p>}
            </>
          )}
        </div>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-4 border-t border-line pt-4 sm:grid-cols-4 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8">
          <Stat label="Entrou" value={moneyRound(o.income)} note={o.incomeExpected ? `+${moneyRound(o.incomeExpected)} a receber` : null} />
          <Stat label="Saiu" value={moneyRound(o.expense)} note={hasPrev && isCurrent ? compare(now.at(-1) ?? 0, before[Math.min(now.length, before.length) - 1] ?? 0, formatMonthShort(prev)) : null} />
          <Stat label="Falta pagar" value={moneyRound(o.committed)} note={o.committed ? plural(o.occurrences.filter((x) => !x.tx && x.recurring.type === 'expense').length + o.pendingTxs.filter((t) => t.type === 'expense').length, 'conta', 'contas') : null} />
          <Stat label={(o.projectedBalance ?? 0) < 0 ? (o.daysLeft ? 'Deve faltar' : 'Faltou') : o.daysLeft ? 'Deve sobrar' : 'Sobrou'} value={o.projectedBalance === null ? 'Sem histórico' : moneyRound(Math.abs(o.projectedBalance))} note={o.projectedBalance === null ? 'Aparece após 7 dias de uso' : null} tone={o.projectedBalance !== null && o.projectedBalance < 0 ? 'warn' : null} />
        </dl>
      </section>

      <div className="grid items-start gap-5 lg:grid-cols-2">
        <Panel title="Gasto acumulado no mês">
          {now.some((v) => v > 0) || hasPrev ? (
            <LineChart title={`Gasto acumulado em ${formatMonth(month)} comparado com ${formatMonth(prev)}`} labels={Array.from({ length: days }, (_, i) => `dia ${i + 1}`)} format={money} axis={(n) => (Math.abs(n) >= 1e6 ? `${(n / 1e5).toLocaleString('pt-BR')} mil` : (n / 100).toLocaleString('pt-BR'))}
              series={[...(hasPrev ? [{ name: formatMonthShort(prev), color: 'var(--soft)', values: pad(before) }] : []), { name: formatMonthShort(month), color: 'var(--area)', values: pad(now), area: true }]} />
          ) : <Empty title="Nenhum gasto neste mês">Registre o primeiro na barra da tela Hoje ou importe o extrato do banco.</Empty>}
        </Panel>
        <Panel title="Para onde foi" action={<Button small variant="ghost" onClick={openCategories}>Categorias</Button>}>
          {cats.length ? (
            <ul className="flex flex-col gap-4">
              {cats.map((c) => {
                const cat = data.categories.find((x) => x.id === c.category_id)
                const budget = cat?.budget_cents
                const over = !!budget && c.spent > budget
                return (
                  <li key={c.category_id ?? 'x'}>
                    <button type="button" disabled={!cat} onClick={() => openCategory(cat)} className="block w-full rounded-lg text-left disabled:cursor-default disabled:opacity-100">
                      <span className="mb-1.5 flex items-baseline justify-between gap-3"><b className="font-semibold">{cat?.name ?? 'Sem categoria'}</b><span className="nums">{money(c.spent)}</span></span>
                      {!!budget && <Meter label={`${cat?.name}: ${money(c.spent)} de ${money(budget)}`} ratio={c.spent / budget} over={over} />}
                      <span className={cx('mt-1 block text-sm', over ? 'text-warn' : 'text-soft')}>{budget ? (over ? `Passou ${money(c.spent - budget)} do orçamento de ${moneyRound(budget)}` : `Restam ${money(budget - c.spent)} de ${moneyRound(budget)}`) : c.usual !== null ? `Costuma ser ${moneyRound(c.usual)}${isCurrent ? ' nesta altura' : ''}` : 'Sem orçamento'}</span>
                    </button>
                  </li>
                )
              })}
            </ul>
          ) : <Empty title="Nada por aqui ainda">As categorias aparecem conforme você registra gastos.</Empty>}
        </Panel>
        <Panel title="Gastos nos últimos 6 meses" className="lg:col-span-2">
          <Columns format={(v) => (v ? moneyRound(v) : '')} items={months.map((m) => ({ label: formatMonthShort(m), value: total(data.transactions.filter((t) => monthOf(t.date) === m && t.status === 'paid'), 'expense'), current: m === month }))} />
        </Panel>
      </div>
    </div>
  )
}

const compare = (a: number, b: number, mes: string) => (a === b ? `Igual a ${mes}` : `${moneyRound(Math.abs(a - b))} ${a > b ? 'a mais' : 'a menos'} que em ${mes}`)

function openCategories() { openSheet((close) => <CategoriesSheet close={close} />) }
function CategoriesSheet({ close }: { close: () => void }) {
  const cats = useData().categories
  return (
    <Sheet title="Categorias" onClose={close}>
      {(['expense', 'income'] as const).map((type) => (
        <section key={type} className="mb-5">
          <h3 className="mb-1 text-sm font-semibold text-soft">{type === 'expense' ? 'Gastos' : 'Entradas'}</h3>
          <ul className="divide-y divide-line">{cats.filter((c) => c.type === type).sort((a, b) => Number(a.archived) - Number(b.archived) || a.position - b.position).map((c) => (
            <li key={c.id}><button type="button" onClick={() => openCategory(c)} className="flex min-h-11 w-full items-center justify-between gap-3 text-left hover:text-soft"><span className={cx(c.archived && 'text-soft line-through')}>{c.name}</span><span className="nums text-soft">{c.budget_cents ? `${moneyRound(c.budget_cents)} por mês` : ''}</span></button></li>
          ))}</ul>
        </section>
      ))}
      <Button variant="line" onClick={() => openCategory()}><Plus size={16} aria-hidden />Nova categoria</Button>
    </Sheet>
  )
}

function List({ month }: { month: Month }) {
  const data = useData()
  const today = useToday()
  const [q, setQ] = useState('')
  const [type, setType] = useState<'all' | 'expense' | 'income'>('all')
  const [cat, setCat] = useState('')
  const name = new Map(data.categories.map((c) => [c.id, c.name]))
  const needle = normalize(q.trim())
  // Buscar por texto olha todos os meses: quem procura uma compra raramente lembra quando foi.
  const rows = data.transactions.filter((t) => (needle ? normalize(`${t.description} ${t.notes ?? ''}`).includes(needle) : monthOf(t.date) === month) && (type === 'all' || t.type === type) && (!cat || t.category_id === cat))
    .sort((a, b) => b.date.localeCompare(a.date) || b.created_at.localeCompare(a.created_at))
  const groups = [...Map.groupBy(rows.slice(0, 400), (t) => t.date)]
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative min-w-48 flex-1"><Search size={16} aria-hidden className="absolute top-3.5 left-3 text-soft" /><input type="search" aria-label="Buscar em todos os meses" placeholder="Buscar em todos os meses" value={q} onChange={(e) => setQ(e.target.value)} className={cx(inputClass, '!bg-surface pl-9')} /></div>
        <select aria-label="Categoria" value={cat} onChange={(e) => setCat(e.target.value)} className={cx(inputClass, '!w-auto !bg-surface')}><option value="">Todas as categorias</option>{data.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
        <Segmented label="Tipo" value={type} onChange={setType} options={[{ value: 'all', label: 'Tudo' }, { value: 'expense', label: 'Gastos' }, { value: 'income', label: 'Entradas' }]} />
      </div>
      {rows.length > 0 && <p className="mb-3 text-soft">{plural(rows.length, 'lançamento', 'lançamentos')}{type !== 'income' && total(rows, 'expense') ? ` · ${money(total(rows, 'expense'))} em gastos` : ''}{type !== 'expense' && total(rows, 'income') ? ` · ${money(total(rows, 'income'))} em entradas` : ''}</p>}
      <Panel flush>
        {groups.length === 0 && <div className="p-5"><Empty title={needle ? `Nada encontrado para “${q}”` : 'Nenhum lançamento neste mês'} action={!needle && <Button variant="line" onClick={() => openTx()}>Adicionar lançamento</Button>} /></div>}
        {groups.map(([date, list]) => (
          <section key={date}>
            <h2 className="flex justify-between border-b border-line bg-sunken px-4 py-1.5 font-sans text-sm font-semibold text-soft sm:px-5"><span className="first-letter:uppercase">{date === today ? 'hoje' : `${WEEKDAYS[weekday(date)]}, ${needle ? formatFull(date) : formatDay(date)}`}</span></h2>
            <ul className="divide-y divide-line">
              {list.map((t) => (
                <li key={t.id} className="flex items-center gap-3 py-1.5 pr-2 pl-4 sm:pl-5">
                  <button type="button" onClick={() => openTx(t)} className="flex min-h-11 min-w-0 flex-1 items-center gap-3 text-left">
                    <span className="min-w-0 flex-1"><b className="block truncate font-semibold">{t.description}{t.installment_total && ` (${t.installment_no}/${t.installment_total})`}</b><span className="block truncate text-sm text-soft">{[t.category_id ? name.get(t.category_id) : 'Sem categoria', t.method !== 'other' && METHOD_LABEL[t.method], t.status === 'pending' && (t.date < today ? 'atrasado' : 'a pagar')].filter(Boolean).join(' · ')}</span></span>
                    <span className={cx('nums font-semibold whitespace-nowrap', t.type === 'income' && 'text-good', t.status === 'pending' && 'opacity-60')}>{t.type === 'income' ? '+' : '−'}{money(t.amount_cents)}</span>
                  </button>
                  <Menu items={[
                    ...(t.status === 'pending' ? [{ label: 'Marcar como pago', onClick: () => void edit('transactions', t.id, { status: 'paid' }, 'Marcado como pago') }] : []),
                    { label: 'Editar', onClick: () => openTx(t) },
                    { label: 'Repetir hoje', onClick: () => openTx(undefined, { description: t.description, amount_cents: t.amount_cents, type: t.type, category_id: t.category_id, method: t.method, date: today }) },
                    ...(t.installment_group ? [{ label: 'Excluir parcelas em aberto', danger: true, onClick: () => void op('removeInstallments', { group: t.installment_group! }, 'Parcelas em aberto excluídas') }] : []),
                    { label: 'Excluir', danger: true, onClick: () => void drop('transactions', t.id, `${t.description} excluído`) },
                  ]} />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </Panel>
      {rows.length > 400 && <p className="mt-3 text-soft">Mostrando os 400 mais recentes. Refine a busca para ver outros.</p>}
    </>
  )
}

const when = (r: Row<'recurring'>) => r.frequency === 'monthly' ? `todo dia ${r.due_day}` : r.frequency === 'weekly' ? `toda ${WEEKDAYS[r.due_weekday ?? 1]}` : `todo ano, ${formatDay(dayInMonth(`2026-${String(r.due_month ?? 1).padStart(2, '0')}`, r.due_day))}`

function Bills() {
  const data = useData()
  const today = useToday()
  const o = outlook({ txs: data.transactions, recurring: data.recurring, month: monthOf(today), today })
  const subs = findSubscriptions(data.transactions, data.recurring, today)
  const perMonth = (r: Row<'recurring'>) => (r.frequency === 'weekly' ? (r.amount_cents * 52) / 12 : r.frequency === 'yearly' ? r.amount_cents / 12 : r.amount_cents)
  const active = data.recurring.filter((r) => r.active)
  const fixed = (type: 'expense' | 'income') => sum(active.filter((r) => r.type === type).map(perMonth))
  if (!data.recurring.length && !subs.length)
    return <Panel><Empty title="Nenhuma conta fixa ainda" action={<Button onClick={() => openRecurring()}><Plus size={18} aria-hidden />Adicionar conta</Button>}>Cadastre aluguel, internet, assinaturas e também o seu salário. É com isso que o app calcula quanto sobra por dia e avisa dos vencimentos.</Empty></Panel>
  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <dl className="flex flex-wrap gap-x-10 gap-y-3"><Stat label="Contas por mês" value={money(fixed('expense'))} /><Stat label="Renda fixa por mês" value={money(fixed('income'))} />{fixed('income') > 0 && <Stat label="Comprometido" value={`${Math.round((fixed('expense') / fixed('income')) * 100)}%`} />}</dl>
        <Button variant="line" onClick={() => openRecurring()}><Plus size={18} aria-hidden />Conta fixa</Button>
      </div>
      {subs.length > 0 && (
        <Panel title="Parecem contas fixas">
          <ul className="divide-y divide-line">{subs.map((s) => <li key={s.description} className="flex items-center gap-3 py-2"><span className="min-w-0 flex-1"><b className="block truncate font-semibold">{s.description}</b><span className="text-sm text-soft">{money(s.amount_cents)} em {s.months} meses seguidos</span></span><Button small variant="line" onClick={() => openRecurring(undefined, { name: s.description, amount_cents: s.amount_cents, due_day: s.day, category_id: s.category_id })}>Cadastrar</Button></li>)}</ul>
        </Panel>
      )}
      <Panel title={`Vencimentos de ${formatMonth(monthOf(today))}`} flush>
        <ul className="mt-1 divide-y divide-line">
          {o.occurrences.map((x) => {
            const r = x.recurring
            const late = !x.tx && x.date < today && r.type === 'expense'
            return (
              <li key={r.id + x.date} className="flex items-center gap-3 px-4 py-2 sm:px-5">
                <span className={cx('nums w-11 shrink-0', late ? 'font-semibold text-warn' : 'text-soft')}>{formatShort(x.date)}</span>
                <span className="min-w-0 flex-1"><b className="block truncate font-semibold">{r.name}</b><span className={cx('text-sm', late ? 'text-warn' : 'text-soft')}>{x.tx ? `${r.type === 'income' ? 'recebido' : 'pago'} em ${formatShort(x.tx.date)}` : late ? `atrasado há ${plural(diffDays(x.date, today), 'dia', 'dias')}` : r.type === 'income' ? 'a receber' : 'a pagar'}</span></span>
                <span className="nums whitespace-nowrap">{r.type === 'income' ? '+' : ''}{money(x.tx?.amount_cents ?? r.amount_cents)}</span>
                {!x.tx && <Button small variant="line" onClick={() => void op('payRecurring', { recurring_id: r.id, date: x.date }, r.type === 'income' ? `${r.name} recebido` : `${r.name} pago`)}>{r.type === 'income' ? 'Recebi' : 'Paguei'}</Button>}
              </li>
            )
          })}
          {o.occurrences.length === 0 && <li className="px-5 py-4 text-soft">Nada vence neste mês.</li>}
        </ul>
      </Panel>
      <Panel title="Todas" flush>
        <ul className="mt-1 divide-y divide-line">
          {[...data.recurring].sort((a, b) => Number(b.active) - Number(a.active) || a.due_day - b.due_day).map((r) => (
            <li key={r.id} className={cx('flex items-center gap-3 py-1.5 pr-2 pl-4 sm:pl-5', !r.active && 'opacity-60')}>
              <span className="min-w-0 flex-1"><b className="block truncate font-semibold">{r.name}</b><span className="text-sm text-soft">{r.active ? when(r) : 'pausada'}</span></span>
              <span className="nums whitespace-nowrap">{r.type === 'income' ? '+' : ''}{money(r.amount_cents)}</span>
              <Menu items={[{ label: 'Editar', onClick: () => openRecurring(r) }, { label: r.active ? 'Pausar' : 'Reativar', onClick: () => void edit('recurring', r.id, { active: !r.active }, r.active ? 'Conta pausada' : 'Conta reativada') }, { label: 'Excluir', danger: true, onClick: () => void drop('recurring', r.id, `${r.name} excluída`) }]} />
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  )
}

function Goals() {
  const data = useData()
  const today = useToday()
  const goals = data.goals.map((g) => ({ g, s: goalStatus(g, data.goal_moves, today) })).sort((a, b) => Number(a.s.done) - Number(b.s.done) || Number(a.g.paused) - Number(b.g.paused))
  if (!goals.length) return <Panel><Empty title="Nenhum cofrinho ainda" action={<Button onClick={() => openGoal()}><Plus size={18} aria-hidden />Criar cofrinho</Button>}>Defina um valor e um prazo. O app diz quanto guardar por mês e avisa se o ritmo não vai dar.</Empty></Panel>
  return (
    <>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-4"><dl><Stat label="Guardado ao todo" value={money(sum(goals.map((x) => x.s.saved)))} /></dl><Button variant="line" onClick={() => openGoal()}><Plus size={18} aria-hidden />Cofrinho</Button></div>
      <div className="grid items-start gap-5 md:grid-cols-2">
        {goals.map(({ g, s }) => {
          const moves = data.goal_moves.filter((m) => m.goal_id === g.id).sort((a, b) => b.date.localeCompare(a.date) || b.created_at.localeCompare(a.created_at))
          return (
            <Panel key={g.id} title={g.title} action={<Menu items={[{ label: 'Editar', onClick: () => openGoal(g) }, { label: 'Excluir', danger: true, onClick: () => void drop('goals', g.id, `${g.title} excluído`) }]} />}>
              <p className="mb-2"><span className="font-display text-2xl font-semibold">{money(s.saved)}</span> <span className="text-soft">de {money(g.target_cents)}</span></p>
              <Meter ratio={s.ratio} label={`${g.title}: ${Math.round(s.ratio * 100)}%`} />
              <p className="mt-2 text-soft">{s.done ? 'Objetivo alcançado.' : g.paused ? 'Pausado.' : [s.monthlyNeeded && `Guarde ${moneyRound(s.monthlyNeeded)} por mês para chegar em ${formatDay(g.deadline!)}.`, s.eta && `No ritmo atual, chega em ${formatMonth(s.eta)}.`, g.deadline && g.deadline <= today && 'O prazo passou.'].filter(Boolean).join(' ') || `Faltam ${money(g.target_cents - s.saved)}.`}</p>
              <div className="mt-4 flex gap-2"><Button small onClick={() => openGoalMove(g, 'deposit')}><ArrowDownLeft size={16} aria-hidden />Guardar</Button><Button small variant="line" disabled={s.saved <= 0} onClick={() => openGoalMove(g, 'withdraw')}><ArrowUpRight size={16} aria-hidden />Resgatar</Button></div>
              {moves.length > 0 && <details className="mt-3"><summary className="min-h-9 text-soft hover:text-ink">Histórico ({moves.length})</summary><ul className="mt-1 divide-y divide-line">{moves.map((m) => <li key={m.id} className="flex items-center gap-3 py-0.5"><span className="nums text-soft">{formatShort(m.date)}</span><span className="min-w-0 flex-1 truncate text-soft">{m.notes}</span><span className="nums">{m.type === 'deposit' ? '+' : '−'}{money(m.amount_cents)}</span><Menu items={[{ label: 'Excluir', danger: true, onClick: () => void drop('goal_moves', m.id) }]} /></li>)}</ul></details>}
            </Panel>
          )
        })}
      </div>
    </>
  )
}

interface Draft { line: StatementLine; status: LineStatus; on: boolean; category_id: string | null; match: Row<'transactions'> | null }

function Import() {
  const data = useData()
  const [rows, setRows] = useState<Draft[] | null>(null)
  const [over, setOver] = useState(false)
  async function read(file?: File) {
    if (!file) return
    try {
      const lines = parseStatement(decodeText(new Uint8Array(await file.arrayBuffer())))
      const guess = classifier(data.transactions, data.categories)
      setRows(matchLines(lines, data.transactions).map((m) => ({ ...m, on: m.status === 'new', category_id: guess(m.line.description, m.line.type) })))
    } catch (e) { toast((e as Error).message, 'error') }
  }
  const dropFile = (e: DragEvent) => { e.preventDefault(); setOver(false); void read(e.dataTransfer.files[0]) }
  if (!rows) return (
    <Panel>
      <label onDragOver={(e) => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)} onDrop={dropFile} className={cx('relative flex flex-col items-center gap-2 rounded-xl border-2 border-dashed px-6 py-12 text-center focus-within:border-ink', over ? 'border-ink bg-sunken' : 'border-line')}>
        <FileUp size={28} aria-hidden className="text-soft" /><b className="text-lg font-semibold">Solte aqui o extrato em OFX ou CSV</b><span className="max-w-md text-soft">Ou toque para escolher. O app separa as categorias, pula o que já foi importado e avisa quando um lançamento parece repetido.</span>
        <input type="file" accept=".ofx,.csv,.txt" onChange={(e) => { void read(e.target.files?.[0]); e.target.value = '' }} className="absolute inset-0 cursor-pointer opacity-0" />
      </label>
      <p className="mt-4 text-soft">No app do banco, procure por “exportar extrato”. O arquivo é lido na sua máquina e não vai para lugar nenhum.</p>
    </Panel>
  )
  const on = rows.filter((r) => r.on)
  const old = rows.filter((r) => r.status === 'imported').length
  const patch = (i: number, p: Partial<Draft>) => setRows(rows.map((r, k) => (k === i ? { ...r, ...p } : r)))
  const send = async () => {
    const r = await op<{ added: number }>('importStatement', { lines: on.map((x) => ({ ...x.line, category_id: x.category_id })) }, `${plural(on.length, 'lançamento importado', 'lançamentos importados')}`)
    if (r !== undefined) setRows(null)
  }
  return (
    <Panel flush>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-4 sm:px-5">
        <p><b className="font-semibold">{plural(on.length, 'lançamento selecionado', 'lançamentos selecionados')}</b><span className="text-soft">{old ? ` · ${old} já importados antes` : ''} · confira as categorias</span></p>
        <div className="flex gap-2"><Button variant="ghost" onClick={() => setRows(null)}>Cancelar</Button><Button disabled={!on.length} onClick={() => void send()}>Importar</Button></div>
      </div>
      <ul className="divide-y divide-line">
        {rows.map((r, i) => r.status !== 'imported' && (
          <li key={r.line.key} className={cx('grid grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-1 px-4 py-2 sm:grid-cols-[auto_1fr_11rem_7.5rem] sm:px-5', !r.on && 'text-soft')}>
            <input type="checkbox" checked={r.on} aria-label={`Importar ${r.line.description}`} onChange={(e) => patch(i, { on: e.target.checked })} className="size-5 accent-(--ink)" />
            <span className="min-w-0"><b className="block truncate font-semibold" title={r.line.description}>{r.line.description}</b><span className="text-sm text-soft">{formatShort(r.line.date)}{r.status === 'similar' && ` · parece “${r.match!.description}”, já lançado em ${formatShort(r.match!.date)}`}</span></span>
            <select aria-label={`Categoria de ${r.line.description}`} value={r.category_id ?? ''} onChange={(e) => patch(i, { category_id: e.target.value || null })} className={cx(inputClass, 'col-start-2 row-start-2 !min-h-9 text-sm sm:col-start-3 sm:row-start-1')}><option value="">Sem categoria</option>{data.categories.filter((c) => c.type === r.line.type && !c.archived).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
            <span className={cx('nums text-right whitespace-nowrap', r.line.type === 'income' && 'text-good')}>{r.line.type === 'income' ? '+' : '−'}{money(r.line.amount_cents)}</span>
          </li>
        ))}
      </ul>
    </Panel>
  )
}

