import { useState, type FormEvent } from 'react'
import { Plus } from 'lucide-react'
import { useVehicles, useCreateVehicle } from '../hooks/useVehicles'
import { useAuth } from '../../../context/AuthContext'
import { VehicleCard } from '../components/VehicleCard'
import type { VehicleType } from '../../../services/vehicleService'

export function Vehicles() {
  const { user } = useAuth()
  const { data: vehicles, isLoading } = useVehicles()
  const createVehicle = useCreateVehicle()
  const [isCreating, setIsCreating] = useState(false)

  // Form states
  const [nome, setNome] = useState('')
  const [marca, setMarca] = useState('')
  const [placa, setPlaca] = useState('')
  const [tipo, setTipo] = useState<VehicleType>('carro')
  const [odometro, setOdometro] = useState('')
  const [imageUrl, setImageUrl] = useState('')
  const [ano, setAno] = useState('')
  const [cor, setCor] = useState('')

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault()
    if (!user) return

    createVehicle.mutate({
      user_id: user.id,
      nome,
      marca,
      placa,
      tipo,
      odometro: Number(odometro) || 0,
      image_url: imageUrl || null,
      ano: ano ? Number(ano) : null,
      cor: cor || null
    }, {
      onSuccess: () => {
        setIsCreating(false)
        setNome('')
        setMarca('')
        setPlaca('')
        setOdometro('')
        setImageUrl('')
        setAno('')
        setCor('')
      }
    })
  }

  if (isLoading) return <div className="p-4 text-white text-xs">Carregando veículos...</div>

  return (
    <div className="space-y-6 pb-24 text-white">
      <header className="flex justify-between items-center">
        <h1 className="text-2xl font-bold tracking-tight">Meus Veículos</h1>
        <button 
          onClick={() => setIsCreating(!isCreating)}
          className="w-10 h-10 rounded-full bg-primary text-white flex items-center justify-center hover:bg-primaryHover transition-colors shadow-lg shadow-primary/25"
        >
          <Plus size={24} />
        </button>
      </header>

      {isCreating && (
        <div className="glass-card p-5 rounded-2xl animate-in fade-in slide-in-from-top-4 space-y-4">
          <h2 className="text-base font-bold text-white">Novo Veículo</h2>
          <form onSubmit={handleCreate} className="space-y-4">
            <div>
              <label className="block text-xs text-gray-400 mb-1">Nome do Veículo *</label>
              <input 
                value={nome} onChange={e => setNome(e.target.value)}
                className="w-full bg-background border border-border rounded-xl p-2.5 text-white text-sm focus:border-primary outline-none"
                placeholder="Ex: Meu Carro" required
              />
            </div>
            
            <div>
              <label className="block text-xs text-gray-400 mb-1">URL da Imagem (Opcional)</label>
              <input 
                value={imageUrl} onChange={e => setImageUrl(e.target.value)}
                className="w-full bg-background border border-border rounded-xl p-2.5 text-white text-sm focus:border-primary outline-none"
                placeholder="https://..."
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-gray-400 mb-1">Marca</label>
                <input 
                  value={marca} onChange={e => setMarca(e.target.value)}
                  className="w-full bg-background border border-border rounded-xl p-2.5 text-white text-xs focus:border-primary outline-none"
                  placeholder="Ex: Toyota"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-400 mb-1">Modelo/Ano</label>
                <input 
                  type="number"
                  value={ano} onChange={e => setAno(e.target.value)}
                  className="w-full bg-background border border-border rounded-xl p-2.5 text-white text-xs focus:border-primary outline-none"
                  placeholder="2024"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-gray-400 mb-1">Placa</label>
                <input 
                  value={placa} onChange={e => setPlaca(e.target.value)}
                  className="w-full bg-background border border-border rounded-xl p-2.5 text-white text-xs focus:border-primary outline-none"
                  placeholder="ABC-1234"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-400 mb-1">Cor</label>
                <input 
                  value={cor} onChange={e => setCor(e.target.value)}
                  className="w-full bg-background border border-border rounded-xl p-2.5 text-white text-xs focus:border-primary outline-none"
                  placeholder="Ex: Preto"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-gray-400 mb-1">Tipo</label>
                <select 
                  value={tipo} onChange={e => setTipo(e.target.value as VehicleType)}
                  className="w-full bg-background border border-border rounded-xl p-2.5 text-xs text-white focus:border-primary outline-none"
                >
                  <option value="carro">Carro</option>
                  <option value="moto">Moto</option>
                  <option value="outro">Outro</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-gray-400 mb-1">Odômetro Atual (km)</label>
                <input 
                  type="number"
                  value={odometro} onChange={e => setOdometro(e.target.value)}
                  className="w-full bg-background border border-border rounded-xl p-2.5 text-white text-xs focus:border-primary outline-none"
                  placeholder="0"
                />
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button 
                type="button" 
                onClick={() => setIsCreating(false)}
                className="flex-1 py-2.5 text-xs text-gray-400 hover:bg-white/5 rounded-xl transition-colors font-medium"
              >
                Cancelar
              </button>
              <button 
                type="submit"
                disabled={createVehicle.isPending}
                className="flex-1 py-2.5 bg-primary rounded-xl text-white font-bold text-xs hover:bg-primaryHover transition-colors shadow-lg shadow-primary/25 disabled:opacity-50"
              >
                Salvar Veículo
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="grid gap-4">
        {vehicles?.map(vehicle => (
          <VehicleCard key={vehicle.id} vehicle={vehicle} />
        ))}
        {vehicles?.length === 0 && !isCreating && (
          <p className="text-center text-gray-500 py-12 text-xs">Nenhum veículo cadastrado.</p>
        )}
      </div>
    </div>
  )
}
