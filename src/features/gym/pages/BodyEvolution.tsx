import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  Plus,
  Scale,
  TrendingDown,
  TrendingUp,
  Trash2,
  Calendar,
  Printer
} from 'lucide-react'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { formatDateSafe } from '../../../utils/dateUtils'
import { triggerPrint } from '../../../utils/printUtils'
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip
} from 'recharts'
import {
  useBodyMeasurements,
  useDeleteBodyMeasurement
} from '../hooks/useGym'
import { BodyMeasurementModal } from '../components/BodyMeasurementModal'
import { PrintMeasurementsReport } from '../components/PrintMeasurementsReport'

export function BodyEvolution() {
  const navigate = useNavigate()
  const { data: measurements, isLoading } = useBodyMeasurements()
  const deleteMeasurement = useDeleteBodyMeasurement()
  const [isModalOpen, setIsModalOpen] = useState(false)

  const handleDelete = async (id: string) => {
    if (confirm('Deseja excluir este registro de medida?')) {
      await deleteMeasurement.mutateAsync(id)
    }
  }

  const handlePrint = () => {
    triggerPrint('LifeOS - Relatorio de Medidas e Peso')
  }

  const chartData = measurements
    ? [...measurements]
        .sort((a, b) => a.data.localeCompare(b.data))
        .map(m => ({
          date: formatDateSafe(m.data, 'dd/MM'),
          peso: m.peso,
          bf: m.gordura_percentual || undefined
        }))
    : []

  const latestWeight = measurements && measurements.length > 0 ? measurements[0].peso : null
  const oldestWeight = measurements && measurements.length > 1 ? measurements[measurements.length - 1].peso : null
  const weightDiff = latestWeight && oldestWeight ? (latestWeight - oldestWeight).toFixed(1) : null

  return (
    <>
      <div className="space-y-6 pb-24 text-white">
        {/* Header */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate('/gym')}
              className="w-10 h-10 rounded-full bg-surface border border-border flex items-center justify-center hover:bg-surface/80 text-gray-300 transition-colors"
            >
              <ArrowLeft size={18} />
            </button>
            <div>
              <h1 className="text-xl font-bold text-white">Evolução Corporal</h1>
              <p className="text-xs text-gray-400">Peso, % de gordura e circunferências</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              disabled={!measurements || measurements.length === 0}
              className="px-3 py-2 bg-surface hover:bg-surface/80 disabled:opacity-40 border border-border rounded-xl text-xs font-semibold text-gray-300 flex items-center gap-1.5 transition-colors"
              title="Imprimir ou Salvar PDF"
            >
              <Printer size={15} /> Imprimir / PDF
            </button>
            <button
              onClick={() => setIsModalOpen(true)}
              className="px-3.5 py-2 bg-primary text-white rounded-xl text-xs font-bold hover:bg-primaryHover transition-colors flex items-center gap-1.5 shadow-md shadow-primary/25"
            >
              <Plus size={16} /> Nova Medida
            </button>
          </div>
        </header>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 gap-3">
          <div className="glass-card p-4 rounded-2xl flex flex-col justify-between">
            <span className="text-xs text-gray-400 font-medium uppercase tracking-wider">Peso Atual</span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-bold text-white">
                {latestWeight ? `${latestWeight} kg` : '--'}
              </span>
            </div>
          </div>

          <div className="glass-card p-4 rounded-2xl flex flex-col justify-between">
            <span className="text-xs text-gray-400 font-medium uppercase tracking-wider">Variação Total</span>
            <div className="flex items-baseline gap-1 mt-1">
              {weightDiff ? (
                <>
                  <span className={`text-2xl font-bold ${Number(weightDiff) < 0 ? 'text-emerald-400' : 'text-primary'}`}>
                    {Number(weightDiff) > 0 ? `+${weightDiff}` : weightDiff} kg
                  </span>
                  {Number(weightDiff) < 0 ? (
                    <TrendingDown size={18} className="text-emerald-400" />
                  ) : (
                    <TrendingUp size={18} className="text-primary" />
                  )}
                </>
              ) : (
                <span className="text-sm text-gray-500">Sem histórico prévio</span>
              )}
            </div>
          </div>
        </div>

        {/* Weight Progression Chart */}
        {chartData.length > 1 && (
          <div className="glass-card p-4 rounded-2xl space-y-3">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Scale size={16} className="text-primary" /> Curva de Peso Corporal
            </h2>
            <div className="h-56 w-full pt-2">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <XAxis dataKey="date" stroke="#71717a" fontSize={11} tickLine={false} />
                  <YAxis
                    stroke="#71717a"
                    fontSize={11}
                    domain={['dataMin - 1', 'dataMax + 1']}
                    tickLine={false}
                    unit="kg"
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#18181b',
                      borderColor: '#27272a',
                      borderRadius: '12px',
                      fontSize: '12px',
                      color: '#fff'
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="peso"
                    stroke="#6366f1"
                    strokeWidth={3}
                    dot={{ fill: '#6366f1', strokeWidth: 2, r: 4 }}
                    activeDot={{ r: 6 }}
                    name="Peso (kg)"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* History List */}
        <div className="space-y-3">
          <h2 className="text-base font-bold text-white">Histórico de Registros</h2>

          {isLoading ? (
            <div className="text-center py-12 text-xs text-gray-500">Carregando medidas...</div>
          ) : measurements?.length === 0 ? (
            <div className="glass-card p-8 text-center text-xs text-gray-500 space-y-2 rounded-2xl">
              <p>Nenhuma medição registrada ainda.</p>
              <button onClick={() => setIsModalOpen(true)} className="text-primary hover:underline font-semibold">
                Registrar primeiro peso e medidas
              </button>
            </div>
          ) : (
            measurements?.map(m => (
              <div key={m.id} className="glass-card p-4 rounded-2xl space-y-3 group">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold">
                      <Scale size={20} />
                    </div>
                    <div>
                      <span className="text-base font-bold text-white">{m.peso} kg</span>
                      <p className="text-[11px] text-gray-400">
                        {formatDateSafe(m.data, "EEEE, d 'de' MMMM")}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {m.gordura_percentual && (
                      <span className="text-xs px-2 py-1 bg-white/5 rounded-lg text-emerald-400 font-bold">
                        {m.gordura_percentual}% BF
                      </span>
                    )}
                    <button
                      onClick={() => handleDelete(m.id)}
                      className="p-1.5 text-gray-400 hover:text-rose-400 transition-colors"
                      title="Excluir"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>

                {/* Grid de Circunferências */}
                {(m.braco_direito || m.peitoral || m.cintura || m.coxa_direita) && (
                  <div className="grid grid-cols-4 gap-2 pt-2 border-t border-border/50 text-center">
                    {m.braco_direito && (
                      <div className="bg-background/50 p-2 rounded-xl">
                        <span className="text-[9px] text-gray-500 uppercase">Braço D.</span>
                        <p className="text-xs font-bold text-white">{m.braco_direito} cm</p>
                      </div>
                    )}
                    {m.peitoral && (
                      <div className="bg-background/50 p-2 rounded-xl">
                        <span className="text-[9px] text-gray-500 uppercase">Peitoral</span>
                        <p className="text-xs font-bold text-white">{m.peitoral} cm</p>
                      </div>
                    )}
                    {m.cintura && (
                      <div className="bg-background/50 p-2 rounded-xl">
                        <span className="text-[9px] text-gray-500 uppercase">Cintura</span>
                        <p className="text-xs font-bold text-white">{m.cintura} cm</p>
                      </div>
                    )}
                    {m.coxa_direita && (
                      <div className="bg-background/50 p-2 rounded-xl">
                        <span className="text-[9px] text-gray-500 uppercase">Coxa Dir.</span>
                        <p className="text-xs font-bold text-white">{m.coxa_direita} cm</p>
                      </div>
                    )}
                  </div>
                )}

                {m.observacoes && (
                  <p className="text-xs text-gray-400 italic bg-white/5 p-2 rounded-xl">
                    "{m.observacoes}"
                  </p>
                )}
              </div>
            ))
          )}
        </div>

        {isModalOpen && <BodyMeasurementModal onClose={() => setIsModalOpen(false)} />}
      </div>

      {/* Relatório Impresso renderizado apenas no modo print */}
      <PrintMeasurementsReport measurements={measurements || []} />
    </>
  )
}
