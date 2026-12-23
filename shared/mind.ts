import type { Row } from './entities.ts'
import { addDays, diffDays, type ISODate } from './dates.ts'
import { sum } from './numbers.ts'

type Book = Row<'books'>
type Session = Row<'reading_sessions'>

export const pagesOn = (sessions: Session[], date: ISODate) => sum(sessions.filter((s) => s.date === date).map((s) => s.pages))

export interface BookForecast { left: number; perDay: number | null; finish: ISODate | null }

/** Ritmo real, contando também os dias em que você não leu. */
export function bookForecast(book: Book, sessions: Session[], today: ISODate): BookForecast {
  const left = Math.max(0, (book.total_pages ?? 0) - book.current_page)
  const mine = sessions.filter((s) => s.book_id === book.id && s.date > addDays(today, -21) && s.date <= today)
  if (!mine.length || !left) return { left, perDay: null, finish: null }
  const first = mine.reduce((a, s) => (s.date < a ? s.date : a), today)
  const perDay = sum(mine.map((s) => s.pages)) / Math.max(3, diffDays(first, today) + 1)
  const days = Math.ceil(left / perDay)
  return { left, perDay, finish: days > 730 ? null : addDays(today, days) }
}

/** Um destaque por dia, girando por todos. Favoritos aparecem com o dobro da frequência. */
export function quoteOfDay(quotes: Row<'quotes'>[], today: ISODate): Row<'quotes'> | null {
  const pool = quotes.flatMap((q) => (q.favorite ? [q, q] : [q]))
  if (!pool.length) return null
  const step = 7 % pool.length === 0 ? 1 : 7
  return pool[(((diffDays('2024-01-01', today) * step) % pool.length) + pool.length) % pool.length]
}
