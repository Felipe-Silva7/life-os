import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import { addDays, diffDays, formatDay, startOfWeek, type ISODate } from '../shared/dates.ts'
import { cx } from './ui.tsx'

function useWidth() {
  const ref = useRef<HTMLDivElement>(null)
  const [w, setW] = useState(0)
  useEffect(() => {
    const o = new ResizeObserver(([e]) => setW(e.contentRect.width))
    o.observe(ref.current!)
    return () => o.disconnect()
  }, [])
  return [ref, w] as const
}

/** Escala com números redondos: 0 / 500 / 1.000. */
function ticks(lo: number, hi: number, n = 3): number[] {
  if (hi <= lo) hi = lo + 1
  const raw = (hi - lo) / n
  const mag = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw)!
  const out: number[] = []
  for (let t = Math.floor(lo / step) * step; t < hi + step; t += step) out.push(Math.round(t * 1e6) / 1e6)
  return out
}

export interface Series { name: string; color: string; values: (number | null)[]; area?: boolean }

export function LineChart({ series, labels, format, axis = format, height = 200, zero = true, range, title }: {
  series: Series[]; labels: string[]; format: (n: number) => string; axis?: (n: number) => string; height?: number; zero?: boolean; range?: [number, number]; title: string
}) {
  const [ref, width] = useWidth()
  const [at, setAt] = useState<number | null>(null)
  const all = series.flatMap((s) => s.values.filter((v): v is number => v !== null))
  const n = labels.length
  if (!all.length) return null
  const lo = zero ? Math.min(0, ...all) : Math.min(...all)
  const ys = range ? Array.from({ length: range[1] - range[0] + 1 }, (_, i) => range[0] + i) : ticks(lo, Math.max(...all))
  const [y0, y1] = [ys[0], ys.at(-1)!]
  const left = 8 + Math.max(...ys.map((t) => axis(t).length)) * 7
  const box = { l: left, r: 10, t: 10, b: 24 }
  const X = (i: number) => box.l + (n < 2 ? 0.5 : i / (n - 1)) * (width - box.l - box.r)
  const Y = (v: number) => box.t + (1 - (v - y0) / (y1 - y0)) * (height - box.t - box.b)
  const path = (vals: (number | null)[]) => vals.reduce((d, v, i) => (v === null ? d : `${d}${d === '' ? 'M' : 'L'}${X(i).toFixed(1)},${Y(v).toFixed(1)}`), '')
  const move = (e: PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    setAt(Math.max(0, Math.min(n - 1, Math.round(((e.clientX - r.left - box.l) / (width - box.l - box.r)) * (n - 1)))))
  }
  const key = (e: KeyboardEvent) => {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (d) { e.preventDefault(); setAt((a) => Math.max(0, Math.min(n - 1, (a ?? n - 1) + d))) }
  }
  const shown = n <= 1 ? [0] : [...new Set([0, Math.round((n - 1) / 2), n - 1])]
  return (
    <figure className="min-w-0">
      {series.length > 1 && (
        <figcaption className="mb-2 flex flex-wrap gap-x-4 text-sm text-soft">
          {series.map((s) => <span key={s.name} className="inline-flex items-center gap-1.5"><span aria-hidden className="h-0.5 w-4 rounded" style={{ background: s.color }} />{s.name}</span>)}
        </figcaption>
      )}
      <div ref={ref} className="relative" style={{ height }}>
        {width > 0 && (
          <svg width={width} height={height} role="img" aria-label={title} tabIndex={0} onPointerMove={move} onPointerLeave={() => setAt(null)} onKeyDown={key} onBlur={() => setAt(null)} className="block touch-pan-y">
            {ys.map((t) => (
              <g key={t}>
                <line x1={box.l} x2={width - box.r} y1={Y(t)} y2={Y(t)} stroke="var(--line)" />
                <text x={box.l - 8} y={Y(t) + 4} textAnchor="end" fontSize="12" fill="var(--soft)" className="nums">{axis(t)}</text>
              </g>
            ))}
            {shown.map((i) => <text key={i} x={X(i)} y={height - 5} textAnchor={n < 2 ? 'middle' : i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'} fontSize="12" fill="var(--soft)">{labels[i]}</text>)}
            {at !== null && <line x1={X(at)} x2={X(at)} y1={box.t} y2={height - box.b} stroke="var(--soft)" />}
            {series.map((s) => {
              const pts = s.values.flatMap((v, i) => (v === null ? [] : [i]))
              const last = pts.at(-1)
              return (
                <g key={s.name}>
                  {s.area && pts.length > 1 && <path d={`${path(s.values)}L${X(last!)},${Y(Math.max(y0, 0))}L${X(pts[0])},${Y(Math.max(y0, 0))}Z`} fill={s.color} opacity=".1" />}
                  <path d={path(s.values)} fill="none" stroke={s.color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
                  {(at !== null ? s.values[at] !== null ? [at] : [] : last !== undefined ? [last] : []).map((i) => <circle key={i} cx={X(i)} cy={Y(s.values[i]!)} r="4.5" fill={s.color} stroke="var(--surface)" strokeWidth="2" />)}
                </g>
              )
            })}
          </svg>
        )}
        {at !== null && (
          <Tip x={X(at)} width={width}>
            <p className="text-soft">{labels[at]}</p>
            {series.map((s) => s.values[at] !== null && s.values[at] !== undefined && <p key={s.name} className="nums flex items-center gap-1.5"><span aria-hidden className="size-2 rounded-full" style={{ background: s.color }} /><b>{format(s.values[at]!)}</b>{series.length > 1 && <span className="text-soft">{s.name}</span>}</p>)}
          </Tip>
        )}
      </div>
    </figure>
  )
}

function Tip({ x, width, children }: { x: number; width: number; children: ReactNode }) {
  return <div role="status" className="pointer-events-none absolute top-0 z-10 rounded-lg border border-line bg-surface px-3 py-2 text-sm whitespace-nowrap shadow-float" style={x > width / 2 ? { right: width - x + 12 } : { left: x + 12 }}>{children}</div>
}

export function Columns({ items, format, height = 160, color = 'var(--area)' }: { items: { label: string; value: number; current?: boolean }[]; format: (n: number) => string; height?: number; color?: string }) {
  const max = Math.max(...items.map((i) => i.value), 1)
  return (
    <ol className="flex items-end gap-0.5" style={{ height }}>
      {items.map((i, k) => (
        <li key={k} className="group flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1" title={`${i.label}: ${format(i.value)}`}>
          <span className={cx('nums text-xs whitespace-nowrap', i.current ? 'font-semibold' : 'text-soft')}>{format(i.value)}</span>
          <span className="w-full max-w-6 rounded-t" style={{ height: `${(i.value / max) * 72}%`, minHeight: i.value ? 3 : 1, background: i.value ? color : 'var(--line)', opacity: i.current === false ? 0.45 : 1 }} />
          <span className="text-xs text-soft">{i.label}</span>
        </li>
      ))}
    </ol>
  )
}

/** Calendário em semanas: um quadradinho por dia, intensidade pelo quanto da meta foi feito. */
export function Heatmap({ from, today, value, describe, onPick }: { from: ISODate; today: ISODate; value: (d: ISODate) => number | null; describe: (d: ISODate) => string; onPick?: (d: ISODate) => void }) {
  const start = startOfWeek(from)
  const weeks = Math.floor(diffDays(start, today) / 7) + 1
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => { if (box.current) box.current.scrollLeft = box.current.scrollWidth }, [weeks])
  return (
    <div ref={box} className="overflow-x-auto pb-1">
      <div className="grid w-max grid-flow-col grid-rows-7 gap-[3px]">
        {Array.from({ length: weeks * 7 }, (_, i) => {
          const d = addDays(start, i)
          if (d > today) return <span key={d} />
          const v = value(d)
          const label = `${formatDay(d)}: ${describe(d)}`
          return (
            <button
              key={d} type="button" tabIndex={-1} title={label} aria-label={label} disabled={!onPick} onClick={() => onPick?.(d)}
              className={cx('size-3.5 rounded-[3px] !opacity-100', d === today && 'outline-2 outline-ink')}
              style={{ background: v === null ? 'transparent' : v <= 0 ? 'var(--sunken)' : `color-mix(in oklab, var(--area) ${Math.round(30 + Math.min(1, v) * 70)}%, var(--surface))`, boxShadow: v === null ? 'inset 0 0 0 1px var(--line)' : undefined }}
            />
          )
        })}
      </div>
    </div>
  )
}
