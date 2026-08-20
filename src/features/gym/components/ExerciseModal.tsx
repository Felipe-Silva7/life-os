import React, { useState, useEffect } from 'react'
import { X, Plus, Save } from 'lucide-react'
import {
  MUSCLE_GROUPS,
  type GymExercise,
  type GymExerciseInsert
} from '../../../services/gymService'
import { useAddExercise, useUpdateExercise } from '../hooks/useGym'
import { useAuth } from '../../../context/AuthContext'

interface ExerciseModalProps {
  workoutPlanId: string
  exercise?: GymExercise | null
  onClose: () => void
}

export function ExerciseModal({ workoutPlanId, exercise, onClose }: ExerciseModalProps) {
  const { user } = useAuth()
  const addExercise = useAddExercise()
  const updateExercise = useUpdateExercise()

  const [nome, setNome] = useState(exercise?.nome || '')
  const [grupoMuscular, setGrupoMuscular] = useState(exercise?.grupo_muscular || 'Peito')
  const [series, setSeries] = useState(exercise?.series ? String(exercise.series) : '4')
  const [repeticoes, setRepeticoes] = useState(exercise?.repeticoes || '10-12')
  const [cargaPadrao, setCargaPadrao] = useState(exercise?.carga_padrao !== undefined ? String(exercise.carga_padrao) : '20')
  const [descansoSegundos, setDescansoSegundos] = useState(exercise?.descanso_segundos ? String(exercise.descanso_segundos) : '60')
  const [observacoes, setObservacoes] = useState(exercise?.observacoes || '')

  useEffect(() => {
    if (exercise) {
      setNome(exercise.nome)
      setGrupoMuscular(exercise.grupo_muscular)
      setSeries(String(exercise.series))
      setRepeticoes(exercise.repeticoes || '10-12')
      setCargaPadrao(String(exercise.carga_padrao || 0))
      setDescansoSegundos(String(exercise.descanso_segundos || 60))
      setObservacoes(exercise.observacoes || '')
    }
  }, [exercise])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user || !nome) return

    const numSeries = Number(series) || 4
    const numCarga = Number(cargaPadrao.replace(',', '.')) || 0
    const numDescanso = Number(descansoSegundos) || 60

    if (exercise) {
      await updateExercise.mutateAsync({
        id: exercise.id,
        workoutPlanId,
        updates: {
          nome,
          grupo_muscular: grupoMuscular,
          series: numSeries,
          repeticoes,
          carga_padrao: numCarga,
          descanso_segundos: numDescanso,
          observacoes
        }
      })
    } else {
      const newExercise: GymExerciseInsert = {
        workout_plan_id: workoutPlanId,
        user_id: user.id,
        nome,
        grupo_muscular: grupoMuscular,
        series: numSeries,
        repeticoes,
        carga_padrao: numCarga,
        descanso_segundos: numDescanso,
        observacoes,
        ordem: 0
      }
      await addExercise.mutateAsync(newExercise)
    }

    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-150">
      <div className="w-full max-w-md bg-surface border border-border rounded-2xl overflow-hidden shadow-2xl">
        <div className="flex justify-between items-center p-4 border-b border-border bg-background/50">
          <h2 className="text-lg font-bold text-white">
            {exercise ? 'Editar Exercício' : 'Novo Exercício'}
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full transition-colors">
            <X size={18} className="text-gray-400" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4 max-h-[85vh] overflow-y-auto">
          <div>
            <label className="block text-xs text-gray-400 mb-1">Nome do Exercício</label>
            <input
              value={nome}
              onChange={e => setNome(e.target.value)}
              className="w-full bg-background border border-border rounded-xl p-3 text-white font-semibold focus:border-primary outline-none"
              placeholder="Ex: Supino Reto com Barra, Puxada Alta"
              required
              autoFocus
            />
          </div>

          <div>
            <label className="block text-xs text-gray-400 mb-1">Grupo Muscular</label>
            <select
              value={grupoMuscular}
              onChange={e => setGrupoMuscular(e.target.value)}
              className="w-full bg-background border border-border rounded-xl p-2.5 text-sm text-white focus:border-primary outline-none"
            >
              {MUSCLE_GROUPS.map(g => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-gray-400 mb-1">Séries Alvo</label>
              <input
                type="number"
                min="1"
                max="20"
                value={series}
                onChange={e => setSeries(e.target.value)}
                className="w-full bg-background border border-border rounded-xl p-2.5 text-sm text-white focus:border-primary outline-none"
                required
              />
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1">Repetições</label>
              <input
                value={repeticoes}
                onChange={e => setRepeticoes(e.target.value)}
                className="w-full bg-background border border-border rounded-xl p-2.5 text-sm text-white focus:border-primary outline-none"
                placeholder="Ex: 8-12, 15, Falha"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-gray-400 mb-1">Carga Atual (kg)</label>
              <input
                type="number"
                step="0.5"
                value={cargaPadrao}
                onChange={e => setCargaPadrao(e.target.value)}
                className="w-full bg-background border border-border rounded-xl p-2.5 text-sm text-white focus:border-primary outline-none"
                placeholder="0"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1">Descanso (segundos)</label>
              <input
                type="number"
                step="5"
                value={descansoSegundos}
                onChange={e => setDescansoSegundos(e.target.value)}
                className="w-full bg-background border border-border rounded-xl p-2.5 text-sm text-white focus:border-primary outline-none"
                placeholder="60"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-gray-400 mb-1">Observações Técnicas (Opcional)</label>
            <textarea
              value={observacoes}
              onChange={e => setObservacoes(e.target.value)}
              rows={2}
              className="w-full bg-background border border-border rounded-xl p-2.5 text-sm text-white focus:border-primary outline-none resize-none"
              placeholder="Ex: Pegada pronada, 3s na fase excêntrica, drop-set na última."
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
              disabled={addExercise.isPending || updateExercise.isPending}
              className="flex-1 py-3 bg-primary text-white rounded-xl text-sm font-semibold hover:bg-primaryHover transition-colors flex items-center justify-center gap-2 shadow-lg shadow-primary/25"
            >
              {exercise ? <Save size={16} /> : <Plus size={16} />}
              {exercise ? 'Salvar Alterações' : 'Adicionar Exercício'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
