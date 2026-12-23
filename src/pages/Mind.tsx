import { useMemo, useState } from 'react'
import { Link, Route, Routes, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Heart, Plus, Star } from 'lucide-react'
import { addDays, formatDay, formatFull, formatMonth, monthOf, WEEKDAYS, weekday } from '../../shared/dates.ts'
import type { Row } from '../../shared/entities.ts'
import { bookForecast, pagesOn } from '../../shared/mind.ts'
import { mean, normalize, num, plural, sum } from '../../shared/numbers.ts'
import { drop, edit, useData, useLife, useToday } from '../store.ts'
import { openBook, openQuote, openReading, STATUS_LABEL } from '../forms.tsx'
import { inputClass } from '../form.tsx'
import { Columns, LineChart } from '../charts.tsx'
import { areaStyle, Button, cx, Empty, IconButton, Menu, Meter, PageHead, Panel, Stat, Tabs } from '../ui.tsx'

const TABS = [{ to: '/mente', label: 'Livros' }, { to: '/mente/destaques', label: 'Destaques' }, { to: '/mente/diario', label: 'Diário' }]

export default function Mind() {
  return (
    <div style={areaStyle('mind')}>
      <Routes>
        <Route path="livro/:id" element={<BookPage />} />
        <Route path="*" element={<><PageHead title="Mente" /><Tabs items={TABS} area="mind" /><Routes><Route index element={<Books />} /><Route path="destaques" element={<Quotes />} /><Route path="diario" element={<Journal />} /></Routes></>} />
      </Routes>
    </div>
  )
}

function Cover({ book, className }: { book: Row<'books'>; className?: string }) {
  const [broken, setBroken] = useState(false)
  return book.cover && !broken
    ? <img src={book.cover} alt="" loading="lazy" onError={() => setBroken(true)} className={cx('aspect-2/3 rounded-md object-cover', className)} />
    : <span aria-hidden className={cx('flex aspect-2/3 items-end overflow-hidden rounded-md bg-area p-2 font-display text-xs leading-tight font-semibold text-ground', className)}>{book.title.slice(0, 40)}</span>
}
const Rating = ({ n }: { n: number }) => <span className="inline-flex gap-0.5" role="img" aria-label={`Nota ${n} de 5`}>{Array.from({ length: n }, (_, i) => <Star key={i} size={14} fill="currentColor" aria-hidden />)}</span>

function Books() {
  const { data, settings } = useLife()
  const today = useToday()
  const by = (s: Row<'books'>['status']) => data.books.filter((b) => b.status === s)
  const reading = by('reading')
  const days = Array.from({ length: 14 }, (_, i) => addDays(today, i - 13))
  const year = today.slice(0, 4)
  const doneYear = by('done').filter((b) => b.end_date?.startsWith(year))
  const month = data.reading_sessions.filter((s) => s.date > addDays(today, -30))
  if (!data.books.length) return <Panel><Empty title="Sua estante está vazia" action={<Button onClick={() => openBook()}><Plus size={18} aria-hidden />Adicionar livro</Button>}>Adicione o que está lendo agora. O app calcula seu ritmo e prevê quando você termina.</Empty></Panel>
  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <dl className="flex flex-wrap gap-x-10 gap-y-3"><Stat label="Páginas hoje" value={`${pagesOn(data.reading_sessions, today)} de ${settings.daily_pages}`} /><Stat label="Média em 30 dias" value={`${num(sum(month.map((s) => s.pages)) / 30)} por dia`} /><Stat label={`Livros em ${year}`} value={doneYear.length} /></dl>
        <Button variant="line" onClick={() => openBook()}><Plus size={18} aria-hidden />Livro</Button>
      </div>
      {reading.length > 0 && (
        <div className="grid gap-5 md:grid-cols-2">
          {reading.map((b) => {
            const f = bookForecast(b, data.reading_sessions, today)
            return (
              <Panel key={b.id}>
                <div className="flex gap-4">
                  <Link to={`/mente/livro/${b.id}`} className="shrink-0"><Cover book={b} className="w-24" /></Link>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <Link to={`/mente/livro/${b.id}`} className="font-display text-xl leading-tight font-semibold hover:underline">{b.title}</Link>
                    <p className="text-soft">{b.author}</p>
                    <div className="mt-auto pt-3">
                      <Meter ratio={b.total_pages ? b.current_page / b.total_pages : 0} label={`${b.title}: página ${b.current_page}`} />
                      <p className="mt-1.5 text-sm text-soft">Página {b.current_page}{b.total_pages ? ` de ${b.total_pages}` : ''}{f.finish ? `. No seu ritmo, termina em ${formatDay(f.finish)}` : ''}</p>
                      <Button small className="mt-3" onClick={() => openReading(b)}>Registrar leitura</Button>
                    </div>
                  </div>
                </div>
              </Panel>
            )
          })}
        </div>
      )}
      {month.length > 0 && <Panel title="Páginas por dia"><Columns format={(v) => (v ? num(v, 0) : '')} items={days.map((d) => ({ label: String(+d.slice(8)), value: pagesOn(data.reading_sessions, d), current: d === today }))} /></Panel>}
      {(['queue', 'wishlist', 'done', 'dropped'] as const).map((s) => {
        const list = by(s).sort((a, b) => (b.end_date ?? '').localeCompare(a.end_date ?? '') || a.created_at.localeCompare(b.created_at))
        return list.length > 0 && (
          <section key={s}>
            <h2 className="mb-3 text-lg font-semibold">{{ queue: 'Na fila', wishlist: 'Lista de desejos', done: 'Lidos', dropped: 'Abandonados' }[s]} <span className="font-sans font-normal text-soft">{list.length}</span></h2>
            <ul className="grid grid-cols-3 gap-4 sm:grid-cols-5 lg:grid-cols-7">
              {list.map((b) => <li key={b.id}><Link to={`/mente/livro/${b.id}`} className="block"><Cover book={b} className="w-full" /><b className="mt-1.5 block text-sm leading-tight font-semibold">{b.title}</b>{b.rating && <Rating n={b.rating} />}</Link></li>)}
            </ul>
          </section>
        )
      })}
    </div>
  )
}

function BookPage() {
  const { id } = useParams()
  const data = useData()
  const today = useToday()
  const go = useNavigate()
  const book = data.books.find((b) => b.id === id)
  if (!book) return <Empty title="Livro não encontrado" action={<Button variant="line" onClick={() => go('/mente')}>Voltar para os livros</Button>} />
  const sessions = data.reading_sessions.filter((s) => s.book_id === id).sort((a, b) => b.date.localeCompare(a.date) || b.created_at.localeCompare(a.created_at))
  const quotes = data.quotes.filter((q) => q.book_id === id)
  const f = bookForecast(book, data.reading_sessions, today)
  const minutes = sum(sessions.map((s) => s.minutes ?? 0))
  const timed = sessions.filter((s) => s.minutes)
  return (
    <>
      <Link to="/mente" className="mb-4 inline-flex min-h-9 items-center gap-1.5 text-soft hover:text-ink"><ArrowLeft size={16} aria-hidden />Livros</Link>
      <header className="mb-6 flex gap-5">
        <Cover book={book} className="w-28 shrink-0 self-start sm:w-36" />
        <div className="min-w-0 flex-1">
          <h1 className="text-3xl leading-tight font-bold sm:text-4xl">{book.title}</h1>
          <p className="mt-1 text-lg text-soft">{book.author}</p>
          <p className="mt-2 flex flex-wrap items-center gap-x-3">{STATUS_LABEL[book.status]}{book.end_date && ` em ${formatFull(book.end_date)}`}{book.rating && <Rating n={book.rating} />}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {book.status !== 'done' && <Button onClick={() => openReading(book)}>Registrar leitura</Button>}
            <Button variant="line" onClick={() => openQuote(undefined, book.id)}>Guardar destaque</Button>
            <Menu items={[{ label: 'Editar', onClick: () => openBook(book) }, { label: 'Excluir', danger: true, onClick: () => { void drop('books', book.id, `${book.title} excluído`); go('/mente') } }]} />
          </div>
        </div>
      </header>
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <Panel title="Progresso">
          <Meter ratio={book.total_pages ? book.current_page / book.total_pages : 0} label="Progresso do livro" />
          <dl className="mt-4 grid grid-cols-2 gap-4"><Stat label="Página" value={book.total_pages ? `${book.current_page} de ${book.total_pages}` : book.current_page} />{f.perDay && <Stat label="Ritmo" value={`${num(f.perDay)} por dia`} />}{f.finish && <Stat label="Previsão" value={formatDay(f.finish)} />}{minutes > 0 && <Stat label="Tempo de leitura" value={`${num(minutes / 60)} h`} note={timed.length ? `${num((sum(timed.map((s) => s.pages)) / minutes) * 60, 0)} páginas por hora` : null} />}</dl>
          {book.learnings && <><h3 className="mt-5 mb-1 font-semibold">O que aprendi</h3><p className="whitespace-pre-wrap">{book.learnings}</p></>}
        </Panel>
        <Panel title="Sessões">
          {sessions.length ? <ul className="divide-y divide-line">{sessions.map((s) => <li key={s.id} className="flex items-center gap-2 py-1"><div className="min-w-0 flex-1"><b className="font-semibold">{plural(s.pages, 'página', 'páginas')}</b><span className="block text-sm text-soft">{formatFull(s.date)}{s.minutes ? ` · ${s.minutes} min` : ''}{s.notes ? ` · ${s.notes}` : ''}</span></div><Menu items={[{ label: 'Excluir', danger: true, onClick: () => void drop('reading_sessions', s.id, 'Sessão excluída') }]} /></li>)}</ul> : <p className="text-soft">Nenhuma leitura registrada ainda.</p>}
        </Panel>
        {quotes.length > 0 && <div className="lg:col-span-2"><h2 className="mb-3 text-lg font-semibold">Destaques</h2><QuoteList list={quotes} /></div>}
      </div>
    </>
  )
}

function QuoteList({ list }: { list: Row<'quotes'>[] }) {
  const books = useData().books
  return (
    <ul className="grid items-start gap-4 md:grid-cols-2">
      {list.map((q) => (
        <li key={q.id} className="flex flex-col rounded-2xl border border-line bg-surface p-5 pb-3">
          <blockquote className="font-display text-lg leading-snug whitespace-pre-wrap">{q.text}</blockquote>
          <div className="mt-2 flex items-center gap-1"><p className="min-w-0 flex-1 truncate text-sm text-soft">{[books.find((b) => b.id === q.book_id)?.title, q.chapter, q.page && `p. ${q.page}`].filter(Boolean).join(' · ')}</p>
            <IconButton label={q.favorite ? 'Tirar dos favoritos' : 'Marcar como favorito'} aria-pressed={q.favorite} onClick={() => void edit('quotes', q.id, { favorite: !q.favorite })}><Heart size={18} fill={q.favorite ? 'var(--area)' : 'none'} color={q.favorite ? 'var(--area)' : undefined} /></IconButton>
            <Menu items={[{ label: 'Editar', onClick: () => openQuote(q) }, { label: 'Excluir', danger: true, onClick: () => void drop('quotes', q.id, 'Destaque excluído') }]} /></div>
        </li>
      ))}
    </ul>
  )
}

function Quotes() {
  const data = useData()
  const [q, setQ] = useState('')
  const title = new Map(data.books.map((b) => [b.id, b.title]))
  const list = data.quotes.filter((x) => normalize(`${x.text} ${x.chapter ?? ''} ${title.get(x.book_id ?? '') ?? ''}`).includes(normalize(q.trim()))).sort((a, b) => Number(b.favorite) - Number(a.favorite) || b.created_at.localeCompare(a.created_at))
  if (!data.quotes.length) return <Panel><Empty title="Nenhum destaque ainda" action={<Button onClick={() => openQuote()}><Plus size={18} aria-hidden />Guardar destaque</Button>}>Guarde trechos e ideias. Um deles reaparece na tela Hoje a cada dia, para não cair no esquecimento.</Empty></Panel>
  return (
    <>
      <div className="mb-4 flex gap-2"><input type="search" aria-label="Buscar destaques" placeholder="Buscar por palavra ou livro" value={q} onChange={(e) => setQ(e.target.value)} className={cx(inputClass, '!bg-surface')} /><Button variant="line" onClick={() => openQuote()}><Plus size={18} aria-hidden />Destaque</Button></div>
      {list.length ? <QuoteList list={list} /> : <p className="text-soft">Nada encontrado para “{q}”.</p>}
    </>
  )
}

function Journal() {
  const data = useData()
  const today = useToday()
  const rows = useMemo(() => [...data.checkins].sort((a, b) => b.date.localeCompare(a.date)), [data.checkins])
  const days = Array.from({ length: 30 }, (_, i) => addDays(today, i - 29))
  const at = new Map(rows.map((r) => [r.date, r]))
  const recent = days.map((d) => at.get(d))
  const avg = (k: 'mood' | 'energy' | 'sleep_hours') => { const v = recent.flatMap((r) => (r?.[k] ? [r[k]!] : [])); return v.length ? num(mean(v)) : 'Sem dados' }
  const notes = rows.filter((r) => r.note)
  if (!rows.length) return <Panel><Empty title="O diário começa na tela Hoje">Marque sono, humor e energia e escreva uma linha. Com algumas semanas, o app mostra o que anda junto com os seus dias bons.</Empty></Panel>
  return (
    <div className="grid gap-5">
      <Panel title="Últimos 30 dias">
        <dl className="mb-4 grid grid-cols-3 gap-4"><Stat label="Humor médio" value={avg('mood')} /><Stat label="Energia média" value={avg('energy')} /><Stat label="Sono médio" value={avg('sleep_hours') === 'Sem dados' ? 'Sem dados' : `${avg('sleep_hours')} h`} /></dl>
        <LineChart title="Humor e energia nos últimos 30 dias" labels={days.map(formatDay)} range={[1, 5]} format={(n) => num(n)} axis={(n) => num(n)} series={[{ name: 'Humor', color: 'var(--mind)', values: recent.map((r) => r?.mood ?? null) }, { name: 'Energia', color: 'var(--garage)', values: recent.map((r) => r?.energy ?? null) }]} />
      </Panel>
      {[...Map.groupBy(notes, (r) => monthOf(r.date))].map(([m, list]) => (
        <section key={m}><h2 className="mb-2 text-lg font-semibold first-letter:uppercase">{formatMonth(m)}</h2>
          <ul className="divide-y divide-line border-y border-line">{list.map((r) => <li key={r.id} className="grid gap-x-6 gap-y-1 py-4 sm:grid-cols-[9rem_1fr]"><p className="text-soft"><b className="font-semibold text-ink">{+r.date.slice(8)}</b>, {WEEKDAYS[weekday(r.date)]}<span className="block text-sm">{[r.mood && `humor ${r.mood}`, r.sleep_hours && `${num(r.sleep_hours)} h de sono`].filter(Boolean).join(' · ')}</span></p><p className="max-w-prose whitespace-pre-wrap">{r.note}</p></li>)}</ul>
        </section>
      ))}
    </div>
  )
}
