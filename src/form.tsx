import { useId, useState, type FormEvent, type ReactNode } from 'react'
import { ImagePlus, X } from 'lucide-react'
import { WEEKDAYS, WEEKDAYS_SHORT } from '../shared/dates.ts'
import { parseMoney, parseNumber } from '../shared/numbers.ts'
import { request, toast } from './store.ts'
import { Button, cx, Sheet } from './ui.tsx'

type Value = string | number | boolean | number[] | null | undefined
export type Values = Record<string, Value>
interface Base { name: string; label: string; required?: boolean; hint?: string; half?: boolean; show?: (v: Values) => boolean }
export type FieldSpec = Base & (
  | { type: 'text' | 'date' | 'time'; placeholder?: string; suggestions?: string[] }
  | { type: 'textarea'; placeholder?: string }
  | { type: 'money' }
  | { type: 'number'; suffix?: string; integer?: boolean; min?: number; max?: number }
  | { type: 'select'; options: { value: string; label: string }[]; empty?: string }
  | { type: 'choice'; options: { value: string; label: string }[] }
  | { type: 'weekdays' } | { type: 'toggle' } | { type: 'image' }
)

export const inputClass = 'min-h-11 w-full rounded-lg border border-line bg-ground px-3 focus:border-ink focus:outline-none'

const show = (f: FieldSpec, v: Value): Value =>
  f.type === 'money' ? (typeof v === 'number' ? (v / 100).toFixed(2).replace('.', ',') : '') : f.type === 'number' ? (typeof v === 'number' ? String(v).replace('.', ',') : '') : v ?? (f.type === 'toggle' ? false : f.type === 'weekdays' ? [] : '')

/** Todos os cadastros usam este formulário: mesma validação, mesmo teclado, mesmas mensagens. */
export function FormSheet({ title, fields, initial = {}, submit = 'Salvar', onSubmit, onClose, extra }: {
  title: string; fields: FieldSpec[]; initial?: Values; submit?: string; onSubmit: (v: Values) => Promise<unknown>; onClose: () => void; extra?: ReactNode
}) {
  const [v, setV] = useState<Values>(() => Object.fromEntries(fields.map((f) => [f.name, show(f, initial[f.name])])))
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  const formId = useId()
  const visible = fields.filter((f) => !f.show || f.show(v))

  async function submitForm(e: FormEvent) {
    e.preventDefault()
    const out: Values = {}
    const bad: Record<string, string> = {}
    for (const f of visible) {
      const raw = v[f.name]
      if (f.type === 'money' || f.type === 'number') {
        const s = String(raw ?? '').trim()
        const n = s === '' ? null : f.type === 'money' ? parseMoney(s) : parseNumber(s)
        if (s !== '' && n === null) bad[f.name] = 'Digite só números, como 45,90.'
        else if (n !== null && f.type === 'number' && f.integer && !Number.isInteger(n)) bad[f.name] = 'Use um número inteiro.'
        else if (n !== null && f.type === 'number' && f.min !== undefined && n < f.min) bad[f.name] = `O mínimo é ${f.min}.`
        else if (n !== null && f.type === 'number' && f.max !== undefined && n > f.max) bad[f.name] = `O máximo é ${f.max}.`
        else if (n !== null && f.type === 'money' && n < 0) bad[f.name] = 'Use um valor positivo.'
        else if (f.required && (n === null || (f.type === 'money' && n === 0))) bad[f.name] = `Informe ${f.label.toLowerCase()}.`
        out[f.name] = n
      } else {
        const x = typeof raw === 'string' ? raw.trim() : raw
        if (f.required && (x === '' || x === null || x === undefined)) bad[f.name] = `Informe ${f.label.toLowerCase()}.`
        out[f.name] = x === '' ? null : x
      }
    }
    setErrors(bad)
    const first = Object.keys(bad)[0]
    if (first) return document.getElementById(`${formId}-${first}`)?.focus()
    setBusy(true)
    const ok = await onSubmit(out)
    setBusy(false)
    if (ok !== undefined) onClose()
  }

  return (
    <Sheet title={title} onClose={onClose}>
      <form onSubmit={submitForm} noValidate className="grid grid-cols-2 gap-x-3 gap-y-4">
        {visible.map((f) => {
          const id = `${formId}-${f.name}`
          const put = (x: Value) => { setV((p) => ({ ...p, [f.name]: x })); if (errors[f.name]) setErrors(({ [f.name]: _gone, ...rest }) => rest) }
          const describe = errors[f.name] || f.hint ? `${id}-d` : undefined
          return (
            <div key={f.name} className={f.half ? 'col-span-1' : 'col-span-2'}>
              {f.type !== 'toggle' && <label htmlFor={id} className="mb-1 block text-sm font-semibold">{f.label}{!f.required && f.type !== 'choice' && f.type !== 'weekdays' && <span className="font-normal text-soft"> (opcional)</span>}</label>}
              <Control f={f} id={id} value={v[f.name]} put={put} describe={describe} invalid={!!errors[f.name]} />
              {describe && <p id={describe} className={cx('mt-1 text-sm', errors[f.name] ? 'text-warn' : 'text-soft')}>{errors[f.name] ?? f.hint}</p>}
            </div>
          )
        })}
        {extra && <div className="col-span-2">{extra}</div>}
        <div className="col-span-2 mt-1 flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button type="submit" disabled={busy}>{submit}</Button>
        </div>
      </form>
    </Sheet>
  )
}

function Control({ f, id, value, put, describe, invalid }: { f: FieldSpec; id: string; value: Value; put: (v: Value) => void; describe?: string; invalid: boolean }) {
  const common = { id, 'aria-describedby': describe, 'aria-invalid': invalid || undefined }
  const cls = cx(inputClass, invalid && 'border-warn')
  switch (f.type) {
    case 'textarea':
      return <textarea {...common} rows={3} placeholder={f.placeholder} value={value as string} onChange={(e) => put(e.target.value)} className={cx(cls, 'py-2')} />
    case 'money':
      return <Affix before="R$"><input {...common} inputMode="decimal" autoComplete="off" placeholder="0,00" value={value as string} onChange={(e) => put(e.target.value)} className={cx(cls, 'nums pl-10')} /></Affix>
    case 'number':
      return <Affix after={f.suffix}><input {...common} inputMode={f.integer ? 'numeric' : 'decimal'} autoComplete="off" value={value as string} onChange={(e) => put(e.target.value)} className={cx(cls, 'nums', f.suffix && 'pr-12')} /></Affix>
    case 'select':
      return (
        <select {...common} value={value as string} onChange={(e) => put(e.target.value)} className={cls}>
          {(f.empty !== undefined || !f.required) && <option value="">{f.empty ?? 'Nenhum'}</option>}
          {f.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      )
    case 'choice':
      return (
        <div role="radiogroup" id={id} tabIndex={-1} aria-label={f.label} className="flex flex-wrap gap-1.5">
          {f.options.map((o) => (
            <button key={o.value} type="button" role="radio" aria-checked={value === o.value} onClick={() => put(o.value)} className={cx('min-h-10 rounded-lg border px-3', value === o.value ? 'border-ink bg-ink font-semibold text-ground' : 'border-line hover:bg-sunken')}>{o.label}</button>
          ))}
        </div>
      )
    case 'weekdays': {
      const days = value as number[]
      return (
        <div role="group" id={id} tabIndex={-1} aria-label={f.label} className="grid grid-cols-7 gap-1.5">
          {[1, 2, 3, 4, 5, 6, 0].map((d) => (
            <button key={d} type="button" aria-label={WEEKDAYS[d]} aria-pressed={days.includes(d)} onClick={() => put(days.includes(d) ? days.filter((x) => x !== d) : [...days, d].sort())} className={cx('min-h-10 rounded-lg border text-sm', days.includes(d) ? 'border-ink bg-ink font-semibold text-ground' : 'border-line text-soft hover:bg-sunken')}>{WEEKDAYS_SHORT[d]}</button>
          ))}
        </div>
      )
    }
    case 'toggle':
      return <label className="flex min-h-11 items-center gap-3"><input {...common} type="checkbox" checked={!!value} onChange={(e) => put(e.target.checked)} className="size-5 accent-(--ink)" /><span className="font-semibold">{f.label}</span></label>
    case 'image':
      return <ImageField id={id} value={value as string} put={put} />
    default: {
      const list = f.suggestions?.length ? `${id}-l` : undefined
      return (
        <>
          <input {...common} type={f.type} list={list} placeholder={f.placeholder} autoComplete="off" value={value as string} onChange={(e) => put(e.target.value)} className={cls} />
          {list && <datalist id={list}>{f.suggestions!.map((s) => <option key={s} value={s} />)}</datalist>}
        </>
      )
    }
  }
}

function Affix({ before, after, children }: { before?: string; after?: string; children: ReactNode }) {
  return (
    <div className="relative">
      {before && <span aria-hidden className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-soft">{before}</span>}
      {children}
      {after && <span aria-hidden className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-soft">{after}</span>}
    </div>
  )
}

/** Fotos de celular têm vários MB; reduz antes de guardar. */
async function shrink(file: File): Promise<Blob> {
  const img = await createImageBitmap(file)
  const k = Math.min(1, 1600 / Math.max(img.width, img.height))
  const c = document.createElement('canvas')
  c.width = Math.round(img.width * k)
  c.height = Math.round(img.height * k)
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
  return new Promise((ok, fail) => c.toBlob((b) => (b ? ok(b) : fail(new Error())), 'image/webp', 0.85))
}

function ImageField({ id, value, put }: { id: string; value: string; put: (v: string | null) => void }) {
  const [busy, setBusy] = useState(false)
  async function pick(file?: File) {
    if (!file) return
    setBusy(true)
    try { put((await request<{ url: string }>('POST', 'upload', await shrink(file))).url) }
    catch { toast('Não consegui ler essa imagem. Use JPG, PNG ou WebP.', 'error') }
    setBusy(false)
  }
  return (
    <div className="flex items-center gap-3">
      {value && <img src={value} alt="" className="h-20 w-20 rounded-lg object-cover" />}
      <label className="relative inline-flex min-h-11 items-center gap-2 rounded-lg border border-line px-4 font-semibold focus-within:outline-2 hover:bg-sunken">
        <ImagePlus size={18} aria-hidden />{busy ? 'Enviando…' : value ? 'Trocar imagem' : 'Escolher imagem'}
        <input id={id} type="file" accept="image/*" disabled={busy} onChange={(e) => void pick(e.target.files?.[0])} className="absolute inset-0 cursor-pointer opacity-0" />
      </label>
      {value && <Button variant="ghost" onClick={() => put(null)}><X size={16} />Remover</Button>}
    </div>
  )
}
