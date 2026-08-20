import React, { useState, useEffect } from 'react'
import { X, Plus, Save } from 'lucide-react'
import type { WorkoutPlan, WorkoutPlanInsert } from '../../../services/gymService'
import { useCreateWorkoutPlan, useUpdateWorkoutPlan } from '../hooks/useGym'
import { useAuth } from '../../../context/AuthContext'

interface WorkoutPlanModalProps {
  plan?: WorkoutPlan | null
  onClose: () => void
}

export function WorkoutPlanModal({ plan, onClose }: WorkoutPlanModalProps) {
  const { user } = useAuth()
  const createPlan = useCreateWorkoutPlan()
  const updatePlan = useUpdateWorkoutPlan()

  const [nome, setNome] = useState(plan?.nome || '')
  const [descricao, setDescricao] = useState(plan?.descricao || '')
  const [diaSemana, setDiaSemana] = useState(plan?.dia_semana || 'Segunda-feira')

  useEffect(() => {
    if (plan) {
      setNome(plan.nome)
      setDescricao(plan.descricao || '')
      setDiaSemana(plan.dia_semana || 'Segunda-feira')
    }
  }, [plan])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user || !nome) return

    if (plan) {
      await updatePlan.mutateAsync({
        id: plan.id,
        updates: {
          nome,
          descricao,
          dia_semana: diaSemana
        }
      })
    } else {
      const newPlan: WorkoutPlanInsert = {
        user_id: user.id,
        nome,
        descricao,
        dia_semana: diaSemana,
        ativo: true
      }
      await createPlan.mutateAsync(newPlan)
    }

    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-150">
      <div className="w-full max-w-md bg-surface border border-border rounded-2xl overflow-hidden shadow-2xl">
        <div className="flex justify-between items-center p-4 border-b border-border bg-background/50">
          <h2 className="text-lg font-bold text-white">
            {plan ? 'Editar Ficha de Treino' : 'Nova Ficha de Treino'}
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full transition-colors">
            <X size={18} className="text-gray-400" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          <div>
            <label className="block text-xs text-gray-400 mb-1">Nome da Divisão / Ficha</label>
            <input
              value={nome}
              onChange={e => setNome(e.target.value)}
              className="w-full bg-background border border-border rounded-xl p-3 text-white font-semibold focus:border-primary outline-none"
              placeholder="Ex: Treino A - Peito & Tríceps"
              required
              autoFocus
            />
          </div>

          <div>
            <label className="block text-xs text-gray-400 mb-1">Dia da Semana Sugerido</label>
            <select
              value={diaSemana}
              onChange={e => setDiaSemana(e.target.value)}
              className="w-full bg-background border border-border rounded-xl p-2.5 text-sm text-white focus:border-primary outline-none"
            >
              <option value="Segunda-feira">Segunda-feira</option>
              <option value="Terça-feira">Terça-feira</option>
              <option value="Quarta-feira">Quarta-feira</option>
              <option value="Quinta-feira">Quinta-feira</option>
              <option value="Sexta-feira">Sexta-feira</option>
              <option value="Sábado">Sábado</option>
              <option value="Domingo">Domingo</option>
              <option value="Flexível">Rotina Flexível</option>
            </select>
          </div>

          <div>
            <label className="block text-xs text-gray-400 mb-1">Descrição / Foco do Treino</label>
            <textarea
              value={descricao}
              onChange={e => setDescricao(e.target.value)}
              rows={3}
              className="w-full bg-background border border-border rounded-xl p-2.5 text-sm text-white focus:border-primary outline-none resize-none"
              placeholder="Ex: Ênfase em peitoral superior e tríceps corda, drop-set no final."
            />
          </div>

          <div className="pt-2 flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3 text-gray-400 hover:bg-white/5 rounded-xl text-sm font-medium transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={createPlan.isPending || updatePlan.isPending}
              className="flex-1 py-3 bg-primary text-white rounded-xl text-sm font-semibold hover:bg-primaryHover transition-colors flex items-center justify-center gap-2 shadow-lg shadow-primary/25"
            >
              {plan ? <Save size={16} /> : <Plus size={16} />}
              {plan ? 'Salvar Alterações' : 'Criar Ficha'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
