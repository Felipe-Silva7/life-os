import { useEffect, useState, useSyncExternalStore } from 'react'
import { emptyData, DEFAULT_SETTINGS, type Data, type Draft, type Row, type Settings, type Table } from '../shared/entities.ts'
import { todayISO, type ISODate } from '../shared/dates.ts'
import { UserError } from '../core/store.ts'
import { phone } from './phone.ts'

interface State {
  status: 'loading' | 'ready' | 'offline'
  data: Data
  settings: Settings
  rev: number
  remote: boolean
  backupWarning: string | null
}
let state: State = { status: 'loading', data: emptyData(), settings: DEFAULT_SETTINGS, rev: 0, remote: false, backupWarning: null }
const subs = new Set<() => void>()
const set = (patch: Partial<State>) => { state = { ...state, ...patch }; subs.forEach((f) => f()) }
const subscribe = (f: () => void) => { subs.add(f); return () => subs.delete(f) }

export const useLife = () => useSyncExternalStore(subscribe, () => state)
export const useData = () => useLife().data

export class ApiError extends Error {}

export async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  if (phone) {
    try { return (await phone.request(method, path, body)) as T } catch (e) {
      if (e instanceof UserError) throw new ApiError(e.message)
      console.error(e)
      throw new ApiError('Algo deu errado e nada foi gravado. Tente de novo.')
    }
  }
  let r: Response
  try {
    const raw = body instanceof Blob
    r = await fetch(`/api/${path}`, { method, headers: method === 'GET' ? {} : { 'x-lifeos': '1' }, body: body === undefined ? undefined : raw ? body : JSON.stringify(body) })
  } catch {
    set({ status: 'offline' })
    throw new ApiError('O Life OS foi fechado no computador. Abra de novo para continuar.')
  }
  const json = await r.json().catch(() => null)
  if (!r.ok) throw new ApiError(json?.error ?? 'Algo deu errado. Tente de novo.')
  return json as T
}

export async function reload() {
  try {
    const r = await request<Omit<State, 'status'>>('GET', 'data')
    set({ ...r, status: 'ready' })
  } catch (e) {
    // No celular não há servidor para esperar: o que falhou precisa aparecer.
    if (phone) set({ status: 'offline' })
    if (phone) toast((e as Error).message, 'error')
  }
}

/** Outro aparelho pode ter gravado algo: confere ao voltar para o app e de tempos em tempos. */
async function refreshIfStale() {
  if (document.hidden) return
  try {
    const { rev } = await request<{ rev: number }>('GET', 'rev')
    if (rev !== state.rev || state.status === 'offline') await reload()
  } catch { /* offline */ }
}
export function startSync() {
  void reload()
  document.addEventListener('visibilitychange', refreshIfStale)
  window.addEventListener('focus', refreshIfStale)
  setInterval(refreshIfStale, 20_000)
}

// ——— Avisos ———

export interface Toast { id: number; text: string; tone: 'ok' | 'error'; undo?: () => void }
let toasts: Toast[] = []
const toastSubs = new Set<() => void>()
const setToasts = (t: Toast[]) => { toasts = t; toastSubs.forEach((f) => f()) }
let toastId = 0
export const useToasts = () => useSyncExternalStore((f) => { toastSubs.add(f); return () => toastSubs.delete(f) }, () => toasts)
export const dismiss = (id: number) => setToasts(toasts.filter((t) => t.id !== id))
export function toast(text: string, tone: Toast['tone'] = 'ok', undo?: () => void) {
  const id = ++toastId
  setToasts([...toasts.slice(-2), { id, text, tone, undo }])
  setTimeout(() => dismiss(id), tone === 'error' ? 8000 : undo ? 7000 : 3500)
}

// ——— Gravação ———

interface WriteResult<T> { result: T; changes: Partial<Record<Table, { upsert: Row<Table>[]; remove: string[] }>>; undo: unknown[]; previous: number; rev: number }

function apply(w: WriteResult<unknown>) {
  if (w.previous !== state.rev) return void reload()
  const data = { ...state.data } as Record<Table, Row<Table>[]>
  for (const [t, c] of Object.entries(w.changes) as [Table, { upsert: Row<Table>[]; remove: string[] }][]) {
    const up = new Map(c.upsert.map((r) => [r.id, r]))
    const gone = new Set(c.remove)
    const kept = data[t].filter((r) => !gone.has(r.id)).map((r) => { const n = up.get(r.id); up.delete(r.id); return n ?? r })
    data[t] = [...kept, ...up.values()]
  }
  set({ data: data as unknown as Data, rev: w.rev })
}

/** Grava e aplica só o que mudou. Com mensagem, mostra aviso com "Desfazer". Devolve undefined se falhar (o erro já foi mostrado). */
async function write<T>(method: string, path: string, body: unknown, message?: string): Promise<T | undefined> {
  try {
    const w = await request<WriteResult<T>>(method, path, body)
    apply(w)
    if (message) toast(message, 'ok', w.undo.length ? () => void write('POST', 'undo', { changes: w.undo }).then(() => toast('Desfeito')) : undefined)
    return w.result ?? (null as T)
  } catch (e) {
    toast(e instanceof Error ? e.message : 'Não foi possível gravar.', 'error')
    return undefined
  }
}

export const add = <T extends Table>(t: T, draft: Draft<T>, msg?: string) => write<Row<T>>('POST', `t/${t}`, draft, msg)
export const edit = <T extends Table>(t: T, id: string, patch: Draft<T>, msg?: string) => write<Row<T>>('PATCH', `t/${t}/${id}`, patch, msg)
export const drop = (t: Table, id: string, msg = 'Excluído') => write<null>('DELETE', `t/${t}/${id}`, undefined, msg)
export const op = <T = null>(name: string, args: object, msg?: string) => write<T>('POST', `op/${name}`, args, msg)
export const save = <T extends Table>(t: T, id: string | undefined, draft: Draft<T>, msg = 'Salvo') => (id ? edit(t, id, draft, msg) : add(t, draft, msg))

export async function saveSettings(patch: Partial<Settings>, msg = 'Salvo'): Promise<boolean> {
  try {
    const r = await request<{ settings: Settings; rev: number }>('PATCH', 'settings', patch)
    set({ settings: r.settings, rev: r.rev })
    toast(msg)
    return true
  } catch (e) {
    toast((e as Error).message, 'error')
    return false
  }
}

export function useToday(): ISODate {
  const [today, setToday] = useState(todayISO)
  useEffect(() => {
    const id = setInterval(() => setToday(todayISO()), 15_000)
    return () => clearInterval(id)
  }, [])
  return today
}
