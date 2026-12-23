import { useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type CSSProperties, type ReactNode } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import {
  Bike, BookOpen, Brain, Check, Coffee, Droplets, Dumbbell, Flame, Footprints, Heart, Leaf, Milk, Moon, MoreHorizontal, Pill, Salad, Star, Sun, X, Zap, type LucideIcon,
} from 'lucide-react'
import type { Area } from '../shared/insights.ts'
import { clamp } from '../shared/numbers.ts'

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')
export const areaStyle = (area: Area) => ({ '--area': `var(--${area})` }) as CSSProperties
export const AREAS: Record<Area, { label: string; to: string }> = {
  money: { label: 'Dinheiro', to: '/dinheiro' }, body: { label: 'Corpo', to: '/corpo' }, mind: { label: 'Mente', to: '/mente' }, garage: { label: 'Garagem', to: '/garagem' },
}

export const ICONS: Record<string, LucideIcon> = { Droplets, Zap, Milk, Dumbbell, Bike, BookOpen, Pill, Moon, Sun, Heart, Salad, Leaf, Coffee, Footprints, Brain, Star, Flame, Check }
export function Icon({ name, size = 18 }: { name: string | null; size?: number }) {
  const I = ICONS[name ?? ''] ?? Check
  return <I size={size} aria-hidden />
}

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'solid' | 'line' | 'ghost' | 'danger'; small?: boolean }
export function Button({ variant = 'solid', small, className, type = 'button', ...p }: BtnProps) {
  return (
    <button
      type={type}
      className={cx(
        'inline-flex shrink-0 items-center justify-center gap-2 rounded-lg font-semibold whitespace-nowrap transition-colors',
        small ? 'min-h-9 px-3 text-sm' : 'min-h-11 px-4',
        variant === 'solid' && 'bg-ink text-ground hover:bg-ink/85',
        variant === 'line' && 'border border-line bg-surface hover:bg-sunken',
        variant === 'ghost' && 'text-soft hover:bg-sunken hover:text-ink',
        variant === 'danger' && 'text-warn hover:bg-warn/10',
        className,
      )}
      {...p}
    />
  )
}
export function IconButton({ label, className, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return <button type="button" aria-label={label} title={label} className={cx('grid size-10 shrink-0 place-items-center rounded-lg text-soft transition-colors hover:bg-sunken hover:text-ink', className)} {...p} />
}

export const Mark = ({ area, className }: { area: Area; className?: string }) => <span aria-hidden style={areaStyle(area)} className={cx('inline-block h-4 w-1 shrink-0 rounded-full bg-area', className)} />

export function Panel({ title, action, children, className, area, flush }: { title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; area?: Area; flush?: boolean }) {
  return (
    <section style={area && areaStyle(area)} className={cx('min-w-0 rounded-2xl border border-line bg-surface', !flush && 'p-4 sm:p-5', className)}>
      {(title || action) && (
        <div className={cx('flex min-h-9 items-center justify-between gap-3', flush ? 'px-4 pt-4 sm:px-5' : 'mb-3')}>
          <h2 className="text-lg leading-tight font-semibold">{title}</h2>
          {action}
        </div>
      )}
      {children}
    </section>
  )
}

export function PageHead({ title, children, sub }: { title: ReactNode; sub?: ReactNode; children?: ReactNode }) {
  return (
    <header className="mb-5 flex min-h-11 flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div className="min-w-0">
        <h1 className="text-3xl leading-[1.1] font-bold tracking-tight sm:text-4xl">{title}</h1>
        {sub && <p className="mt-2 max-w-prose text-soft">{sub}</p>}
      </div>
      {children && <div className="no-print flex flex-wrap items-center gap-2">{children}</div>}
    </header>
  )
}

export function Tabs({ items, area }: { items: { to: string; label: string; end?: boolean }[]; area: Area }) {
  const ref = useRef<HTMLElement>(null)
  const { pathname } = useLocation()
  // No celular a aba ativa pode ficar fora da tela.
  useEffect(() => { ref.current?.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center' }) }, [pathname])
  return (
    <nav ref={ref} aria-label="Seções" style={areaStyle(area)} className="no-print -mx-4 mb-6 flex gap-1 overflow-x-auto border-b border-line px-4 [scrollbar-width:none] sm:mx-0 sm:px-0">
      {items.map((t) => (
        <NavLink key={t.to} to={t.to} end={t.end ?? true} className={({ isActive }) => cx('-mb-px flex min-h-11 items-center border-b-2 px-3 whitespace-nowrap', isActive ? 'border-area font-semibold' : 'border-transparent text-soft hover:text-ink')}>
          {t.label}
        </NavLink>
      ))}
    </nav>
  )
}

export function Segmented<T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: readonly { value: T; label: string }[]; label: string }) {
  return (
    <div role="group" aria-label={label} className="flex rounded-lg bg-sunken p-1">
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)} className={cx('min-h-9 flex-1 rounded-md px-3 text-sm whitespace-nowrap', value === o.value ? 'bg-surface font-semibold shadow-sm' : 'text-soft hover:text-ink')}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function Empty({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-1 py-3">
      <p className="font-semibold">{title}</p>
      {children && <p className="max-w-prose text-soft">{children}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  )
}

/** Barra de progresso; passa a cor de alerta quando estoura e isso é ruim. */
export function Meter({ ratio, label, over }: { ratio: number; label: string; over?: boolean }) {
  return (
    <div role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(clamp(ratio, 0, 1) * 100)} className="h-2 overflow-hidden rounded-full bg-[color-mix(in_oklab,var(--area)_18%,var(--surface))]">
      <div className={cx('h-full rounded-full transition-[width] duration-300', over ? 'bg-warn' : 'bg-area')} style={{ width: `${clamp(ratio, 0, 1) * 100}%` }} />
    </div>
  )
}

export function Stat({ label, value, note, tone }: { label: string; value: ReactNode; note?: ReactNode; tone?: 'good' | 'warn' | null }) {
  return (
    <div className="min-w-0">
      <dt className="text-sm text-soft">{label}</dt>
      <dd className="font-display text-xl leading-snug font-semibold">{value}</dd>
      {note && <dd className={cx('text-sm', tone === 'good' ? 'text-good' : tone === 'warn' ? 'text-warn' : 'text-soft')}>{note}</dd>}
    </div>
  )
}

export function Sheet({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()
  useEffect(() => {
    const d = ref.current!
    if (!d.open) d.showModal()
    return () => d.close()
  }, [])
  return (
    <dialog
      ref={ref} aria-labelledby={id}
      onCancel={(e) => { e.preventDefault(); onClose() }}
      onMouseDown={(e) => { if (e.target === ref.current) onClose() }}
      className={cx('m-0 mt-auto max-h-[92dvh] w-full max-w-none overflow-y-auto overscroll-contain rounded-t-2xl bg-surface shadow-float sm:m-auto sm:rounded-2xl', wide ? 'sm:max-w-3xl' : 'sm:max-w-lg')}
    >
      <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-line bg-surface py-2 pr-2 pl-5">
        <h2 id={id} className="text-xl font-semibold">{title}</h2>
        <IconButton label="Fechar" onClick={onClose}><X size={20} /></IconButton>
      </div>
      <div className="p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">{children}</div>
    </dialog>
  )
}

export interface MenuItem { label: string; onClick: () => void; danger?: boolean }
export function Menu({ items, label = 'Mais opções' }: { items: MenuItem[]; label?: string }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const away = (e: Event) => { if (!ref.current?.contains(e.target as Node)) setOpen(false) }
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('pointerdown', away)
    document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', esc) }
  }, [open])
  return (
    <div ref={ref} className="no-print relative">
      <IconButton label={label} aria-expanded={open} onClick={() => setOpen(!open)}><MoreHorizontal size={18} /></IconButton>
      {open && (
        <div className="absolute top-full right-0 z-20 mt-1 min-w-44 rounded-xl border border-line bg-surface p-1 shadow-float">
          {items.map((i) => (
            <button key={i.label} type="button" onClick={() => { setOpen(false); i.onClick() }} className={cx('block min-h-10 w-full rounded-lg px-3 text-left hover:bg-sunken', i.danger && 'text-warn')}>{i.label}</button>
          ))}
        </div>
      )}
    </div>
  )
}
