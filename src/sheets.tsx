import { Fragment, useSyncExternalStore, type ReactNode } from 'react'

let stack: { id: number; node: ReactNode }[] = []
let next = 0
const subs = new Set<() => void>()
const set = (s: typeof stack) => { stack = s; subs.forEach((f) => f()) }

/** Abre uma janela por cima de qualquer tela. */
export function openSheet(render: (close: () => void) => ReactNode) {
  const id = ++next
  set([...stack, { id, node: render(() => set(stack.filter((s) => s.id !== id))) }])
}
export const hasSheet = () => stack.length > 0
export const closeTopSheet = () => set(stack.slice(0, -1))

export function SheetHost() {
  const all = useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f) }, () => stack)
  return all.map((s) => <Fragment key={s.id}>{s.node}</Fragment>)
}
