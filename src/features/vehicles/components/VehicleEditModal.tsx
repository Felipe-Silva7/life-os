import { useState, type FormEvent } from 'react'
import { X, Save, Image as ImageIcon } from 'lucide-react'
import { useUpdateVehicle } from '../hooks/useVehicles'
import type { Vehicle } from '../../../services/vehicleService'

interface VehicleEditModalProps {
  vehicle: Vehicle
  onClose: () => void
}

export function VehicleEditModal({ vehicle, onClose }: VehicleEditModalProps) {
  type VehicleType = 'carro' | 'moto' | 'outro'
  const updateVehicle = useUpdateVehicle()
  
  const [nome, setNome] = useState(vehicle.nome)
  const [marca, setMarca] = useState(vehicle.marca || '')
  const [placa, setPlaca] = useState(vehicle.placa || '')
  const [tipo, setTipo] = useState<VehicleType>(vehicle.tipo || 'carro')
  const [imageUrl, setImageUrl] = useState(vehicle.image_url || '')
  const [odometro, setOdometro] = useState(vehicle.odometro?.toString() || '')
  const [ano, setAno] = useState(vehicle.ano?.toString() || '')
  const [cor, setCor] = useState(vehicle.cor || '')

  const handleSave = async (e: FormEvent) => {
    e.preventDefault()
    
    updateVehicle.mutate({
      id: vehicle.id,
      updates: {
        nome,
        marca,
        placa,
        tipo,
        image_url: imageUrl,
        odometro: Number(odometro),
        ano: Number(ano),
        cor
      }
    }, {
      onSuccess: () => {
        onClose()
      }
    })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="w-full max-w-md bg-surface border border-border rounded-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <div className="flex justify-between items-center p-4 border-b border-border bg-background/50">
          <h2 className="text-lg font-bold text-white">Editar Veículo</h2>
          <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full transition-colors">
            <X size={20} className="text-gray-400" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-4 space-y-4 max-h-[80vh] overflow-y-auto">
          {/* Image Preview */}
          <div className="flex flex-col items-center gap-4 mb-4">
            <div className="w-32 h-32 rounded-full bg-background border-2 border-dashed border-gray-700 flex items-center justify-center overflow-hidden relative group">
              {imageUrl ? (
                <img src={imageUrl} alt="Preview" className="w-full h-full object-cover" />
              ) : (
                <ImageIcon size={32} className="text-gray-600" />
              )}
            </div>
            <div className="w-full">
              <label className="block text-xs text-gray-400 mb-1">URL da Imagem</label>
              <input 
                value={imageUrl} onChange={e => setImageUrl(e.target.value)}
                className="w-full bg-background border border-border rounded-xl p-2 text-white text-sm outline-none focus:border-primary"
                placeholder="https://..."
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-gray-400 mb-1">Nome</label>
            <input 
              value={nome} onChange={e => setNome(e.target.value)}
              className="w-full bg-background border border-border rounded-xl p-3 text-white outline-none focus:border-primary"
              placeholder="Ex: Meu Carro" required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-gray-400 mb-1">Marca</label>
              <input 
                value={marca} onChange={e => setMarca(e.target.value)}
                className="w-full bg-background border border-border rounded-xl p-3 text-white outline-none focus:border-primary"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1">Ano</label>
              <input 
                type="number"
                value={ano} onChange={e => setAno(e.target.value)}
                className="w-full bg-background border border-border rounded-xl p-3 text-white outline-none focus:border-primary"
                placeholder="2024"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-gray-400 mb-1">Placa</label>
              <input 
                value={placa} onChange={e => setPlaca(e.target.value)}
                className="w-full bg-background border border-border rounded-xl p-3 text-white outline-none focus:border-primary"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1">Cor</label>
              <input 
                value={cor} onChange={e => setCor(e.target.value)}
                className="w-full bg-background border border-border rounded-xl p-3 text-white outline-none focus:border-primary"
                placeholder="Preto"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-gray-400 mb-1">Tipo</label>
              <select 
                value={tipo || 'carro'} onChange={e => setTipo(e.target.value as VehicleType)}
                className="w-full bg-background border border-border rounded-xl p-3 text-white outline-none focus:border-primary appearance-none"
              >
                <option value="carro">Carro</option>
                <option value="moto">Moto</option>
                <option value="outro">Outro</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1">Odômetro</label>
              <input 
                type="number"
                value={odometro} onChange={e => setOdometro(e.target.value)}
                className="w-full bg-background border border-border rounded-xl p-3 text-white outline-none focus:border-primary"
              />
            </div>
          </div>

          <div className="pt-4 flex gap-3">
            <button 
              type="button" 
              onClick={onClose}
              className="flex-1 py-3 text-gray-400 hover:bg-white/5 rounded-xl font-medium transition-colors"
            >
              Cancelar
            </button>
            <button 
              type="submit"
              className="flex-1 py-3 bg-primary text-white rounded-xl font-medium hover:bg-primaryHover transition-colors flex items-center justify-center gap-2 shadow-lg shadow-primary/25"
            >
              <Save size={18} />
              Salvar Alterações
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
