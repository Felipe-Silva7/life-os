import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { addDays, formatDay, formatShort, startOfWeek } from '../../shared/dates.ts'
import { insights, links, weekFacts } from '../../shared/insights.ts'
import { op, useLife, useToday } from '../store.ts'
import { inputClass } from '../form.tsx'
import { Button, cx, IconButton, Mark, PageHead, Panel } from '../ui.tsx'

const QUESTIONS = [['wins', 'O que deu certo?'], ['lessons', 'O que atrapalhou ou ensinou algo?'], ['focus', 'Qual é o foco da próxima semana?']] as const

export default function Review() {
  const { data, settings } = useLife()
  const today = useToday()
  const [week, setWeek] = useState(startOfWeek(today))
  const facts = useMemo(() => weekFacts(data, week, today), [data, week, today])
  const patterns = useMemo(() => links(data, today), [data, today])
  const notes = useMemo(() => insights(data, settings, today).filter((i) => !i.id.startsWith('link-')), [data, settings, today])
  const current = week === startOfWeek(today)
  const past = data.reviews.find((r) => r.week === addDays(week, -7))
  return (
    <>
      <PageHead title="Revisão da semana" sub={`${formatDay(week)} a ${formatDay(addDays(week, 6))}`}>
        <div className="flex items-center rounded-lg border border-line bg-surface"><IconButton label="Semana anterior" onClick={() => setWeek(addDays(week, -7))}><ChevronLeft size={18} /></IconButton><button type="button" onClick={() => setWeek(startOfWeek(today))} className="min-h-10 px-2 font-semibold">{current ? 'Esta semana' : formatShort(week)}</button><IconButton label="Próxima semana" disabled={current} onClick={() => setWeek(addDays(week, 7))}><ChevronRight size={18} /></IconButton></div>
      </PageHead>
      {past?.focus && <p className="mb-5 max-w-prose text-lg">O foco que você escolheu para esta semana: <b className="font-semibold">{past.focus}</b></p>}
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <Panel title="Em números">
          {facts.length ? (
            <table className="w-full"><caption className="sr-only">Resumo comparado com a semana anterior</caption>
              <thead className="text-left text-sm text-soft"><tr><th className="pb-1 font-normal">Área</th><th className="pb-1 text-right font-normal">Semana</th><th className="pb-1 pl-3 text-right font-normal">Diferença</th></tr></thead>
              <tbody className="divide-y divide-line">{facts.map((f) => <tr key={f.label}><th scope="row" className="py-2.5 text-left font-normal"><span className="flex items-center gap-2.5"><Mark area={f.area} />{f.label}</span></th><td className="nums py-2.5 text-right font-semibold">{f.value}</td><td className={cx('nums py-2.5 pl-3 text-right whitespace-nowrap', f.good === null ? 'text-soft' : f.good ? 'text-good' : 'text-warn')}>{f.change ?? 'sem base'}</td></tr>)}</tbody>
            </table>
          ) : <p className="text-soft">Nada registrado nesta semana.</p>}
          {current && facts.length > 0 && <p className="mt-3 text-sm text-soft">A diferença compara com os mesmos dias da semana anterior.</p>}
        </Panel>
        <Reflection key={week} week={week} />
        {current && notes.length > 0 && <Panel title="Pontos de atenção"><ul className="flex flex-col gap-4">{notes.map((i) => <li key={i.id} className="flex gap-3"><Mark area={i.area} className="mt-1" /><div><p className="font-semibold">{i.title}</p><p className="text-soft">{i.detail}</p></div></li>)}</ul></Panel>}
        <Panel title="O que anda junto na sua vida">
          {patterns.length ? <ul className="flex flex-col gap-4">{patterns.map((i) => <li key={i.id} className="flex gap-3"><Mark area={i.area} className="mt-1" /><div><p className="font-semibold">{i.title}</p><p className="text-soft">{i.detail}</p></div></li>)}</ul>
            : <p className="text-soft">Ainda não há diferença clara nos seus dados. Marque sono, humor e energia por algumas semanas para o app comparar com treino, leitura e gastos.</p>}
        </Panel>
      </div>
    </>
  )
}

function Reflection({ week }: { week: string }) {
  const { data } = useLife()
  const row = data.reviews.find((r) => r.week === week)
  const [v, setV] = useState({ wins: row?.wins ?? '', lessons: row?.lessons ?? '', focus: row?.focus ?? '' })
  const dirty = QUESTIONS.some(([k]) => v[k].trim() !== (row?.[k] ?? ''))
  return (
    <Panel title="Sua leitura da semana">
      <form onSubmit={(e) => { e.preventDefault(); void op('saveReview', { week, ...v }, 'Revisão salva') }} className="flex flex-col gap-4">
        {QUESTIONS.map(([k, label]) => <div key={k}><label htmlFor={`rev-${k}`} className="mb-1 block font-semibold">{label}</label><textarea id={`rev-${k}`} rows={2} value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })} className={cx(inputClass, 'py-2')} /></div>)}
        <Button type="submit" disabled={!dirty} className="self-end">Salvar revisão</Button>
      </form>
    </Panel>
  )
}
