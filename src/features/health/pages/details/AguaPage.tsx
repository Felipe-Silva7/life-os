import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Droplets, Plus, Minus, RotateCcw } from 'lucide-react'
import { useHealthHabits, useUpdateHabit } from '../../hooks/useHealth'

export function AguaPage() {
  const navigate = useNavigate()
  const today = new Date().toISOString().split('T')[0]
  
  const { data: habits, isLoading } = useHealthHabits(today)
  const updateHabit = useUpdateHabit()

  const metaLitros = 3.0
  const aguaAtual = habits?.agua_litros || 0
  const percentual = Math.min(100, Math.round((aguaAtual / metaLitros) * 100))

  const handleUpdateAgua = async (novoValor: number) => {
    const { data: { user } } = await import('../../../../lib/supabaseClient').then(m => m.supabase.auth.getUser())
    if (!user) return

    const current = habits || { user_id: user.id, data: today }
    const valorValido = Math.max(0, Number(novoValor.toFixed(1)))

    updateHabit.mutate({
      ...current,
      user_id: user.id,
      data: today,
      agua_litros: valorValido
    })
  }

  if (isLoading) return <div className="p-4 text-xs text-gray-500">Carregando...</div>

  return (
    <div className="space-y-6 pb-24">
      <header className="flex items-center gap-4">
        <button 
          onClick={() => navigate(-1)}
          className="w-10 h-10 rounded-full bg-surface border border-border flex items-center justify-center hover:bg-surface/80"
        >
          <ArrowLeft size={20} />
        </button>
        <div>
          <h1 className="text-xl font-bold">Hidratação & Água</h1>
          <p className="text-sm text-gray-400">Meta diária: {metaLitros} Litros</p>
        </div>
      </header>

      {/* Water Progress Visual */}
      <div className="glass-card p-6 rounded-3xl text-center space-y-4">
        <div className="relative w-48 h-48 mx-auto flex items-center justify-center">
          <div className="w-48 h-48 rounded-full border-4 border-surface overflow-hidden relative shadow-2xl flex items-center justify-center bg-background/50">
            {/* Water Wave Effect Fill */}
            <div
              className="absolute bottom-0 left-0 right-0 bg-blue-500 transition-all duration-500 opacity-80"
              style={{ height: `${percentual}%` }}
            />
            <div className="relative z-10 text-center">
              <Droplets size={36} className="mx-auto text-blue-300 mb-1" />
              <span className="text-3xl font-bold text-white block">{aguaAtual} L</span>
              <span className="text-xs text-blue-200 font-semibold">{percentual}% da meta</span>
            </div>
          </div>
        </div>

        {/* Quick Add Buttons */}
        <div className="grid grid-cols-3 gap-2.5 pt-2">
          <button
            onClick={() => handleUpdateAgua(aguaAtual + 0.25)}
            className="py-3 bg-surface hover:bg-surface/80 border border-blue-500/20 rounded-2xl text-xs font-bold text-blue-400 flex flex-col items-center gap-1 transition-all"
          >
            <Plus size={14} /> +250 ml
          </button>
          <button
            onClick={() => handleUpdateAgua(aguaAtual + 0.5)}
            className="py-3 bg-blue-500 hover:bg-blue-600 rounded-2xl text-xs font-bold text-white flex flex-col items-center gap-1 shadow-lg shadow-blue-500/25 transition-all"
          >
            <Plus size={14} /> +500 ml
          </button>
          <button
            onClick={() => handleUpdateAgua(aguaAtual + 1.0)}
            className="py-3 bg-surface hover:bg-surface/80 border border-blue-500/20 rounded-2xl text-xs font-bold text-blue-400 flex flex-col items-center gap-1 transition-all"
          >
            <Plus size={14} /> +1.0 L
          </button>
        </div>

        <div className="flex justify-between items-center pt-2">
          <button
            onClick={() => handleUpdateAgua(Math.max(0, aguaAtual - 0.25))}
            className="text-xs text-gray-500 hover:text-gray-300 flex items-center gap-1"
          >
            <Minus size={13} /> Remover 250ml
          </button>
          <button
            onClick={() => handleUpdateAgua(0)}
            className="text-xs text-gray-500 hover:text-rose-400 flex items-center gap-1"
          >
            <RotateCcw size={13} /> Zerar hoje
          </button>
        </div>
      </div>
    </div>
  )
}
