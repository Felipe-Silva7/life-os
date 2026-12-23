import { Link, Route, Routes, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Car, Fuel, Motorbike, Plus, Wrench } from 'lucide-react'
import { addDays, formatDay, formatFull, formatShort } from '../../shared/dates.ts'
import type { Data, Row } from '../../shared/entities.ts'
import { fuelStats, kmPerDay, serviceStatus, type ServiceStatus } from '../../shared/garage.ts'
import { money, num, sum } from '../../shared/numbers.ts'
import { drop, useData, useToday } from '../store.ts'
import { openServicePlan, openVehicle, openVehicleLog } from '../forms.tsx'
import { LineChart } from '../charts.tsx'
import { areaStyle, Button, cx, Empty, Menu, PageHead, Panel, Stat } from '../ui.tsx'

export default function Garage() {
  return <div style={areaStyle('garage')}><Routes><Route index element={<Fleet />} /><Route path=":id" element={<VehiclePage />} /></Routes></div>
}

const statusText = (s: ServiceStatus) => {
  if (s.state === 'unknown') return 'Registre o último serviço para começar a contar'
  const parts = []
  if (s.kmLeft !== null) parts.push(s.kmLeft <= 0 ? `passou ${num(-s.kmLeft, 0)} km` : `faltam ${num(s.kmLeft, 0)} km`)
  if (s.dueDate) parts.push(s.state === 'late' ? 'fazer agora' : `por volta de ${formatDay(s.dueDate)}`)
  return parts.join(' · ')
}
const services = (v: Row<'vehicles'>, d: Data, today: string) => d.service_plans.filter((p) => p.vehicle_id === v.id).map((p) => serviceStatus(p, v, d.vehicle_logs, today))
  .sort((a, b) => ({ late: 0, soon: 1, unknown: 2, ok: 3 })[a.state] - ({ late: 0, soon: 1, unknown: 2, ok: 3 })[b.state])

function Fleet() {
  const data = useData()
  const today = useToday()
  return (
    <>
      <PageHead title="Garagem">{data.vehicles.length > 0 && <Button onClick={() => openVehicle()}><Plus size={18} aria-hidden />Veículo</Button>}</PageHead>
      {!data.vehicles.length && <Panel><Empty title="Nenhum veículo ainda" action={<Button onClick={() => openVehicle()}><Plus size={18} aria-hidden />Adicionar veículo</Button>}>Com os abastecimentos, o app calcula o consumo em km/L. Com os serviços, prevê a data da próxima manutenção pelo quanto você roda.</Empty></Panel>}
      <ul className="grid gap-5 md:grid-cols-2">
        {data.vehicles.map((v) => {
          const logs = data.vehicle_logs.filter((l) => l.vehicle_id === v.id)
          const f = fuelStats(logs)
          const next = services(v, data, today)[0]
          return (
            <li key={v.id}>
              <Link to={`/garagem/${v.id}`} className="flex h-full gap-4 rounded-2xl border border-line bg-surface p-4 transition-colors hover:border-ink">
                <VehiclePhoto v={v} className="size-28" />
                <div className="min-w-0"><h2 className="text-xl font-semibold">{v.name}</h2><p className="text-soft">{num(v.odometer, 0)} km{f.kmPerLiter ? ` · ${num(f.kmPerLiter)} km/L` : ''}</p>{next && <p className={cx('mt-3', next.state === 'late' ? 'text-warn' : 'text-soft')}><b className="font-semibold">{next.plan.service}</b><br />{statusText(next)}</p>}</div>
              </Link>
            </li>
          )
        })}
      </ul>
    </>
  )
}

function VehiclePhoto({ v, className }: { v: Row<'vehicles'>; className?: string }) {
  const I = v.type === 'moto' ? Motorbike : Car
  return v.photo ? <img src={v.photo} alt="" className={cx('shrink-0 rounded-xl object-cover', className)} /> : <span aria-hidden className={cx('grid shrink-0 place-items-center rounded-xl bg-sunken text-area', className)}><I size={36} /></span>
}

function VehiclePage() {
  const { id } = useParams()
  const data = useData()
  const today = useToday()
  const go = useNavigate()
  const v = data.vehicles.find((x) => x.id === id)
  if (!v) return <Empty title="Veículo não encontrado" action={<Button variant="line" onClick={() => go('/garagem')}>Voltar para a garagem</Button>} />
  const logs = data.vehicle_logs.filter((l) => l.vehicle_id === v.id).sort((a, b) => b.date.localeCompare(a.date) || b.created_at.localeCompare(a.created_at))
  const f = fuelStats(logs)
  const rate = kmPerDay(logs, today)
  const year = sum(logs.filter((l) => l.date > addDays(today, -365)).map((l) => l.cost_cents ?? 0))
  const list = services(v, data, today)
  return (
    <>
      <Link to="/garagem" className="mb-4 inline-flex min-h-9 items-center gap-1.5 text-soft hover:text-ink"><ArrowLeft size={16} aria-hidden />Garagem</Link>
      <header className="mb-6 flex flex-wrap items-center gap-5">
        <VehiclePhoto v={v} className="size-24" />
        <div className="min-w-0 flex-1"><h1 className="text-3xl font-bold sm:text-4xl">{v.name}</h1><p className="text-soft">{[v.brand, v.year, v.color, v.plate].filter(Boolean).join(' · ')}</p></div>
        <div className="flex gap-2"><Button onClick={() => openVehicleLog(v, 'fuel')}><Fuel size={18} aria-hidden />Abasteci</Button><Button variant="line" onClick={() => openVehicleLog(v, 'service')}><Wrench size={17} aria-hidden />Serviço</Button><Menu items={[{ label: 'Editar veículo', onClick: () => openVehicle(v) }, { label: 'Excluir veículo', danger: true, onClick: () => { void drop('vehicles', v.id, `${v.name} excluído`); go('/garagem') } }]} /></div>
      </header>
      <dl className="mb-6 grid grid-cols-2 gap-4 border-y border-line py-4 sm:grid-cols-5"><Stat label="Quilometragem" value={`${num(v.odometer, 0)} km`} /><Stat label="Consumo" value={f.kmPerLiter ? `${num(f.kmPerLiter)} km/L` : 'Sem dados'} /><Stat label="Custo por km" value={f.costPerKm ? money(f.costPerKm) : 'Sem dados'} /><Stat label="Você roda" value={rate ? `${num(rate * 30, 0)} km/mês` : 'Sem dados'} /><Stat label="Gasto em 1 ano" value={money(year)} /></dl>
      {!f.kmPerLiter && <p className="mb-5 text-soft">Para calcular o consumo, registre dois abastecimentos com litros e quilometragem.</p>}
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <Panel title="Próximas manutenções" action={<Button small variant="line" onClick={() => openServicePlan(v.id)}><Plus size={16} aria-hidden />Aviso</Button>}>
          {list.length ? <ul className="divide-y divide-line">{list.map((s) => <li key={s.plan.id} className="flex items-center gap-2 py-2"><div className="min-w-0 flex-1"><b className="font-semibold">{s.plan.service}</b><span className={cx('block text-sm', s.state === 'late' ? 'text-warn' : 'text-soft')}>{statusText(s)}</span></div><Menu items={[{ label: 'Editar', onClick: () => openServicePlan(v.id, s.plan) }, { label: 'Excluir', danger: true, onClick: () => void drop('service_plans', s.plan.id, 'Aviso excluído') }]} /></li>)}</ul> : <Empty title="Nenhum aviso">Crie um para a troca de óleo, por exemplo a cada 1.000 km ou 6 meses.</Empty>}
        </Panel>
        {f.points.length > 1 && <Panel title="Consumo (km/L)"><LineChart title="Consumo a cada abastecimento" labels={f.points.map((p) => formatShort(p.date))} zero={false} format={(n) => `${num(n)} km/L`} axis={(n) => num(n)} series={[{ name: 'km/L', color: 'var(--area)', values: f.points.map((p) => p.kmPerLiter) }]} /></Panel>}
        <Panel title="Histórico" flush className="lg:col-span-2">
          {logs.length ? <ul className="mt-1 divide-y divide-line">{logs.map((l) => (
            <li key={l.id} className="flex items-center gap-3 py-1.5 pr-2 pl-4 sm:pl-5">
              {l.type === 'fuel' ? <Fuel size={18} aria-hidden className="shrink-0 text-soft" /> : <Wrench size={18} aria-hidden className="shrink-0 text-soft" />}
              <div className="min-w-0 flex-1"><b className="font-semibold">{l.type === 'fuel' ? 'Abastecimento' : l.service}</b><span className="block text-sm text-soft">{[formatFull(l.date), l.km !== null && `${num(l.km, 0)} km`, l.liters && `${num(l.liters, 2)} L`, l.place, l.notes].filter(Boolean).join(' · ')}{l.receipt && <> · <a href={l.receipt} target="_blank" rel="noreferrer" className="underline">nota fiscal</a></>}</span></div>
              <span className="nums whitespace-nowrap">{l.cost_cents ? money(l.cost_cents) : ''}</span>
              <Menu items={[{ label: 'Editar', onClick: () => openVehicleLog(v, l.type, l) }, { label: 'Excluir', danger: true, onClick: () => void drop('vehicle_logs', l.id, 'Registro excluído') }]} />
            </li>))}</ul> : <div className="px-5 pb-4"><Empty title="Nada registrado">Comece pelo próximo abastecimento.</Empty></div>}
        </Panel>
      </div>
    </>
  )
}
