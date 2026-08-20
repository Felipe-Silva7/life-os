import { useParams, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { ArrowLeft, AlertCircle, Edit } from 'lucide-react'
import { useVehicle, useVehicleLogs } from '../hooks/useVehicles'
import { MileageCalculator } from '../utils/mileageCalculator'
import { VehicleEditModal } from '../components/VehicleEditModal'
import { ExpenseManager } from '../components/ExpenseManager'
import { MaintenanceManager } from '../components/MaintenanceManager'

export function VehicleDetails() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const vehicleId = id || ''

  const { data: vehicle, isLoading: isLoadingVehicle } = useVehicle(vehicleId)
  const { data: logs, isLoading: isLoadingLogs } = useVehicleLogs(vehicleId)
  const [isEditing, setIsEditing] = useState(false)

  if (!id) return null
  if (isLoadingVehicle || isLoadingLogs) return <div className="p-4">Carregando...</div>
  if (!vehicle) return <div className="p-4">Veículo não encontrado</div>

  const mileageData = vehicle.odometro && logs ? MileageCalculator.calculateMileage(vehicle.odometro, logs) : null
  const alerts = vehicle.odometro && logs ? MileageCalculator.getMaintenanceAlerts(vehicle.odometro, logs) : []

  return (
    <div className="p-4 space-y-6">
      <div className="flex items-center justify-between">
        <button onClick={() => navigate('/vehicles')} className="p-2 hover:bg-white/10 rounded-lg transition-colors">
          <ArrowLeft size={24} />
        </button>
        <button onClick={() => setIsEditing(true)} className="p-2 hover:bg-white/10 rounded-lg transition-colors">
          <Edit size={20} />
        </button>
      </div>

      {isEditing && vehicle && (
        <VehicleEditModal vehicle={vehicle} onClose={() => setIsEditing(false)} />
      )}

      {/* Vehicle Header */}
      <div className="glass-card p-6 flex flex-col md:flex-row gap-6">
        {vehicle.image_url ? (
          <img src={vehicle.image_url} alt={vehicle.nome} className="w-32 h-32 rounded-full object-cover" />
        ) : (
          <div className="w-32 h-32 rounded-full bg-surface border-2 border-dashed border-border flex items-center justify-center">
            <span className="text-4xl">🚗</span>
          </div>
        )}
        <div className="flex-1 space-y-2">
          <h1 className="text-3xl font-bold">{vehicle.nome}</h1>
          <p className="text-gray-400">{vehicle.marca} {vehicle.ano && `• ${vehicle.ano}`} {vehicle.cor && `• ${vehicle.cor}`}</p>
          {vehicle.placa && <p className="text-lg font-mono text-gray-400">{vehicle.placa}</p>}
        </div>
      </div>

      {/* Alerts */}
      {alerts.length > 0 && (
        <div className="flex gap-2 flex-wrap">
          {alerts.map((alert, index) => (
            <div key={index} className="flex items-center gap-2 px-3 py-2 bg-orange-500/10 text-orange-400 rounded-lg text-sm">
              <AlertCircle size={16} />
              {alert}
            </div>
          ))}
        </div>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="glass-card p-4">
          <p className="text-xs text-gray-500 uppercase">Odômetro</p>
          <p className="text-xl font-mono">{vehicle.odometro?.toLocaleString()} km</p>
        </div>
        <div className="glass-card p-4">
          <p className="text-xs text-gray-500 uppercase">Consumo Médio</p>
          <p className="text-xl font-mono">
            {mileageData?.fuelEfficiency ? `${mileageData.fuelEfficiency.toFixed(2)} km/l` : '-- km/l'}
          </p>
        </div>
        <div className="glass-card p-4">
          <p className="text-xs text-gray-500 uppercase">Próxima Troca de Óleo</p>
          <p className="text-xl font-mono">
            {mileageData?.nextOilChange !== undefined ? `${mileageData.nextOilChange.toLocaleString()} km` : '-- km'}
          </p>
        </div>
        <div className="glass-card p-4">
          <p className="text-xs text-gray-500 uppercase">Quilometragem Parcial</p>
          <p className="text-xl font-mono">
            {mileageData?.partialMileage !== undefined ? `${mileageData.partialMileage.toLocaleString()} km` : '-- km'}
          </p>
        </div>
      </div>

      {/* Expense Manager */}
      {id && <ExpenseManager vehicleId={id} />}

      {/* Maintenance Manager */}
      {id && <MaintenanceManager vehicleId={id} />}
    </div>
  )
}