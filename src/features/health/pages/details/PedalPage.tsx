import { useNavigate } from 'react-router-dom'
import { useState, type FormEvent } from 'react'
import { ArrowLeft, Bike, Timer, Plus } from 'lucide-react'
import { useHealthHabits, useUpdateHabit, useHealthActivities, useAddActivity } from '../../hooks/useHealth'
import { useAuth } from '../../../../context/AuthContext'
import { getTodayDateString, formatDateSafe } from '../../../../utils/dateUtils'

export function PedalPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const today = getTodayDateString()
  
  const { data: habits } = useHealthHabits(today)
  const { data: activities, isLoading } = useHealthActivities()
  const updateHabit = useUpdateHabit()
  const addActivity = useAddActivity()

  const [isAdding, setIsAdding] = useState(false)
  const [km, setKm] = useState('')
  const [tempo, setTempo] = useState('')

  const handleAddActivity = async (e: FormEvent) => {
    e.preventDefault()
    if (!user) return

    addActivity.mutate({
      user_id: user.id,
      data: today,
      tipo: 'pedal',
      km: Number(km),
      tempo: Number(tempo)
    }, {
      onSuccess: () => {
        setIsAdding(false)
        setKm('')
        setTempo('')
        
        // Auto-complete habit if not done
        if (!habits?.pedal) {
          updateHabit.mutate({
            ...(habits || { user_id: user.id, data: today }),
            user_id: user.id,
            data: today,
            pedal: true
          })
        }
      }
    })
  }

  if (isLoading) return <div className="p-4 text-white text-xs">Carregando...</div>

  return (
    <div className="space-y-6 pb-24 text-white">
      <header className="flex items-center gap-4">
        <button 
          onClick={() => navigate(-1)}
          className="w-10 h-10 rounded-full bg-surface border border-border flex items-center justify-center hover:bg-surface/80"
        >
          <ArrowLeft size={20} />
        </button>
        <div>
          <h1 className="text-xl font-bold">Pedal</h1>
          <p className="text-sm text-gray-400">Ciclismo e Cardio</p>
        </div>
      </header>

      {/* Stats Summary */}
      <div className="grid grid-cols-2 gap-4">
        <div className="glass-card p-4">
          <p className="text-xs text-gray-400 uppercase">Total Km</p>
          <p className="text-2xl font-bold text-blue-500">
            {activities?.reduce((acc, curr) => acc + (curr.km || 0), 0).toFixed(1)}
          </p>
        </div>
        <div className="glass-card p-4">
          <p className="text-xs text-gray-400 uppercase">Atividades</p>
          <p className="text-2xl font-bold text-white">{activities?.length || 0}</p>
        </div>
      </div>

      {/* Add Button */}
      {!isAdding && (
        <button 
          onClick={() => setIsAdding(true)}
          className="w-full py-4 bg-blue-500/10 text-blue-500 border border-blue-500/20 rounded-xl flex items-center justify-center gap-2 hover:bg-blue-500/20 transition-colors font-bold text-sm"
        >
          <Plus size={20} />
          Registrar Novo Pedal
        </button>
      )}

      {/* Form */}
      {isAdding && (
        <section className="glass-card p-4 animate-in fade-in slide-in-from-top-4">
          <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">Novo Registro</h2>
          <form onSubmit={handleAddActivity} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-gray-400 mb-1">Distância (km)</label>
                <input 
                  type="number" step="0.1"
                  value={km} onChange={e => setKm(e.target.value)}
                  className="w-full bg-background border border-border rounded-xl p-2 text-white outline-none focus:border-primary"
                  placeholder="0.0"
                  autoFocus
                />
              </div>
              <div>
                <label className="block text-xs text-gray-400 mb-1">Tempo (min)</label>
                <input 
                  type="number"
                  value={tempo} onChange={e => setTempo(e.target.value)}
                  className="w-full bg-background border border-border rounded-xl p-2 text-white outline-none focus:border-primary"
                  placeholder="0"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <button 
                type="button"
                onClick={() => setIsAdding(false)}
                className="flex-1 py-2 text-gray-400 hover:text-white transition-colors text-xs font-semibold"
              >
                Cancelar
              </button>
              <button 
                type="submit"
                disabled={!km || !tempo}
                className="flex-1 py-2 bg-blue-500 rounded-xl text-white font-bold text-xs disabled:opacity-50 hover:bg-blue-600 transition-colors shadow-md shadow-blue-500/20"
              >
                Salvar
              </button>
            </div>
          </form>
        </section>
      )}

      {/* History List */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">Histórico Recente</h2>
        {activities?.map(activity => (
          <div key={activity.id} className="glass-card p-3 flex justify-between items-center">
             <div className="flex items-center gap-3">
               <div className="p-2 bg-blue-500/10 text-blue-500 rounded-lg">
                 <Bike size={16} />
               </div>
               <div>
                 <p className="text-sm font-medium capitalize text-white">
                    {formatDateSafe(activity.data, "EEE, d MMM")}
                 </p>
                 <p className="text-xs text-gray-400">Pedal</p>
               </div>
             </div>
             <div className="text-right">
               <p className="text-sm font-bold text-white">{activity.km} km</p>
               <p className="text-xs text-gray-400 flex items-center justify-end gap-1">
                 <Timer size={10} /> {activity.tempo} min
               </p>
             </div>
          </div>
        ))}
      </section>
    </div>
  )
}
