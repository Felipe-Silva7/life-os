import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Check, Minus, Plus, Quote } from 'lucide-react'
import { addDays, formatDay, formatFull, monthOf, WEEKDAYS, WEEKDAYS_SHORT, weekday, type ISODate } from '../../shared/dates.ts'
import type { Data, Row, Settings } from '../../shared/entities.ts'
import { outlook } from '../../shared/finance.ts'
import { habitStats, habitValues, isDone, isScheduled } from '../../shared/body.ts'
import { quoteOfDay } from '../../shared/mind.ts'
import { dayTraces, insights, todos, type Area, type Insight, type Todo } from '../../shared/insights.ts'
import { money, moneyRound, num, plural } from '../../shared/numbers.ts'
import { edit, op, useLife, useToday } from '../store.ts'
import { Capture } from '../capture.tsx'
import { openActivity, openHabit, openReading } from '../forms.tsx'
import { inputClass } from '../form.tsx'
import { AREAS, Button, cx, Icon, IconButton, Mark, Panel } from '../ui.tsx'

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

export function Today() {
  const { data, settings } = useLife()
  const today = useToday()
  const [picked, setPicked] = useState<ISODate | null>(null)
  const day = picked ?? today
  const isToday = day === today
  const list = useMemo(() => todos(data, settings, today), [data, settings, today])
  const notes = useMemo(() => insights(data, settings, today), [data, settings, today])
  const quote = quoteOfDay(data.quotes, today)

  return (
    <>
      <header className="mb-5">
        <h1 className="text-4xl leading-[1.05] font-bold tracking-tight sm:text-5xl">{capital(WEEKDAYS[weekday(day)])}, {formatDay(day)}</h1>
        <p className="mt-2 text-lg text-soft">{isToday ? <Headline data={data} settings={settings} today={today} todoCount={list.length} /> : <>Você está vendo um dia passado. O que registrar aqui entra em {formatFull(day)}. <button type="button" onClick={() => setPicked(null)} className="font-semibold text-ink underline underline-offset-4">Voltar para hoje</button></>}</p>
      </header>
      <Capture day={day} />
      <Trail data={data} settings={settings} today={today} day={day} onPick={(d) => setPicked(d === today ? null : d)} />
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <div className="grid min-w-0 gap-5">
          {isToday && list.length > 0 && <Now list={list} data={data} />}
          <Habits data={data} day={day} today={today} />
          <DayLog data={data} day={day} />
        </div>
        <div className="grid min-w-0 gap-5">
          <Checkin key={day} data={data} day={day} />
          {isToday && notes.length > 0 && <Notes list={notes} />}
          {isToday && quote && (
            <figure className="px-1">
              <Quote size={18} aria-hidden className="mb-2 text-(--mind)" />
              <blockquote className="font-display text-xl leading-snug text-pretty">{quote.text}</blockquote>
              <figcaption className="mt-2 text-soft">{data.books.find((b) => b.id === quote.book_id)?.title ?? 'Seus destaques'}{quote.page ? `, p. ${quote.page}` : ''}</figcaption>
            </figure>
          )}
        </div>
      </div>
    </>
  )
}

/** Uma frase com o que mais importa, em vez de uma saudação. */
function Headline({ data, settings, today, todoCount }: { data: Data; settings: Settings; today: ISODate; todoCount: number }) {
  const o = outlook({ txs: data.transactions, recurring: data.recurring, month: monthOf(today), today, savingsTarget: settings.savings_target_cents })
  const b = (s: string) => <b className="font-semibold text-ink">{s}</b>
  if (!data.transactions.length && !data.recurring.length && !data.habit_entries.length)
    return <>Comece escrevendo algo que já aconteceu hoje. O resto do app se organiza a partir disso.</>
  const parts = []
  if (o.leftToday !== null) parts.push(o.leftToday >= 0 ? <span key="m">Ainda dá para gastar {b(moneyRound(o.leftToday))} hoje{o.spentToday > 0 ? '' : ' sem apertar o mês'}.</span> : <span key="m">Hoje você passou {b(moneyRound(-o.leftToday))} do ritmo do mês.</span>)
  if (todoCount) parts.push(<span key="t"> {b(plural(todoCount, 'coisa', 'coisas'))} {todoCount === 1 ? 'pede' : 'pedem'} atenção.</span>)
  return <>{parts.length ? parts : 'Tudo em dia por aqui.'}</>
}

const AREA_KEYS: Area[] = ['money', 'body', 'mind', 'garage']

/** Trilha: cada dia mostra quanto as quatro áreas apareceram. Clicar abre o dia para completar o que faltou. */
function Trail({ data, settings, today, day, onPick }: { data: Data; settings: Settings; today: ISODate; day: ISODate; onPick: (d: ISODate) => void }) {
  const traces = useMemo(() => dayTraces(data, settings, addDays(today, -20), today), [data, settings, today])
  return (
    <section aria-label="Últimos dias" className="my-6">
      <ol className="flex justify-between gap-0.5">
        {traces.map((t, i) => {
          const active = t.date === day
          const said = AREA_KEYS.filter((a) => t[a] > 0).map((a) => AREAS[a].label).join(', ') || 'sem registros'
          return (
            <li key={t.date} className={cx('min-w-0 flex-1', i < 11 && 'max-sm:hidden')}>
              <button type="button" onClick={() => onPick(t.date)} aria-pressed={active} aria-label={`${formatDay(t.date)}: ${said}`} title={`${formatDay(t.date)}: ${said}`} className={cx('flex w-full flex-col items-center gap-1.5 rounded-lg pt-2 pb-1.5 transition-colors', active ? 'bg-ink text-ground' : 'hover:bg-sunken')}>
                <span aria-hidden className="flex h-10 items-end gap-[2px]">
                  {AREA_KEYS.map((a) => <span key={a} className="w-[5px] rounded-[2px]" style={{ height: t[a] > 0 ? `${20 + t[a] * 80}%` : 3, background: t[a] > 0 ? `var(--${a})` : active ? 'color-mix(in oklab, var(--ground) 35%, transparent)' : 'var(--line)' }} />)}
                </span>
                <span className={cx('text-center text-xs leading-tight', !active && 'text-soft')}>{WEEKDAYS_SHORT[weekday(t.date)]}<b className="nums block text-sm font-semibold">{+t.date.slice(8)}</b></span>
              </button>
            </li>
          )
        })}
      </ol>
      <ul className="mt-2 flex flex-wrap gap-x-4 text-sm text-soft">{AREA_KEYS.map((a) => <li key={a} className="inline-flex items-center gap-1.5"><Mark area={a} className="!h-3" />{AREAS[a].label}</li>)}</ul>
    </section>
  )
}

function Now({ list, data }: { list: Todo[]; data: Data }) {
  const go = useNavigate()
  const [all, setAll] = useState(false)
  const run = (t: Todo) => {
    const a = t.action
    if (a.type === 'pay') void op('payRecurring', a, `${t.title.replace(/^(Pagar|Receber) /, '')} ${t.label === 'Paguei' ? 'pago' : 'recebido'}`)
    else if (a.type === 'settle') void edit('transactions', a.transaction_id, { status: 'paid' }, 'Marcado como pago')
    else if (a.type === 'workout') go(`/treinar/${a.plan_id}`)
    else if (a.type === 'read') openReading(data.books.find((b) => b.id === a.book_id)!)
    else go(a.to)
  }
  return (
    <Panel title="Agora" flush>
      <ul className="mt-1 divide-y divide-line">
        {(all ? list : list.slice(0, 5)).map((t) => (
          <li key={t.id} className="flex items-center gap-3 px-4 py-2.5 sm:px-5">
            <Mark area={t.area} className="!h-9" />
            <span className="min-w-0 flex-1"><b className="block font-semibold">{t.title}</b><span className={cx('text-sm', t.urgent ? 'text-warn' : 'text-soft')}>{t.detail}</span></span>
            <Button small variant="line" onClick={() => run(t)}>{t.label}</Button>
          </li>
        ))}
      </ul>
      {list.length > 5 && <div className="border-t border-line p-2"><Button small variant="ghost" className="w-full" onClick={() => setAll(!all)}>{all ? 'Mostrar menos' : `Mostrar mais ${list.length - 5}`}</Button></div>}
    </Panel>
  )
}

export function Habits({ data, day, today }: { data: Data; day: ISODate; today: ISODate }) {
  const rows = data.habits.filter((h) => !h.archived).sort((a, b) => a.position - b.position).map((h) => {
    const values = habitValues(h, data)
    return { h, value: values.get(day) ?? 0, stats: habitStats(h, values, today), due: isScheduled(h, day) }
  })
  const shown = rows.filter((r) => r.due || r.value > 0)
  const rest = rows.filter((r) => !r.due && r.value <= 0)
  const done = shown.filter((r) => isDone(r.h, r.value)).length
  return (
    <Panel area="body" title="Hábitos" action={<span className="text-soft">{shown.length ? `${done} de ${shown.length}` : ''}</span>}>
      {shown.length === 0 && <p className="text-soft">Nenhum hábito marcado para este dia. <button type="button" onClick={() => openHabit()} className="font-semibold text-ink underline underline-offset-4">Criar hábito</button></p>}
      <ul className="grid gap-2 sm:grid-cols-2">{shown.map((r) => <HabitTile key={r.h.id} {...r} day={day} />)}</ul>
      {rest.length > 0 && <p className="mt-3 text-sm text-soft">Folga neste dia: {rest.map((r) => r.h.name).join(', ')}.</p>}
    </Panel>
  )
}

function HabitTile({ h, value, stats, day }: { h: Row<'habits'>; value: number; stats: { streak: number }; day: ISODate }) {
  const done = isDone(h, value)
  const set = (v: number, mode: 'set' | 'add' = 'set') => op('setHabit', { habit_id: h.id, date: day, value: v, mode })
  const streak = stats.streak > 1 ? `${stats.streak} dias seguidos` : null
  if (h.kind === 'amount') {
    return (
      <li className="relative flex min-h-15 items-center gap-2 overflow-hidden rounded-xl bg-sunken pr-1.5 pl-3">
        <span aria-hidden className="absolute inset-y-0 left-0 bg-[color-mix(in_oklab,var(--area)_24%,var(--sunken))] transition-[width] duration-300" style={{ width: `${Math.min(1, value / (h.target || 1)) * 100}%` }} />
        <span className="relative flex min-w-0 flex-1 items-center gap-3"><Icon name={h.icon} /><span className="min-w-0"><b className="block font-semibold">{h.name}</b><span className="nums block text-sm text-soft">{num(value, 2)} de {num(h.target, 2)} {h.unit}</span></span></span>
        <IconButton label={`Tirar ${num(h.step, 2)} ${h.unit ?? ''} de ${h.name}`} className="relative" disabled={value <= 0} onClick={() => void set(-h.step, 'add')}><Minus size={18} /></IconButton>
        <IconButton label={`Somar ${num(h.step, 2)} ${h.unit ?? ''} em ${h.name}`} className="relative !bg-surface !text-ink" onClick={() => void set(h.step, 'add')}><Plus size={18} /></IconButton>
      </li>
    )
  }
  return (
    <li>
      <button type="button" aria-pressed={done} onClick={() => (h.source === 'activity' && !done ? openActivity(undefined, day) : void set(value > 0 ? 0 : 1))} className={cx('flex min-h-15 w-full items-center gap-3 rounded-xl px-3 text-left transition-colors', done ? 'bg-[color-mix(in_oklab,var(--area)_24%,var(--sunken))]' : 'bg-sunken hover:bg-line')}>
        <Icon name={h.icon} />
        <span className="min-w-0 flex-1"><b className="block font-semibold">{h.name}</b>{streak && <span className="block text-sm text-soft">{streak}</span>}</span>
        <span aria-hidden className={cx('grid size-7 place-items-center rounded-full border-2', done ? 'border-area bg-area text-ground' : 'border-soft/50')}>{done && <Check size={16} strokeWidth={3} />}</span>
      </button>
    </li>
  )
}

const FACES = { mood: ['Péssimo', 'Ruim', 'Normal', 'Bom', 'Ótimo'], energy: ['Esgotado', 'Baixa', 'Normal', 'Boa', 'Cheia'] }

function Checkin({ data, day }: { data: Data; day: ISODate }) {
  const row = data.checkins.find((c) => c.date === day)
  const [note, setNote] = useState(row?.note ?? '')
  const [sleep, setSleep] = useState(row?.sleep_hours?.toString().replace('.', ',') ?? '')
  const [before, setBefore] = useState(row)
  if (before !== row) { // uma captura pode ter mudado o dia por fora
    setBefore(row)
    setNote(row?.note ?? '')
    setSleep(row?.sleep_hours?.toString().replace('.', ',') ?? '')
  }
  const put = (patch: object) => op('saveCheckin', { date: day, ...patch })
  const saveSleep = () => {
    const n = sleep.trim() === '' ? null : Number(sleep.replace(',', '.'))
    if (n !== null && !(n >= 0 && n <= 24)) return setSleep(row?.sleep_hours?.toString().replace('.', ',') ?? '')
    if (n !== (row?.sleep_hours ?? null)) void put({ sleep_hours: n })
  }
  return (
    <Panel title="Como você está">
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-3">
          <label htmlFor="sono" className="font-semibold">Dormi</label>
          <span className="flex items-center gap-2"><input id="sono" inputMode="decimal" autoComplete="off" value={sleep} onChange={(e) => setSleep(e.target.value)} onBlur={saveSleep} onKeyDown={(e) => { if (e.key === 'Enter') saveSleep() }} placeholder="7,5" className={cx(inputClass, 'nums !w-20 text-center')} /><span className="text-soft">horas</span></span>
        </div>
        {(['mood', 'energy'] as const).map((k) => (
          <div key={k} className="flex items-center justify-between gap-3">
            <span id={`l-${k}`}><b className="block font-semibold">{k === 'mood' ? 'Humor' : 'Energia'}</b><span className="text-sm text-soft">{row?.[k] ? FACES[k][row[k]! - 1] : 'Toque para marcar'}</span></span>
            <span role="radiogroup" aria-labelledby={`l-${k}`} className="flex gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} type="button" role="radio" aria-checked={row?.[k] === n} aria-label={FACES[k][n - 1]} title={FACES[k][n - 1]} onClick={() => void put({ [k]: row?.[k] === n ? null : n })} className={cx('nums size-10 rounded-lg font-semibold transition-colors', row?.[k] && n <= row[k]! ? 'bg-ink text-ground' : 'bg-sunken text-soft hover:bg-line')}>{n}</button>
              ))}
            </span>
          </div>
        ))}
        <div>
          <label htmlFor="diario" className="mb-1 block font-semibold">Diário</label>
          <textarea id="diario" rows={3} value={note} onChange={(e) => setNote(e.target.value)} onBlur={() => { if (note.trim() !== (row?.note ?? '')) void put({ note: note.trim() || null }) }} placeholder="O que ficou deste dia?" className={cx(inputClass, 'py-2')} />
        </div>
      </div>
    </Panel>
  )
}

function Notes({ list }: { list: Insight[] }) {
  const go = useNavigate()
  const [all, setAll] = useState(false)
  return (
    <Panel title="O que os números mostram">
      <ul className="flex flex-col gap-4">
        {(all ? list : list.slice(0, 4)).map((i) => (
          <li key={i.id} className="flex gap-3">
            <Mark area={i.area} className="mt-1" />
            <div className="min-w-0"><p className="font-semibold">{i.title}</p><p className="text-soft">{i.detail}{i.to && <> <button type="button" onClick={() => go(i.to!)} className="font-semibold text-ink underline underline-offset-4">Abrir</button></>}</p></div>
          </li>
        ))}
      </ul>
      {list.length > 4 && <Button small variant="ghost" className="mt-3 -ml-3" onClick={() => setAll(!all)}>{all ? 'Mostrar menos' : `Mostrar mais ${list.length - 4}`}</Button>}
    </Panel>
  )
}

function DayLog({ data, day }: { data: Data; day: ISODate }) {
  const vehicle = (id: string) => data.vehicles.find((v) => v.id === id)?.name ?? ''
  const items: { id: string; at: string; area: Area; title: string; value: string }[] = [
    ...data.transactions.filter((t) => t.date === day && t.status === 'paid' && !t.vehicle_log_id).map((t) => ({ id: t.id, at: t.created_at, area: 'money' as const, title: t.description, value: `${t.type === 'income' ? '+' : '−'}${money(t.amount_cents)}` })),
    ...data.workout_sessions.filter((s) => s.date === day).map((s) => ({ id: s.id, at: s.created_at, area: 'body' as const, title: s.name, value: `${s.minutes} min` })),
    ...data.activities.filter((a) => a.date === day).map((a) => ({ id: a.id, at: a.created_at, area: 'body' as const, title: capital(a.type), value: [a.km && `${num(a.km)} km`, a.minutes && `${a.minutes} min`].filter(Boolean).join(' · ') })),
    ...data.measurements.filter((m) => m.date === day && m.weight_kg).map((m) => ({ id: m.id, at: m.created_at, area: 'body' as const, title: 'Peso', value: `${num(m.weight_kg!)} kg` })),
    ...data.reading_sessions.filter((s) => s.date === day).map((s) => ({ id: s.id, at: s.created_at, area: 'mind' as const, title: data.books.find((b) => b.id === s.book_id)?.title ?? 'Leitura', value: plural(s.pages, 'página', 'páginas') })),
    ...data.vehicle_logs.filter((l) => l.date === day).map((l) => ({ id: l.id, at: l.created_at, area: 'garage' as const, title: `${l.type === 'fuel' ? 'Abastecimento' : l.service} · ${vehicle(l.vehicle_id)}`, value: l.cost_cents ? `−${money(l.cost_cents)}` : '' })),
  ].sort((a, b) => a.at.localeCompare(b.at))
  if (!items.length) return null
  return (
    <Panel title="Registrado no dia">
      <ul className="flex flex-col gap-2.5">{items.map((i) => <li key={i.id} className="flex items-center gap-3"><Mark area={i.area} /><span className="min-w-0 flex-1">{i.title}</span><span className="nums whitespace-nowrap text-soft">{i.value}</span></li>)}</ul>
    </Panel>
  )
}
