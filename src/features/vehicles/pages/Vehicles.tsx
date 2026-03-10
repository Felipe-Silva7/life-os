import { useState, type FormEvent } from 'react'
import { Plus } from 'lucide-react'
import { useVehicles, useCreateVehicle } from '../hooks/useVehicles'
import { VehicleCard } from '../components/VehicleCard'

export function Vehicles() {
  type VehicleType = 'carro' | 'moto' | 'outro'
  const { data: vehicles, isLoading } = useVehicles()
  const createVehicle = useCreateVehicle()
  const [isCreating, setIsCreating] = useState(false)
  
  // Form state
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
    // Precisamos do user_id. No RLS o Supabase injeta, mas no insert precisamos passar?
    // A trigger ou default value pode cuidar, mas a tabela pede user_id not null.
    // Vamos pegar do AuthContext ou deixar o supabase client cuidar se configurado (mas geralmente precisa passar explícito).
    // Vou pegar o user atual.
    
    // Simplificação: Assumindo que o service trata ou o user está logado. 
    // Vou importar useAuth aqui para pegar o ID.
    const { data: { user } } = await import('../../../lib/supabaseClient').then(m => m.supabase.auth.getUser())
    
    if (!user) return

    createVehicle.mutate({
      user_id: user.id,
      nome,
      marca,
      placa,
      tipo,
      odometro: Number(odometro),
      image_url: imageUrl,
      ano: Number(ano),
      cor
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

  if (isLoading) return <div className="p-4">Carregando...</div>

  return (
    <div className="space-y-6 pb-24">
      <header className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Meus Veículos</h1>
        <button 
          onClick={() => setIsCreating(!isCreating)}
          className="w-10 h-10 rounded-full bg-primary text-white flex items-center justify-center hover:bg-primaryHover transition-colors"
        >
          <Plus size={24} />
        </button>
      </header>

      {isCreating && (
        <div className="glass-card p-4 animate-in fade-in slide-in-from-top-4">
          <h2 className="text-lg font-semibold mb-4">Novo Veículo</h2>
          <form onSubmit={handleCreate} className="space-y-4">
            <div>
              <label className="block text-sm text-gray-400 mb-1">Nome</label>
              <input 
                value={nome} onChange={e => setNome(e.target.value)}
                className="w-full bg-background border border-border rounded-xl p-3 text-white focus:border-primary outline-none"
                placeholder="Ex: Meu Carro" required
              />
            </div>
            
            <div>
              <label className="block text-sm text-gray-400 mb-1">URL da Imagem</label>
              <input 
                value={imageUrl} onChange={e => setImageUrl(e.target.value)}
                className="w-full bg-background border border-border rounded-xl p-3 text-white focus:border-primary outline-none"
                placeholder="https://..."
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-gray-400 mb-1">Marca</label>
                <input 
                  value={marca} onChange={e => setMarca(e.target.value)}
                  className="w-full bg-background border border-border rounded-xl p-3 text-white focus:border-primary outline-none"
                  placeholder="Ex: Toyota"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-1">Modelo/Ano</label>
                <input 
                  type="number"
                  value={ano} onChange={e => setAno(e.target.value)}
                  className="w-full bg-background border border-border rounded-xl p-3 text-white focus:border-primary outline-none"
                  placeholder="2024"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
               <div>
                <label className="block text-sm text-gray-400 mb-1">Placa</label>
                <input 
                  value={placa} onChange={e => setPlaca(e.target.value)}
                  className="w-full bg-background border border-border rounded-xl p-3 text-white focus:border-primary outline-none"
                  placeholder="ABC-1234"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-1">Cor</label>
                <input 
                  value={cor} onChange={e => setCor(e.target.value)}
                  className="w-full bg-background border border-border rounded-xl p-3 text-white focus:border-primary outline-none"
                  placeholder="Ex: Preto"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-gray-400 mb-1">Tipo</label>
                <select 
                  value={tipo} onChange={e => setTipo(e.target.value as VehicleType)}
                  className="w-full bg-background border border-border rounded-xl p-3 text-white focus:border-primary outline-none"
                >
                  <option value="carro">Carro</option>
                  <option value="moto">Moto</option>
                  <option value="outro">Outro</option>
                </select>
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-1">Odômetro (km)</label>
                <input 
                  type="number"
                  value={odometro} onChange={e => setOdometro(e.target.value)}
                  className="w-full bg-background border border-border rounded-xl p-3 text-white focus:border-primary outline-none"
                  placeholder="0"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button 
                type="button" 
                onClick={() => setIsCreating(false)}
                className="px-4 py-2 text-sm text-gray-400 hover:text-white"
              >
                Cancelar
              </button>
              <button 
                type="submit"
                className="px-6 py-2 bg-primary rounded-xl text-white font-medium hover:bg-primaryHover"
              >
                Salvar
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
          <p className="text-center text-gray-500 py-8">Nenhum veículo cadastrado.</p>
        )}
      </div>
    </div>
  )
}
