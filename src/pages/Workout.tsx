import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Check, Minus, Plus, X } from 'lucide-react'
import { adviseLoad, exerciseHistory, repRange } from '../../shared/body.ts'
import { formatShort, todayISO } from '../../shared/dates.ts'
import { num, parseNumber, plural } from '../../shared/numbers.ts'
import { op, useData } from '../store.ts'
import { phone } from '../phone.ts'
import { inputClass } from '../form.tsx'
import { areaStyle, Button, cx, Empty, IconButton, Meter } from '../ui.tsx'

interface SetDraft { load: string; reps: string; done: boolean }
interface Live { started: number; restUntil: number | null; restTotal: number; sets: Record<string, SetDraft[]>; notes: string }

const key = (id: string) => `treino-${id}`
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
const show = (n: number) => String(n).replace('.', ',')

export default function Workout() {
  const { id = '' } = useParams()
  const data = useData()
  const go = useNavigate()
  const plan = data.workout_plans.find((p) => p.id === id)
  const exercises = useMemo(() => data.plan_exercises.filter((e) => e.plan_id === id).sort((a, b) => a.position - b.position || a.created_at.localeCompare(b.created_at)), [data.plan_exercises, id])
  const past = useMemo(() => new Map(exercises.map((e) => [e.id, exerciseHistory(e.name, data.workout_sessions, data.workout_sets)])), [exercises, data.workout_sessions, data.workout_sets])

  // O treino em andamento sobrevive a fechar a aba ou recarregar.
  const [live, setLive] = useState<Live>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(key(id)) ?? 'null') as Live | null
      if (saved && Date.now() - saved.started < 6 * 3600_000) return saved
    } catch { /* rascunho ilegível: começa de novo */ }
    return { started: Date.now(), restUntil: null, restTotal: 0, notes: '', sets: {} }
  })
  const [now, setNow] = useState(Date.now())
  const [busy, setBusy] = useState(false)
  const finished = useRef(false)
  useEffect(() => { if (!finished.current) localStorage.setItem(key(id), JSON.stringify(live)) }, [id, live])
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 500); return () => clearInterval(t) }, [])

  // Com a tela apagada, quem avisa o fim do descanso é o Android.
  useEffect(() => { phone?.rest(live.restUntil) }, [live.restUntil])
  useEffect(() => () => phone?.rest(null), [])

  const rest = live.restUntil ? Math.max(0, (live.restUntil - now) / 1000) : 0
  useEffect(() => {
    if (!live.restUntil || now < live.restUntil) return
    setLive((l) => ({ ...l, restUntil: null }))
    if (now - live.restUntil < 3000) { beep(); navigator.vibrate?.([120, 60, 120]) }
  }, [now, live.restUntil])

  if (!plan || !exercises.length) return <Empty title="Esta ficha não tem exercícios" action={<Button variant="line" onClick={() => go('/corpo/treino')}>Voltar para as fichas</Button>} />

  const setsOf = (eid: string, from: Live = live): SetDraft[] => {
    if (from.sets[eid]) return from.sets[eid]
    const e = exercises.find((x) => x.id === eid)!
    const tip = adviseLoad(e, past.get(eid)!)
    const goal = tip.kind === 'up' ? repRange(e.reps)[0] : repRange(e.reps)[1]
    return Array.from({ length: e.sets }, () => ({ load: show(tip.load), reps: String(goal), done: false }))
  }
  const change = (eid: string, fn: (s: SetDraft[]) => SetDraft[]) => setLive((l) => ({ ...l, sets: { ...l.sets, [eid]: fn(setsOf(eid, l)) } }))
  const patch = (eid: string, i: number, p: Partial<SetDraft>) => change(eid, (s) => s.map((x, k) => (k === i ? { ...x, ...p } : x)))
  const toggle = (eid: string, i: number, restSeconds: number) => {
    const doing = !setsOf(eid)[i].done
    patch(eid, i, { done: doing })
    if (doing) setLive((l) => ({ ...l, restUntil: Date.now() + restSeconds * 1000, restTotal: restSeconds }))
  }
  // Mudar a carga de uma série vale para as seguintes que ainda não foram feitas.
  const setLoad = (eid: string, i: number, load: string) => change(eid, (s) => s.map((x, k) => (k === i || (k > i && !x.done && x.load === s[i].load) ? { ...x, load } : x)))

  const all = exercises.flatMap((e) => setsOf(e.id))
  const done = all.filter((s) => s.done).length

  async function finish() {
    const sets = exercises.flatMap((e) => setsOf(e.id).filter((s) => s.done).map((s, i) => ({ exercise_id: e.id, exercise_name: e.name, muscle: e.muscle, set_no: i + 1, reps: Math.round(parseNumber(s.reps) ?? 0), load_kg: Math.max(0, parseNumber(s.load) ?? 0) })))
    setBusy(true)
    const ok = await op('finishWorkout', { session: { plan_id: plan!.id, name: plan!.name, date: todayISO(), minutes: Math.max(1, Math.round((Date.now() - live.started) / 60000)), notes: live.notes.trim() || null }, sets }, 'Treino salvo')
    setBusy(false)
    if (ok === undefined) return
    finished.current = true
    localStorage.removeItem(key(id))
    go('/corpo/treino')
  }

  return (
    <div style={areaStyle('body')} className="mx-auto max-w-2xl">
      <header className="sticky top-0 z-10 -mx-4 mb-5 bg-ground px-4 pt-2 pb-3 sm:mx-0 sm:px-0">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0"><h1 className="truncate text-2xl font-bold">{plan.name}</h1><p className="nums text-soft">{clock((now - live.started) / 1000)} · {done} de {plural(all.length, 'série', 'séries')}</p></div>
          <IconButton label="Sair do treino" onClick={() => { if (!done || confirm('Sair e descartar as séries marcadas?')) { finished.current = true; localStorage.removeItem(key(id)); go(-1) } }}><X size={22} /></IconButton>
        </div>
        <div className="mt-2"><Meter ratio={done / all.length} label="Progresso do treino" /></div>
      </header>

      <ol className="flex flex-col gap-5 pb-24">
        {exercises.map((e) => {
          const sets = setsOf(e.id)
          const last = past.get(e.id)!.at(-1)
          const tip = adviseLoad(e, past.get(e.id)!)
          return (
            <li key={e.id} className="rounded-2xl border border-line bg-surface p-4 sm:p-5">
              <h2 className="text-lg leading-tight font-semibold">{e.name}</h2>
              <p className="mt-0.5 text-sm text-soft">Meta {e.sets} × {e.reps}{last ? ` · última vez ${last.sets.map((s) => `${s.reps}×${num(s.load_kg)}`).join(', ')} (${formatShort(last.date)})` : ''}</p>
              <p className={cx('mt-1 text-sm', tip.kind === 'up' ? 'text-good' : 'text-soft')}>{tip.reason}{tip.kind === 'up' && ` Hoje tente ${num(tip.load)} kg.`}</p>
              <div className="mt-3 grid grid-cols-[1.5rem_1fr_1fr_3rem] items-center gap-2 text-sm text-soft"><span /><span className="text-center">Carga (kg)</span><span className="text-center">Repetições</span><span /></div>
              <ul className="mt-1 flex flex-col gap-2">
                {sets.map((s, i) => (
                  <li key={i} className={cx('grid grid-cols-[1.5rem_1fr_1fr_3rem] items-center gap-2 rounded-lg', s.done && 'opacity-70')}>
                    <span className="nums text-center text-soft">{i + 1}</span>
                    <input aria-label={`Carga da série ${i + 1} de ${e.name}`} inputMode="decimal" value={s.load} onFocus={(x) => x.target.select()} onChange={(x) => setLoad(e.id, i, x.target.value)} className={cx(inputClass, 'nums !min-h-12 text-center text-lg font-semibold')} />
                    <input aria-label={`Repetições da série ${i + 1} de ${e.name}`} inputMode="numeric" value={s.reps} onFocus={(x) => x.target.select()} onChange={(x) => patch(e.id, i, { reps: x.target.value })} className={cx(inputClass, 'nums !min-h-12 text-center text-lg font-semibold')} />
                    <button type="button" aria-pressed={s.done} aria-label={`Série ${i + 1} feita`} onClick={() => toggle(e.id, i, e.rest_seconds)} className={cx('grid size-12 place-items-center rounded-lg border-2', s.done ? 'border-area bg-area text-ground' : 'border-line hover:border-ink')}><Check size={22} strokeWidth={3} /></button>
                  </li>
                ))}
              </ul>
              <div className="mt-2 flex gap-1"><Button small variant="ghost" onClick={() => change(e.id, (x) => [...x, { ...(x.at(-1) ?? { load: '0', reps: '10' }), done: false }])}><Plus size={15} aria-hidden />Série</Button>{sets.length > 1 && !sets.at(-1)!.done && <Button small variant="ghost" onClick={() => change(e.id, (x) => x.slice(0, -1))}><Minus size={15} aria-hidden />Série</Button>}</div>
            </li>
          )
        })}
        <li><label htmlFor="obs-treino" className="mb-1 block font-semibold">Como foi?</label><textarea id="obs-treino" rows={2} value={live.notes} onChange={(e) => setLive((l) => ({ ...l, notes: e.target.value }))} className={cx(inputClass, '!bg-surface py-2')} /></li>
      </ol>

      <div className="fixed inset-x-0 bottom-[calc(3.8rem+env(safe-area-inset-bottom))] z-10 border-t border-line bg-surface p-3 md:bottom-0 md:left-auto md:w-[calc(100%-13rem)]">
        <div className="mx-auto flex max-w-2xl items-center gap-3">
          {live.restUntil ? (
            <>
              <div className="flex-1" role="timer" aria-label="Descanso"><p className="nums mb-1 flex justify-between"><span className="text-soft">Descanso</span><b className="text-lg leading-none font-semibold">{clock(rest)}</b></p><Meter ratio={rest / (live.restTotal || 1)} label="Descanso restante" /></div>
              <Button variant="line" onClick={() => setLive((l) => ({ ...l, restUntil: (l.restUntil ?? Date.now()) + 15000, restTotal: l.restTotal + 15 }))}>+15 s</Button>
              <Button variant="line" onClick={() => setLive((l) => ({ ...l, restUntil: null }))}>Pular</Button>
            </>
          ) : <Button className="flex-1" disabled={!done || busy} onClick={() => void finish()}>{done ? 'Concluir treino' : 'Marque as séries feitas'}</Button>}
        </div>
      </div>
    </div>
  )
}

function beep() {
  try {
    const ctx = new AudioContext()
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.connect(g).connect(ctx.destination)
    o.frequency.value = 880
    g.gain.setValueAtTime(0.2, ctx.currentTime)
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5)
    o.start()
    o.stop(ctx.currentTime + 0.5)
    o.onended = () => void ctx.close()
  } catch { /* sem áudio, a vibração e o cronômetro bastam */ }
}
