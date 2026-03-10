import { Link } from 'react-router-dom'
import { Car, Bike, Truck, AlertTriangle } from 'lucide-react'
import type { Vehicle } from '../../../services/vehicleService'
import { clsx } from 'clsx'

interface VehicleCardProps {
  vehicle: Vehicle
  hasAlerts?: boolean
}

export function VehicleCard({ vehicle, hasAlerts }: VehicleCardProps) {
  const getIcon = () => {
    switch (vehicle.tipo) {
      case 'moto': return <Bike size={24} />
      case 'carro': return <Car size={24} />
      default: return <Truck size={24} />
    }
  }

  return (
    <Link to={`/vehicles/${vehicle.id}`} className="block group">
      <div className="glass-card overflow-hidden relative hover:border-primary/50 transition-all duration-300">
        {/* Background Image Overlay */}
        {vehicle.image_url && (
          <div className="absolute inset-0 z-0">
            <img 
              src={vehicle.image_url} 
              alt={vehicle.nome} 
              className="w-full h-full object-cover opacity-30 group-hover:opacity-40 transition-opacity" 
            />
            <div className="absolute inset-0 bg-gradient-to-t from-surface via-surface/80 to-transparent" />
          </div>
        )}

        <div className="p-4 relative z-10">
          <div className="flex justify-between items-start">
            <div className="flex items-center gap-3">
              <div className={clsx(
                "w-12 h-12 rounded-xl flex items-center justify-center shadow-lg backdrop-blur-sm",
                vehicle.image_url ? "bg-black/50 text-white border border-white/10" : "bg-blue-500/20 text-blue-500"
              )}>
                {getIcon()}
              </div>
              <div>
                <h3 className="font-bold text-white text-lg leading-tight">{vehicle.nome}</h3>
                <p className="text-sm text-gray-400">{vehicle.marca} • {vehicle.placa}</p>
              </div>
            </div>
            {hasAlerts && (
              <div className="text-warning animate-pulse bg-warning/10 p-2 rounded-full">
                <AlertTriangle size={20} />
              </div>
            )}
          </div>
          
          <div className="mt-6 flex justify-between items-end">
            <div>
              <p className="text-[10px] text-gray-500 uppercase tracking-wider font-semibold">Odômetro</p>
              <p className="text-xl font-mono text-white tracking-tight">{vehicle.odometro?.toLocaleString()} <span className="text-sm text-gray-500">km</span></p>
            </div>
            <div className="px-3 py-1 rounded-full bg-white/5 border border-white/10 text-xs text-gray-300 capitalize">
              {vehicle.tipo}
            </div>
          </div>
        </div>
      </div>
    </Link>
  )
}
