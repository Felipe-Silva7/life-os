import { useParams, useNavigate } from 'react-router-dom'
import { useState, type FormEvent } from 'react'
import { ArrowLeft, Fuel, Wrench, AlertCircle, Edit, Plus, Calendar, Gauge, DollarSign } from 'lucide-react'
import { useVehicle, useVehicleLogs, useAddVehicleLog } from '../hooks/useVehicles'
import { checkMaintenanceAlerts } from '../utils/vehicleUtils'
import { VehicleEditModal } from '../components/VehicleEditModal'
import { format } from 'date-fns'
import { AreaChart, Area, XAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { clsx } from 'clsx'

export function VehicleDetails() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const vehicleId = id || ''

  const { data: vehicle, isLoading: isLoadingVehicle } = useVehicle(vehicleId)
  const { data: logs, isLoading: isLoadingLogs } = useVehicleLogs(vehicleId)
  const addLog = useAddVehicleLog()
  
  const [isAddingLog, setIsAddingLog] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [logType, setLogType] = useState<'abastecimento' | 'manutencao' | 'troca_oleo'>('abastecimento')
  const [logData, setLogData] = useState(new Date().toISOString().split('T')[0])
  const [logKm, setLogKm] = useState('')
  const [logValor, setLogValor] = useState('')
  const [logObs, setLogObs] = useState('')
  const [logKmError, setLogKmError] = useState('')
  const [logValorError, setLogValorError] = useState('')
  const [logSubmitError, setLogSubmitError] = useState('')

  if (!id) return null
  if (isLoadingVehicle || isLoadingLogs) return <div className="p-4">Carregando...</div>
  if (!vehicle) return <div className="p-4">Veículo não encontrado</div>

  const alerts = logs ? checkMaintenanceAlerts(vehicle, logs) : []
  const handleAddLog = async (e: FormEvent) => {
    e.preventDefault()
    setLogKmError('')
    setLogValorError('')
    setLogSubmitError('')
    
    // Pegar user_id
    const { data: { user } } = await import('../../../lib/supabaseClient').then(m => m.supabase.auth.getUser())
    if (!user) return

    const normalizedKm = logKm.trim().replace(',', '.')
    const normalizedValor = logValor.trim().replace(',', '.')
    const kmValue = normalizedKm ? Number(normalizedKm) : null
    const valorValue = normalizedValor ? Number(normalizedValor) : null

    if (normalizedKm && (Number.isNaN(kmValue) || !Number.isInteger(kmValue))) {
      setLogKmError('Km deve ser um número inteiro válido.')
      return
    }

    if (normalizedValor && Number.isNaN(valorValue)) {
      setLogValorError('Valor inválido.')
      return
    }

    addLog.mutate({
      vehicle_id: id,
      user_id: user.id,
      tipo: logType,
      data: logData,
      km: kmValue ?? undefined,
      valor: valorValue ?? undefined,
      observacoes: logObs
    }, {
      onSuccess: () => {
        setIsAddingLog(false)
        setLogKm('')
        setLogValor('')
        setLogObs('')
      }
    , onError: (error: any) => {
        setLogSubmitError(error?.message || 'Não foi possível salvar o registro.')
      }
    })
  }

  const getLogIcon = (type: string) => {
    switch (type) {
      case 'abastecimento': return <Fuel size={18} className="text-blue-400" />
      case 'manutencao': return <Wrench size={18} className="text-orange-400" />
      case 'troca_oleo': return <AlertCircle size={18} className="text-red-400" />
      default: return <Wrench size={18} />
    }
  }

  // Prepare Chart Data
  const chartData = logs
    ?.slice()
    .reverse() // Oldest first
    .filter(log => log.valor && log.valor > 0)
    .map(log => ({
      date: format(new Date(log.data), 'dd/MM'),
      valor: log.valor
    }))
    .slice(-10) // Last 10 records

  return (
    <div className="space-y-6 pb-24">
      {/* Header */}
      <header className="flex items-center gap-4">
        <button 
          onClick={() => navigate(-1)}
          className="w-10 h-10 rounded-full bg-surface border border-border flex items-center justify-center hover:bg-surface/80"
        >
          <ArrowLeft size={20} />
        </button>
        <div>
          <h1 className="text-xl font-bold">{vehicle.nome}</h1>
          <p className="text-sm text-gray-400">
            {vehicle.marca} {vehicle.ano ? `• ${vehicle.ano}` : ''} {vehicle.cor ? `• ${vehicle.cor}` : ''}
          </p>
          <p className="text-xs text-gray-500 uppercase">{vehicle.placa}</p>
        </div>
        <button 
          onClick={() => setIsEditing(true)}
          className="w-10 h-10 rounded-full bg-surface border border-border flex items-center justify-center hover:bg-primary/10 hover:text-primary hover:border-primary/20 transition-colors ml-auto"
        >
          <Edit size={18} />
        </button>
      </header>

      {/* Edit Modal */}
      {isEditing && (
        <VehicleEditModal vehicle={vehicle} onClose={() => setIsEditing(false)} />
      )}

      {/* Stats Card */}
      <div className="glass-card p-6">
        <div className="grid grid-cols-2 gap-6">
          <div>
            <p className="text-xs text-gray-500 uppercase">Odômetro</p>
            <p className="text-xl font-mono">{vehicle.odometro?.toLocaleString()} km</p>
          </div>
          <div>
            <p className="text-xs text-gray-500 uppercase">Consumo Médio</p>
            <p className="text-xl font-mono">-- km/l</p> 
            {/* Placeholder pois falta campo litros */}
          </div>
        </div>
      </div>

      {/* Expense Chart */}
      {chartData && chartData.length > 1 && (
        <section className="glass-card p-4">
          <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">Gastos Recentes</h2>
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="colorValor" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#333" vertical={false} />
                <XAxis 
                  dataKey="date" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 10, fill: '#666' }} 
                  dy={10}
                />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#18181b', borderColor: '#27272a', borderRadius: '8px' }}
                  itemStyle={{ color: '#fff', fontSize: '12px' }}
                  labelStyle={{ display: 'none' }}
                  formatter={(value) => [`R$ ${Number(value).toFixed(2)}`, '']}
                />
                <Area 
                  type="monotone" 
                  dataKey="valor" 
                  stroke="#6366f1" 
                  strokeWidth={2}
                  fillOpacity={1} 
                  fill="url(#colorValor)" 
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}

      {/* Alerts */}
      {alerts.length > 0 && (
        <div className="space-y-2">
          {alerts.map((alert, i) => (
            <div key={i} className={clsx(
              "p-4 rounded-xl flex items-center gap-3",
              alert.type === 'danger' ? "bg-red-500/10 text-red-400 border border-red-500/20" : "bg-yellow-500/10 text-yellow-400 border border-yellow-500/20"
            )}>
              <AlertCircle size={20} />
              <span className="text-sm font-medium">{alert.message}</span>
            </div>
          ))}
        </div>
      )}

      {/* Logs Header */}
      <div className="flex justify-between items-center">
        <h2 className="text-lg font-bold">Histórico</h2>
        <button 
          onClick={() => setIsAddingLog(!isAddingLog)}
          className="px-3 py-1.5 bg-primary/10 text-primary text-sm font-medium rounded-lg hover:bg-primary/20 transition-colors flex items-center gap-2"
        >
          <Plus size={16} />
          Novo Registro
        </button>
      </div>

      {/* Add Log Form */}
      {isAddingLog && (
        <div className="glass-card p-4 animate-in fade-in slide-in-from-top-4">
          <form onSubmit={handleAddLog} className="space-y-4">
            <div className="flex gap-2 p-1 bg-surface rounded-lg">
              {(['abastecimento', 'manutencao', 'troca_oleo'] as const).map(t => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setLogType(t)}
                  className={clsx(
                    "flex-1 py-2 text-xs font-medium rounded-md capitalize transition-colors",
                    logType === t ? "bg-primary text-white" : "text-gray-400 hover:text-white"
                  )}
                >
                  {t.replace('_', ' ')}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-gray-400 mb-1 flex items-center gap-1">
                  <Calendar size={12} /> Data
                </label>
                <input 
                  type="date"
                  value={logData} onChange={e => setLogData(e.target.value)}
                  className="w-full bg-background border border-border rounded-xl p-2 text-white text-sm focus:border-primary outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-xs text-gray-400 mb-1 flex items-center gap-1">
                  <Gauge size={12} /> Km Atual
                </label>
                <input 
                  type="number"
                  value={logKm} onChange={e => setLogKm(e.target.value)}
                  className="w-full bg-background border border-border rounded-xl p-2 text-white text-sm focus:border-primary outline-none"
                  placeholder={vehicle.odometro?.toString()}
                />
                {logKmError && (
                  <p className="text-xs text-warning mt-1">{logKmError}</p>
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs text-gray-400 mb-1 flex items-center gap-1">
                <DollarSign size={12} /> Valor Total (R$)
              </label>
              <input 
                type="number" step="0.01"
                value={logValor} onChange={e => setLogValor(e.target.value)}
                className="w-full bg-background border border-border rounded-xl p-2 text-white text-sm focus:border-primary outline-none"
                placeholder="0.00"
              />
              {logValorError && (
                <p className="text-xs text-warning mt-1">{logValorError}</p>
              )}
            </div>

            <div>
              <label className="block text-xs text-gray-400 mb-1">Observações</label>
              <textarea 
                value={logObs} onChange={e => setLogObs(e.target.value)}
                className="w-full bg-background border border-border rounded-xl p-2 text-white text-sm focus:border-primary outline-none"
                rows={2}
              />
            </div>

            <div className="flex justify-end gap-2">
              <button 
                type="button" 
                onClick={() => setIsAddingLog(false)}
                className="px-4 py-2 text-sm text-gray-400 hover:text-white"
              >
                Cancelar
              </button>
              <button 
                type="submit"
                className="px-6 py-2 bg-primary rounded-xl text-white text-sm font-medium hover:bg-primaryHover"
              >
                Salvar
              </button>
            </div>
            {logSubmitError && (
              <div className="text-sm text-warning">{logSubmitError}</div>
            )}
          </form>
        </div>
      )}

      {/* Logs List */}
      <div className="space-y-3">
        {logs?.map(log => (
          <div key={log.id} className="glass-card p-4 flex gap-4 items-center">
            <div className="w-10 h-10 rounded-full bg-surface border border-border flex items-center justify-center shrink-0">
              {getLogIcon(log.tipo || '')}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex justify-between items-start">
                <p className="font-medium capitalize text-white">{log.tipo?.replace('_', ' ')}</p>
                <p className="text-sm font-bold text-white">R$ {log.valor?.toFixed(2)}</p>
              </div>
              <div className="flex justify-between items-end mt-1">
                <p className="text-xs text-gray-400">{format(new Date(log.data), 'dd/MM/yyyy')} • {log.km?.toLocaleString()} km</p>
                {log.observacoes && (
                  <p className="text-xs text-gray-500 truncate max-w-[150px]">{log.observacoes}</p>
                )}
              </div>
            </div>
          </div>
        ))}
        {logs?.length === 0 && !isAddingLog && (
          <p className="text-center text-gray-500 py-8">Nenhum registro encontrado.</p>
        )}
      </div>
    </div>
  )
}
