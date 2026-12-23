import { lazy, Suspense, useEffect, useRef } from 'react'
import { BrowserRouter, Link, Navigate, NavLink, Outlet, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { CalendarCheck, Car, Dumbbell, BookOpen, Plus, Settings, Sun, Wallet, X } from 'lucide-react'
import { habitValues, isDone, isScheduled } from '../shared/body.ts'
import { dismiss, reload, useLife, useToasts, useToday } from './store.ts'
import { closeTopSheet, hasSheet, openSheet, SheetHost } from './sheets.tsx'
import { phone } from './phone.ts'
import { CaptureSheet } from './capture.tsx'
import { Button, cx, IconButton } from './ui.tsx'
import { Today } from './pages/Today.tsx'

const Money = lazy(() => import('./pages/Money.tsx'))
const Body = lazy(() => import('./pages/Body.tsx'))
const Workout = lazy(() => import('./pages/Workout.tsx'))
const Mind = lazy(() => import('./pages/Mind.tsx'))
const Garage = lazy(() => import('./pages/Garage.tsx'))
const Review = lazy(() => import('./pages/Review.tsx'))
const Setup = lazy(() => import('./pages/Setup.tsx'))

const NAV = [
  { to: '/', label: 'Hoje', icon: Sun, area: null, phone: true },
  { to: '/dinheiro', label: 'Dinheiro', icon: Wallet, area: 'money', phone: true },
  { to: '/corpo', label: 'Corpo', icon: Dumbbell, area: 'body', phone: true },
  { to: '/mente', label: 'Mente', icon: BookOpen, area: 'mind', phone: true },
  { to: '/garagem', label: 'Garagem', icon: Car, area: 'garage', phone: true },
  { to: '/revisao', label: 'Revisão', icon: CalendarCheck, area: null, phone: false },
  { to: '/ajustes', label: 'Ajustes', icon: Settings, area: null, phone: false },
] as const

const capture = () => openSheet((close) => <CaptureSheet onClose={close} />)

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Shell />}>
          <Route index element={<Today />} />
          <Route path="dinheiro/*" element={<Money />} />
          <Route path="corpo/*" element={<Body />} />
          <Route path="treinar/:id" element={<Workout />} />
          <Route path="mente/*" element={<Mind />} />
          <Route path="garagem/*" element={<Garage />} />
          <Route path="revisao" element={<Review />} />
          <Route path="ajustes" element={<Setup />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
      <SheetHost />
      <Toasts />
    </BrowserRouter>
  )
}

function Shell() {
  const { status } = useLife()
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  useReminders()
  useBackButton()
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement).closest?.('input, textarea, select, [contenteditable]')
      if (((e.key === '/' && !typing) || (e.key.toLowerCase() === 'k' && (e.ctrlKey || e.metaKey))) && !hasSheet()) {
        e.preventDefault()
        const field = document.getElementById('captura')
        if (field) field.focus()
        else capture()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  return (
    <div className="mx-auto flex max-w-[84rem]">
      <aside className="no-print sticky top-0 hidden h-dvh w-52 shrink-0 flex-col px-4 py-7 md:flex">
        <p className="mb-7 flex items-center gap-2.5 px-3 font-display text-lg font-bold"><img src="/icon.svg" alt="" className="size-7" />Life OS</p>
        {pathname !== '/' && !pathname.startsWith('/treinar') && <Button variant="line" className="mb-4" onClick={capture}><Plus size={18} aria-hidden />Registrar</Button>}
        <nav aria-label="Principal" className="flex flex-1 flex-col gap-0.5">
          {NAV.map((n, i) => (
            <NavLink key={n.to} to={n.to} end={n.to === '/'} className={({ isActive }) => cx('group flex min-h-11 items-center gap-3 rounded-lg px-3', i === 5 && 'mt-auto', isActive ? 'bg-sunken font-semibold' : 'text-soft hover:text-ink')}>
              {({ isActive }) => (<><n.icon size={18} aria-hidden style={{ color: isActive && n.area ? `var(--${n.area})` : undefined }} />{n.label}</>)}
            </NavLink>
          ))}
        </nav>
      </aside>

      <main className="min-w-0 flex-1 px-4 pt-6 pb-32 sm:px-6 md:pt-9 md:pb-16 lg:px-10">
        {pathname === '/' && (
          <div className="no-print mb-3 flex items-center md:hidden">
            <p className="mr-auto flex items-center gap-2 font-display font-bold"><img src="/icon.svg" alt="" className="size-6" />Life OS</p>
            {NAV.filter((n) => !n.phone).map((n) => <Link key={n.to} to={n.to} aria-label={n.label} className="grid size-11 place-items-center rounded-lg text-soft hover:text-ink"><n.icon size={21} aria-hidden /></Link>)}
          </div>
        )}
        {status === 'offline' && (
          <div role="alert" className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-warn p-4">
            {phone ? <p><b>Não consegui abrir seus dados.</b> Nada foi apagado. Tente de novo ou restaure uma cópia em Ajustes.</p> : <p><b>O Life OS foi fechado no computador.</b> Abra de novo; nada do que já foi salvo se perdeu.</p>}
            <Button small variant="line" onClick={() => void reload()}>Tentar de novo</Button>
          </div>
        )}
        {status === 'loading' ? <p className="text-soft">Abrindo…</p> : <Suspense fallback={<p className="text-soft">Abrindo…</p>}><Outlet /></Suspense>}
      </main>

      {!/^\/($|treinar|ajustes|revisao)/.test(pathname) && (
        <button type="button" onClick={capture} aria-label="Registrar" className="no-print hide-typing fixed right-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-20 grid size-14 place-items-center rounded-full bg-ink text-ground shadow-float md:hidden">
          <Plus size={26} aria-hidden />
        </button>
      )}
      <nav aria-label="Principal" className="no-print hide-typing fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:hidden">
        {NAV.filter((n) => n.phone).map((n) => (
          <NavLink key={n.to} to={n.to} end={n.to === '/'} className={({ isActive }) => cx('flex min-h-15 flex-col items-center justify-center gap-1 text-xs', isActive ? 'font-semibold' : 'text-soft')}>
            {({ isActive }) => (<><n.icon size={21} aria-hidden style={{ color: isActive && n.area ? `var(--${n.area})` : undefined }} />{n.label}</>)}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}

function Toasts() {
  const toasts = useToasts()
  const ref = useRef<HTMLDivElement>(null)
  // Reabre a cada aviso para ficar acima de janelas abertas depois dele.
  useEffect(() => {
    const el = ref.current!
    if (el.matches(':popover-open')) el.hidePopover()
    if (toasts.length) el.showPopover()
  }, [toasts])
  return (
    <div ref={ref} popover="manual" aria-live="polite" className="no-print pointer-events-none fixed inset-x-4 top-auto bottom-[calc(5rem+env(safe-area-inset-bottom))] m-0 mx-auto w-auto flex-col items-center gap-2 overflow-visible border-0 bg-transparent p-0 open:flex md:bottom-8">
      {toasts.map((t) => (
        <div key={t.id} role={t.tone === 'error' ? 'alert' : undefined} className="toast pointer-events-auto flex max-w-md items-center gap-2 rounded-xl bg-ink py-1.5 pr-1.5 pl-4 text-ground shadow-float">
          <span className="py-2">{t.text}</span>
          {t.undo && <button type="button" onClick={() => { dismiss(t.id); t.undo!() }} className="min-h-10 rounded-lg px-3 font-semibold underline underline-offset-4">Desfazer</button>}
          <IconButton label="Fechar aviso" onClick={() => dismiss(t.id)} className="!text-ground/70 hover:!bg-transparent hover:!text-ground"><X size={16} /></IconButton>
        </div>
      ))}
    </div>
  )
}

/** Botão voltar do Android: fecha a janela aberta, volta uma tela ou, na tela Hoje, sai do app. */
function useBackButton() {
  const { pathname } = useLocation()
  const go = useNavigate()
  useEffect(() => {
    (window as { lifeBack?: () => boolean }).lifeBack = () => {
      if (hasSheet()) { closeTopSheet(); return true }
      if (pathname === '/') return false
      if (window.history.state?.idx > 0) go(-1)
      else go('/', { replace: true })
      return true
    }
  }, [pathname, go])
}

/** Lembretes de hábitos no horário escolhido, enquanto o app estiver aberto. No celular, o Android avisa mesmo com ele fechado. */
function useReminders() {
  const { data, status } = useLife()
  const today = useToday()
  useEffect(() => {
    if (phone) { if (status === 'ready') phone.schedule(data, today); return }
    const check = () => {
      if (!('Notification' in window) || Notification.permission !== 'granted') return
      const now = new Date().toTimeString().slice(0, 5)
      const key = `lembretes-${today}`
      const sent: string[] = JSON.parse(localStorage.getItem(key) ?? '[]')
      for (const h of data.habits) {
        if (!h.reminder || h.archived || h.reminder > now || sent.includes(h.id) || !isScheduled(h, today) || isDone(h, habitValues(h, data).get(today))) continue
        new Notification(h.name, { body: 'Ainda não foi marcado hoje.', icon: '/icon.svg' })
        sent.push(h.id)
      }
      localStorage.setItem(key, JSON.stringify(sent))
    }
    const id = setInterval(check, 30_000)
    return () => clearInterval(id)
  }, [data, status, today])
}
