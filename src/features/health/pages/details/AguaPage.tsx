import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Droplets, Plus, Minus, RotateCcw } from 'lucide-react'
import { useHealthHabits, useUpdateHabit } from '../../hooks/useHealth'
import { useAuth } from '../../../../context/AuthContext'
import { getTodayDateString } from '../../../../utils/dateUtils'

export function AguaPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const today = getTodayDateString()
  
  const { data: habits, isLoading } = useHealthHabits(today)
  const updateHabit = useUpdateHabit()

  const currentWater = Number(habits?.agua_litros) || 0
  const metaLitros = 3.0
  const percentual = Math.min(100, Math.round((currentWater / metaLitros) * 100))

  const handleUpdateWater = async (delta: number) => {
    if (!user) return

    const current = habits || { user_id: user.id, data: today }
    const novoValor = Math.max(0, Number((currentWater + delta).toFixed(1)))

    updateHabit.mutate({
      ...current,
      user_id: user.id,
      data: today,
      agua_litros: novoValor
    })
  }

  const handleReset = async () => {
    if (!user) return
    const current = habits || { user_id: user.id, data: today }
    updateHabit.mutate({
      ...current,
      user_id: user.id,
      data: today,
      agua_litros: 0
    })
  }

  if (isLoading) return <div className="p-4 text-white text-xs">Carregando...</div>

  return (
    <div className="space-y-6 pb-24 text-white">
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => navigate(-1)}
            className="w-10 h-10 rounded-full bg-surface border border-border flex items-center justify-center hover:bg-surface/80"
          >
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-xl font-bold">Hidratação & Água</h1>
            <p className="text-sm text-gray-400">Meta: {metaLitros} Litros / dia</p>
          </div>
        </div>

        <button
          onClick={handleReset}
          className="p-2 text-gray-500 hover:text-gray-300 transition-colors"
          title="Zerar dia"
        >
          <RotateCcw size={18} />
        </button>
      </header>

      {/* Main Glass Water Container Display */}
      <div className="glass-card p-8 rounded-3xl flex flex-col items-center justify-center space-y-5 relative overflow-hidden">
        <div className="relative w-48 h-64 rounded-3xl border-4 border-blue-500/30 overflow-hidden bg-background/50 flex flex-col justify-end p-2 shadow-2xl">
          {/* Liquid level */}
          <div
            className="w-full bg-gradient-to-t from-blue-600 to-cyan-400 rounded-2xl transition-all duration-700 relative flex items-center justify-center shadow-lg shadow-blue-500/50"
            style={{ height: `${percentual}%` }}
          >
            <Droplets size={32} className="text-white/40 absolute top-4 animate-bounce" />
          </div>

          <div className="absolute inset-0 flex flex-col items-center justify-center z-10 pointer-events-none">
            <span className="text-4xl font-extrabold text-white drop-shadow-md">
              {currentWater.toFixed(1)} L
            </span>
            <span className="text-xs font-semibold text-blue-200 drop-shadow">
              {percentual}% da meta
            </span>
          </div>
        </div>

        {/* Quick Add Buttons */}
        <div className="grid grid-cols-3 gap-2.5 w-full max-w-sm">
          <button
            onClick={() => handleUpdateWater(0.25)}
            className="py-3 bg-surface hover:bg-surface/80 border border-blue-500/30 rounded-2xl text-xs font-bold text-blue-400 flex flex-col items-center gap-1 transition-colors"
          >
            <Plus size={16} />
            + 250 ml
          </button>
          <button
            onClick={() => handleUpdateWater(0.5)}
            className="py-3 bg-blue-500 hover:bg-blue-600 rounded-2xl text-xs font-bold text-white flex flex-col items-center gap-1 shadow-lg shadow-blue-500/30 transition-colors"
          >
            <Plus size={16} />
            + 500 ml
          </button>
          <button
            onClick={() => handleUpdateWater(1.0)}
            className="py-3 bg-cyan-500 hover:bg-cyan-600 rounded-2xl text-xs font-bold text-white flex flex-col items-center gap-1 shadow-lg shadow-cyan-500/30 transition-colors"
          >
            <Plus size={16} />
            + 1.0 L
          </button>
        </div>

        {/* Subtraction if misclicked */}
        <button
          onClick={() => handleUpdateWater(-0.25)}
          className="text-xs text-gray-500 hover:text-gray-300 flex items-center gap-1"
        >
          <Minus size={13} /> Desfazer 250ml
        </button>
      </div>
    </div>
  )
}
