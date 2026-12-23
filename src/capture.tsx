import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { CornerDownLeft } from 'lucide-react'
import { understand } from '../shared/capture.ts'
import type { ISODate } from '../shared/dates.ts'
import { plural } from '../shared/numbers.ts'
import { op, useData, useToday } from './store.ts'
import { Button, Mark, Sheet } from './ui.tsx'

const EXAMPLES = ['gastei 45,90 no mercado', 'bebi 500ml', 'li 20 páginas', 'pedalei 18 km em 1h', 'dormi 7h30', 'recebi 3 mil de salário', 'peso 78,4', 'comprei tênis 300 em 3x', 'nota: hoje foi um bom dia']

export function Capture({ day, onSaved, autoFocus }: { day?: ISODate; onSaved?: () => void; autoFocus?: boolean }) {
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const data = useData()
  const today = useToday()
  const { items, ignored } = useMemo(() => (text.trim() ? understand(text, { ...data, today, day }) : { items: [], ignored: [] }), [text, data, today, day])
  const example = useMemo(() => EXAMPLES[Math.floor(Math.random() * EXAMPLES.length)], [])

  useEffect(() => { if (autoFocus) input.current?.focus() }, [autoFocus])

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!items.length || busy) return
    setBusy(true)
    const ok = await op('saveIntents', { intents: items.map((i) => i.intent) }, items.length === 1 ? `${items[0].title} registrado` : `${plural(items.length, 'registro salvo', 'registros salvos')}`)
    setBusy(false)
    if (ok !== undefined) { setText(ignored.join(', ')); onSaved?.() }
  }

  return (
    <form onSubmit={submit} className="rounded-2xl border border-line bg-surface focus-within:border-ink">
      <div className="flex items-center gap-2 p-2 pl-4 sm:pl-5">
        <label htmlFor="captura" className="sr-only">Escreva o que aconteceu</label>
        <input
          id="captura" ref={input} value={text} onChange={(e) => setText(e.target.value)} autoComplete="off" enterKeyHint="done"
          placeholder={`Escreva o que aconteceu: ${example}`} className="min-h-12 min-w-0 flex-1 bg-transparent text-base outline-none sm:text-lg"
        />
        <Button type="submit" disabled={!items.length || busy} aria-label="Registrar"><span className="hidden sm:inline">Registrar</span><CornerDownLeft size={18} aria-hidden /></Button>
      </div>
      <div aria-live="polite">
        {(items.length > 0 || ignored.length > 0) && (
          <ul className="flex flex-col gap-2 border-t border-line px-4 py-3 sm:px-5">
            {items.map((i, k) => <li key={k} className="flex items-start gap-3"><Mark area={i.area} className="mt-1" /><span><b className="font-semibold">{i.title}</b> <span className="text-soft">{i.detail}</span></span></li>)}
            {ignored.map((s, k) => <li key={`x${k}`} className="text-soft">Não entendi “{s}”. Diga o que foi, por exemplo “{/^\D*\d+\D*$/.test(s) ? `${s} no almoço` : 'gastei 20 no almoço'}”.</li>)}
          </ul>
        )}
      </div>
    </form>
  )
}

/** Abre em qualquer tela com "/" ou Ctrl+K. */
export function CaptureSheet({ onClose }: { onClose: () => void }) {
  return (
    <Sheet title="Registrar" onClose={onClose} wide>
      <Capture autoFocus onSaved={onClose} />
      <p className="mt-3 text-sm text-soft">Dá para juntar tudo numa frase: “ontem gastei 32 no almoço, bebi 2 litros e li 15 páginas”.</p>
    </Sheet>
  )
}
