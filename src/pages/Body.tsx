import { useMemo, useState } from 'react'
import { Link, Route, Routes, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Play, Plus, Printer } from 'lucide-react'
import { addDays, diffDays, formatDay, formatFull, formatShort, startOfWeek, WEEKDAYS_SHORT, weekday, type ISODate } from '../../shared/dates.ts'
import type { Row } from '../../shared/entities.ts'
import { adviseLoad, exerciseHistory, habitStats, habitValues, isDone, isScheduled, nextPlan, weeklyMuscleSets, weightTrend } from '../../shared/body.ts'
import { num, percent, plural, sum } from '../../shared/numbers.ts'
import { add, drop, edit, op, useData, useToday } from '../store.ts'
import { openActivity, openExercise, openHabit, openMeasurement, openPlan } from '../forms.tsx'
import { openSheet } from '../sheets.tsx'
import { CATALOG, MEDIA, type CatalogExercise } from '../catalog.ts'
import { Columns, Heatmap, LineChart } from '../charts.tsx'
import { areaStyle, Button, cx, Empty, Icon, Menu, Meter, PageHead, Panel, Segmented, Sheet, Stat, Tabs } from '../ui.tsx'
import { inputClass } from '../form.tsx'

const TABS = [{ to: '/corpo', label: 'Hábitos' }, { to: '/corpo/treino', label: 'Treino', end: false }, { to: '/corpo/medidas', label: 'Medidas' }, { to: '/corpo/atividades', label: 'Pedal e corrida' }]

export default function Body() {
  return (
    <div style={areaStyle('body')}>
      <Routes>
        <Route path="treino/:id" element={<PlanPage />} />
        <Route path="*" element={
          <>
            <PageHead title="Corpo" />
            <Tabs items={TABS} area="body" />
            <Routes>
              <Route index element={<HabitsPage />} />
              <Route path="treino" element={<Training />} />
              <Route path="medidas" element={<Measures />} />
              <Route path="atividades" element={<Activities />} />
            </Routes>
          </>
        } />
      </Routes>
    </div>
  )
}

function HabitsPage() {
  const data = useData()
  const today = useToday()
  const active = data.habits.filter((h) => !h.archived).sort((a, b) => a.position - b.position)
  const archived = data.habits.filter((h) => h.archived)
  const move = (i: number, by: number) => {
    const a = active[i]
    const b = active[i + by]
    if (a && b) void Promise.all([edit('habits', a.id, { position: i + by }), edit('habits', b.id, { position: i })])
  }
  return (
    <>
      <div className="mb-4 flex justify-end"><Button variant="line" onClick={() => openHabit()}><Plus size={18} aria-hidden />Hábito</Button></div>
      <div className="grid items-start gap-5 xl:grid-cols-2">
        {active.map((h, i) => {
          const values = habitValues(h, data)
          const s = habitStats(h, values, today)
          const mark = (d: ISODate) => (h.kind === 'check' ? void op('setHabit', { habit_id: h.id, date: d, value: values.get(d) ? 0 : 1 }, `${h.name} em ${formatDay(d)} atualizado`) : undefined)
          return (
            <Panel key={h.id} title={<span className="flex items-center gap-2.5"><Icon name={h.icon} />{h.name}</span>} action={<Menu items={[{ label: 'Editar', onClick: () => openHabit(h) }, ...(i ? [{ label: 'Mover para cima', onClick: () => move(i, -1) }] : []), ...(i < active.length - 1 ? [{ label: 'Mover para baixo', onClick: () => move(i, 1) }] : []), { label: 'Arquivar', onClick: () => void edit('habits', h.id, { archived: true }, `${h.name} arquivado`) }, { label: 'Excluir', danger: true, onClick: () => void drop('habits', h.id, `${h.name} excluído`) }]} />}>
              <dl className="mb-4 grid grid-cols-3 gap-4"><Stat label="Seguidos" value={plural(s.streak, 'dia', 'dias')} /><Stat label="Recorde" value={plural(s.best, 'dia', 'dias')} /><Stat label="Em 30 dias" value={s.rate30 === null ? 'Sem dados' : percent(s.rate30)} /></dl>
              <Heatmap from={addDays(today, -26 * 7)} today={today} onPick={h.kind === 'check' && h.source === 'manual' ? mark : undefined}
                value={(d) => { const v = values.get(d) ?? 0; return v > 0 ? v / (h.target || 1) : isScheduled(h, d) ? 0 : null }}
                describe={(d) => { const v = values.get(d) ?? 0; return h.kind === 'amount' ? `${num(v, 2)} de ${num(h.target, 2)} ${h.unit ?? ''}` : isDone(h, v) ? 'feito' : isScheduled(h, d) ? 'não feito' : 'folga' }} />
              {h.kind === 'check' && h.source === 'manual' && <p className="mt-2 text-sm text-soft">Toque num dia para corrigir.</p>}
            </Panel>
          )
        })}
      </div>
      {archived.length > 0 && <p className="mt-6 text-soft">Arquivados: {archived.map((h, i) => <span key={h.id}>{i > 0 && ', '}<button type="button" onClick={() => openHabit(h)} className="underline underline-offset-4 hover:text-ink">{h.name}</button></span>)}</p>}
    </>
  )
}

function Training() {
  const data = useData()
  const today = useToday()
  const go = useNavigate()
  const plans = [...data.workout_plans].sort((a, b) => Number(b.active) - Number(a.active) || a.position - b.position)
  const next = nextPlan(data.workout_plans, data.workout_sessions, today)
  const sessions = [...data.workout_sessions].sort((a, b) => b.date.localeCompare(a.date) || b.created_at.localeCompare(a.created_at))
  const muscles = weeklyMuscleSets(data.workout_sessions, data.workout_sets, today)
  const [more, setMore] = useState(10)
  const setsOf = useMemo(() => Map.groupBy(data.workout_sets, (s) => s.session_id), [data.workout_sets])
  const names = useMemo(() => [...new Map(data.workout_sets.map((s) => [s.exercise_name.trim().toLowerCase(), s.exercise_name])).values()].sort(), [data.workout_sets])
  const weeks = Array.from({ length: 8 }, (_, i) => addDays(startOfWeek(today), (i - 7) * 7))
  return (
    <div className="grid items-start gap-5 lg:grid-cols-2">
      <Panel title="Fichas" className="lg:col-span-2" action={<div className="flex gap-1"><Button small variant="ghost" onClick={() => openCatalog()}>Exercícios</Button><Button small variant="line" onClick={() => openPlan(undefined, plans.length)}><Plus size={16} aria-hidden />Ficha</Button></div>}>
        {plans.length === 0 ? <Empty title="Monte sua primeira ficha">Crie uma divisão, como “Treino A: peito e tríceps”, e adicione os exercícios. No treino, o app sugere a carga de cada um.</Empty> : (
          <ul className="grid gap-3 md:grid-cols-2">
            {plans.map((p) => {
              const ex = data.plan_exercises.filter((e) => e.plan_id === p.id)
              return (
                <li key={p.id} className={cx('flex items-center gap-3 rounded-xl bg-sunken p-3 pl-4', !p.active && 'opacity-60')}>
                  <Link to={`/corpo/treino/${p.id}`} className="min-w-0 flex-1"><b className="block font-semibold">{p.name}</b><span className="text-sm text-soft">{[p.id === next?.id && 'próximo', p.weekdays.length && p.weekdays.map((d) => WEEKDAYS_SHORT[d]).join(', '), plural(ex.length, 'exercício', 'exercícios')].filter(Boolean).join(' · ')}</span></Link>
                  <Button small variant={p.id === next?.id ? 'solid' : 'line'} disabled={!ex.length} onClick={() => go(`/treinar/${p.id}`)}><Play size={15} aria-hidden />Treinar</Button>
                </li>
              )
            })}
          </ul>
        )}
      </Panel>
      {sessions.length > 0 && (
        <>
          <Panel title="Treinos por semana"><Columns format={(v) => (v ? String(v) : '')} items={weeks.map((w, i) => ({ label: formatShort(w), value: sessions.filter((s) => s.date >= w && s.date < addDays(w, 7)).length, current: i === 7 }))} /></Panel>
          <Panel title="Séries por músculo nesta semana">
            {muscles.length ? <ul className="flex flex-col gap-3">{muscles.map((m) => <li key={m.muscle}><span className="mb-1 flex justify-between"><span>{m.muscle}</span><span className="nums text-soft">{m.sets} de 10</span></span><Meter label={`${m.muscle}: ${m.sets} séries`} ratio={m.sets / 10} /></li>)}</ul> : <p className="text-soft">Nenhum treino nesta semana ainda.</p>}
            <p className="mt-3 text-sm text-soft">10 séries semanais por músculo é uma referência comum para ganho de massa.</p>
          </Panel>
          <Progress names={names} />
          <Panel title="Histórico" flush className="lg:col-span-2">
            <ul className="mt-1 divide-y divide-line">
              {sessions.slice(0, more).map((s) => {
                const sets = setsOf.get(s.id) ?? []
                return (
                  <li key={s.id} className="flex items-start gap-3 py-2 pr-2 pl-4 sm:pl-5">
                    <details className="min-w-0 flex-1"><summary className="min-h-11"><b className="font-semibold">{s.name}</b><span className="block text-sm text-soft">{formatFull(s.date)} · {s.minutes} min · {plural(sets.length, 'série', 'séries')} · {num(sum(sets.map((x) => x.load_kg * x.reps)), 0)} kg movidos</span></summary>
                      <ul className="mt-1 mb-2 grid gap-x-6 text-soft sm:grid-cols-2">{[...Map.groupBy(sets, (x) => x.exercise_name)].map(([n, list]) => <li key={n}><span className="text-ink">{n}</span> <span className="nums">{list.sort((a, b) => a.set_no - b.set_no).map((x) => `${x.reps}×${num(x.load_kg)}`).join(', ')}</span></li>)}</ul>
                      {s.notes && <p className="mb-2">{s.notes}</p>}
                    </details>
                    <Menu items={[{ label: 'Excluir', danger: true, onClick: () => void drop('workout_sessions', s.id, 'Treino excluído') }]} />
                  </li>
                )
              })}
            </ul>
            {sessions.length > more && <div className="border-t border-line p-2"><Button small variant="ghost" className="w-full" onClick={() => setMore(more + 20)}>Mostrar mais</Button></div>}
          </Panel>
        </>
      )}
    </div>
  )
}

function Progress({ names }: { names: string[] }) {
  const data = useData()
  const [picked, setPicked] = useState('')
  const name = names.includes(picked) ? picked : names[0]
  if (!name) return null
  const h = exerciseHistory(name, data.workout_sessions, data.workout_sets)
  const last = h.at(-1)!
  const best = h.reduce((a, b) => (b.e1rm > a.e1rm ? b : a))
  return (
    <Panel title="Evolução de carga" className="lg:col-span-2" action={<select aria-label="Exercício" value={name} onChange={(e) => setPicked(e.target.value)} className={cx(inputClass, '!w-auto max-w-56')}>{names.map((n) => <option key={n}>{n}</option>)}</select>}>
      <dl className="mb-4 grid grid-cols-3 gap-4"><Stat label="Última carga" value={`${num(last.top)} kg`} /><Stat label="Força estimada" value={`${num(last.e1rm, 0)} kg`} note="1 repetição máxima" /><Stat label="Melhor marca" value={`${num(best.e1rm, 0)} kg`} note={formatFull(best.date)} /></dl>
      {h.length > 1 ? <LineChart title={`Força estimada em ${name}`} labels={h.map((p) => formatShort(p.date))} zero={false} format={(n) => `${num(n, 1)} kg`} axis={(n) => num(n, 0)} series={[{ name: 'Força estimada', color: 'var(--area)', values: h.map((p) => p.e1rm) }]} /> : <p className="text-soft">O gráfico aparece a partir do segundo treino com este exercício.</p>}
    </Panel>
  )
}

function PlanPage() {
  const { id } = useParams()
  const data = useData()
  const go = useNavigate()
  const plan = data.workout_plans.find((p) => p.id === id)
  if (!plan) return <Empty title="Ficha não encontrada" action={<Button variant="line" onClick={() => go('/corpo/treino')}>Voltar para as fichas</Button>} />
  const list = data.plan_exercises.filter((e) => e.plan_id === plan.id).sort((a, b) => a.position - b.position || a.created_at.localeCompare(b.created_at))
  const move = (i: number, by: number) => { const next = [...list]; const [x] = next.splice(i, 1); next.splice(i + by, 0, x); void Promise.all(next.flatMap((e, k) => (e.position === k ? [] : [edit('plan_exercises', e.id, { position: k })]))) }
  const minutes = Math.round(sum(list.map((e) => e.sets * (40 + e.rest_seconds))) / 60)
  return (
    <>
      <Link to="/corpo/treino" className="no-print mb-3 inline-flex min-h-9 items-center gap-1.5 text-soft hover:text-ink"><ArrowLeft size={16} aria-hidden />Treino</Link>
      <PageHead title={plan.name} sub={[plan.description, plan.weekdays.length && plan.weekdays.map((d) => WEEKDAYS_SHORT[d]).join(', '), list.length && `cerca de ${minutes} min`].filter(Boolean).join(' · ')}>
        <Menu items={[{ label: 'Editar ficha', onClick: () => openPlan(plan) }, { label: 'Excluir ficha', danger: true, onClick: () => { void drop('workout_plans', plan.id, `${plan.name} excluída`); go('/corpo/treino') } }]} />
        <Button variant="line" disabled={!list.length} onClick={() => window.print()}><Printer size={16} aria-hidden />Imprimir</Button>
        <Button disabled={!list.length} onClick={() => go(`/treinar/${plan.id}`)}><Play size={16} aria-hidden />Treinar</Button>
      </PageHead>
      <Panel flush>
        {list.length === 0 && <div className="p-5"><Empty title="Ficha vazia">Adicione exercícios do catálogo ou escreva os seus.</Empty></div>}
        <ol className="divide-y divide-line">
          {list.map((e, i) => {
            const tip = adviseLoad(e, exerciseHistory(e.name, data.workout_sessions, data.workout_sets))
            const pic = CATALOG.find((c) => c.id === e.catalog_id)
            return (
              <li key={e.id} className="flex items-center gap-3 py-3 pr-2 pl-4 sm:pl-5">
                <span className="nums w-5 text-soft">{i + 1}</span>
                {pic && <button type="button" onClick={() => openExerciseInfo(pic)} aria-label={`Ver execução de ${e.name}`} className="no-print size-14 shrink-0 overflow-hidden rounded-lg bg-white"><img src={MEDIA + pic.image} alt="" loading="lazy" className="size-full object-contain" /></button>}
                <div className="min-w-0 flex-1"><b className="block font-semibold">{e.name}</b><span className="text-sm text-soft">{e.muscle} · {e.sets} × {e.reps} · descanso {e.rest_seconds} s{e.notes ? ` · ${e.notes}` : ''}</span><span className="no-print block text-sm text-soft">{tip.reason}</span></div>
                <span className="nums text-right font-semibold whitespace-nowrap">{num(tip.load)} kg{tip.kind === 'up' && <span className="block text-sm font-normal text-good">subir carga</span>}{tip.kind === 'down' && <span className="block text-sm font-normal text-warn">reduzir</span>}</span>
                <Menu items={[{ label: 'Editar', onClick: () => openExercise(plan.id, e) }, ...(i ? [{ label: 'Mover para cima', onClick: () => move(i, -1) }] : []), ...(i < list.length - 1 ? [{ label: 'Mover para baixo', onClick: () => move(i, 1) }] : []), { label: 'Excluir', danger: true, onClick: () => void drop('plan_exercises', e.id, `${e.name} excluído`) }]} />
              </li>
            )
          })}
        </ol>
        <div className="no-print flex flex-wrap gap-2 border-t border-line p-4 sm:px-5"><Button variant="line" onClick={() => openCatalog(plan.id, list.length)}><Plus size={16} aria-hidden />Do catálogo</Button><Button variant="ghost" onClick={() => openExercise(plan.id, undefined, { position: list.length })}>Escrever exercício</Button></div>
      </Panel>
    </>
  )
}

const openExerciseInfo = (c: CatalogExercise) => openSheet((close) => (
  <Sheet title={c.name} onClose={close}>
    <img src={MEDIA + c.gif} alt={`Demonstração de ${c.name}`} className="mx-auto mb-4 h-60 rounded-xl bg-white object-contain" />
    <p className="mb-3 text-soft">{c.target} · {c.equipment}</p>
    <ol className="flex list-decimal flex-col gap-2 pl-5">{c.steps.map((s) => <li key={s}>{s}</li>)}</ol>
  </Sheet>
))
const openCatalog = (planId?: string, position = 0) => openSheet((close) => <Catalog planId={planId} position={position} close={close} />)
function Catalog({ planId, position, close }: { planId?: string; position: number; close: () => void }) {
  const [muscle, setMuscle] = useState('')
  const [added, setAdded] = useState(0)
  const muscles = [...new Set(CATALOG.map((c) => c.muscle))]
  return (
    <Sheet title="Exercícios" onClose={close} wide>
      <div className="mb-4 flex flex-wrap gap-1.5">{['', ...muscles].map((m) => <button key={m} type="button" aria-pressed={muscle === m} onClick={() => setMuscle(m)} className={cx('min-h-9 rounded-lg border px-3 text-sm', muscle === m ? 'border-ink bg-ink font-semibold text-ground' : 'border-line hover:bg-sunken')}>{m || 'Todos'}</button>)}</div>
      <ul className="grid gap-2 sm:grid-cols-2">
        {CATALOG.filter((c) => !muscle || c.muscle === muscle).map((c) => (
          <li key={c.id} className="flex items-center gap-3 rounded-xl bg-sunken p-2">
            <button type="button" onClick={() => openExerciseInfo(c)} aria-label={`Ver execução de ${c.name}`} className="size-16 shrink-0 overflow-hidden rounded-lg bg-white"><img src={MEDIA + c.image} alt="" loading="lazy" className="size-full object-contain" /></button>
            <span className="min-w-0 flex-1"><b className="block leading-tight font-semibold">{c.name}</b><span className="text-sm text-soft">{c.muscle} · {c.equipment}</span></span>
            {planId && <Button small variant="line" aria-label={`Adicionar ${c.name}`} onClick={() => { void add('plan_exercises', { plan_id: planId, name: c.name, muscle: c.muscle, catalog_id: c.id, position: position + added }, `${c.name} na ficha`); setAdded(added + 1) }}><Plus size={16} /></Button>}
          </li>
        ))}
      </ul>
    </Sheet>
  )
}

const MEASURES = [['weight_kg', 'Peso', 'kg'], ['body_fat', 'Gordura', '%'], ['waist', 'Cintura', 'cm'], ['chest', 'Peitoral', 'cm'], ['arm_right', 'Braço direito', 'cm'], ['arm_left', 'Braço esquerdo', 'cm'], ['thigh_right', 'Coxa direita', 'cm'], ['thigh_left', 'Coxa esquerda', 'cm']] as const

function Measures() {
  const data = useData()
  const today = useToday()
  const [key, setKey] = useState<(typeof MEASURES)[number][0]>('weight_kg')
  const rows = [...data.measurements].sort((a, b) => a.date.localeCompare(b.date))
  const [, label, unit] = MEASURES.find((m) => m[0] === key)!
  const pts = rows.filter((r) => r[key] !== null)
  const trend = weightTrend(rows, today)
  const diff = pts.length > 1 ? pts.at(-1)![key]! - pts[0][key]! : null
  if (!rows.length) return <Panel><Empty title="Nenhuma medida ainda" action={<Button onClick={() => openMeasurement()}><Plus size={18} aria-hidden />Registrar medidas</Button>}>Basta o peso para começar. Você também pode escrever “peso 78,4” na barra da tela Hoje.</Empty></Panel>
  return (
    <div className="grid gap-5">
      <Panel title={label} action={<span className="no-print flex gap-1"><Button small variant="ghost" onClick={() => window.print()}><Printer size={16} aria-hidden />Imprimir</Button><Button small variant="line" onClick={() => openMeasurement()}><Plus size={16} aria-hidden />Medidas</Button></span>}>
        <div className="no-print mb-4 flex flex-wrap gap-1.5">{MEASURES.filter((m) => rows.some((r) => r[m[0]] !== null)).map((m) => <button key={m[0]} type="button" aria-pressed={key === m[0]} onClick={() => setKey(m[0])} className={cx('min-h-9 rounded-lg border px-3 text-sm', key === m[0] ? 'border-ink bg-ink font-semibold text-ground' : 'border-line hover:bg-sunken')}>{m[1]}</button>)}</div>
        {pts.length > 0 && <dl className="mb-4 grid grid-cols-3 gap-4"><Stat label="Agora" value={`${num(pts.at(-1)![key]!)} ${unit}`} note={formatFull(pts.at(-1)!.date)} />{diff !== null && <Stat label="Desde o início" value={`${diff > 0 ? '+' : ''}${num(diff)} ${unit}`} note={`em ${plural(diffDays(pts[0].date, pts.at(-1)!.date), 'dia', 'dias')}`} />}{key === 'weight_kg' && trend?.perWeek != null && <Stat label="Tendência" value={`${trend.perWeek > 0 ? '+' : ''}${num(trend.perWeek, 2)} kg`} note="por semana" />}</dl>}
        {pts.length > 1 && <LineChart title={`${label} ao longo do tempo`} labels={pts.map((p) => formatShort(p.date))} zero={false} format={(n) => `${num(n)} ${unit}`} axis={(n) => num(n)} series={[{ name: label, color: 'var(--area)', values: pts.map((p) => p[key]) }]} />}
      </Panel>
      <Panel title="Registros" flush>
        <ul className="mt-1 divide-y divide-line">{[...rows].reverse().map((r: Row<'measurements'>) => (
          <li key={r.id} className="flex items-center gap-3 py-2 pr-2 pl-4 sm:pl-5">
            {r.photo && <a href={r.photo} target="_blank" rel="noreferrer"><img src={r.photo} alt={`Foto de ${formatFull(r.date)}`} className="size-12 rounded-lg object-cover" /></a>}
            <div className="min-w-0 flex-1"><b className="font-semibold">{formatFull(r.date)}</b><span className="block text-sm text-soft">{MEASURES.filter((m) => r[m[0]] !== null).map((m) => `${m[1]} ${num(r[m[0]]!)} ${m[2]}`).join(' · ')}</span></div>
            <Menu items={[{ label: 'Editar', onClick: () => openMeasurement(r) }, { label: 'Excluir', danger: true, onClick: () => void drop('measurements', r.id, 'Medidas excluídas') }]} />
          </li>
        ))}</ul>
      </Panel>
    </div>
  )
}

function Activities() {
  const data = useData()
  const today = useToday()
  const [span, setSpan] = useState<'30' | '90' | '365'>('30')
  const rows = [...data.activities].sort((a, b) => b.date.localeCompare(a.date) || b.created_at.localeCompare(a.created_at))
  const recent = rows.filter((r) => r.date > addDays(today, -Number(span)))
  const km = sum(recent.map((r) => r.km ?? 0))
  const timed = recent.filter((r) => r.km && r.minutes)
  const speed = timed.length ? sum(timed.map((r) => r.km!)) / (sum(timed.map((r) => r.minutes!)) / 60) : null
  const weeks = Array.from({ length: 8 }, (_, i) => addDays(startOfWeek(today), (i - 7) * 7))
  if (!rows.length) return <Panel><Empty title="Nenhuma atividade ainda" action={<Button onClick={() => openActivity()}><Plus size={18} aria-hidden />Registrar atividade</Button>}>Pedal, corrida, caminhada e natação ficam aqui e marcam o hábito sozinhos.</Empty></Panel>
  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <dl className="flex flex-wrap gap-x-10 gap-y-3"><Stat label="Distância" value={`${num(km)} km`} /><Stat label="Atividades" value={recent.length} /><Stat label="Tempo" value={`${num(sum(recent.map((r) => r.minutes ?? 0)) / 60)} h`} />{speed && <Stat label="Velocidade média" value={`${num(speed)} km/h`} />}</dl>
        <div className="flex gap-2"><Segmented label="Período" value={span} onChange={setSpan} options={[{ value: '30', label: '30 dias' }, { value: '90', label: '90 dias' }, { value: '365', label: '1 ano' }]} /><Button variant="line" onClick={() => openActivity()}><Plus size={18} aria-hidden />Atividade</Button></div>
      </div>
      <Panel title="Quilômetros por semana"><Columns format={(v) => (v ? num(v) : '')} items={weeks.map((w, i) => ({ label: formatShort(w), value: sum(rows.filter((s) => s.date >= w && s.date < addDays(w, 7)).map((s) => s.km ?? 0)), current: i === 7 }))} /></Panel>
      <Panel title="Histórico" flush>
        <ul className="mt-1 divide-y divide-line">{rows.slice(0, 100).map((r) => (
          <li key={r.id} className="flex items-center gap-3 py-1.5 pr-2 pl-4 sm:pl-5"><div className="min-w-0 flex-1"><b className="font-semibold first-letter:uppercase">{r.type.charAt(0).toUpperCase() + r.type.slice(1)}</b><span className="block text-sm text-soft">{WEEKDAYS_SHORT[weekday(r.date)]}, {formatFull(r.date)}{r.notes ? ` · ${r.notes}` : ''}</span></div><span className="nums whitespace-nowrap">{[r.km && `${num(r.km)} km`, r.minutes && `${r.minutes} min`].filter(Boolean).join(' · ')}</span><Menu items={[{ label: 'Editar', onClick: () => openActivity(r) }, { label: 'Excluir', danger: true, onClick: () => void drop('activities', r.id, 'Atividade excluída') }]} /></li>
        ))}</ul>
      </Panel>
    </div>
  )
}
