import { useState, useMemo } from 'react'
import { X, Search, Dumbbell, Plus, Info, Check, Filter } from 'lucide-react'
import {
  exerciseDatasetService,
  MUSCLE_GROUPS_FILTER,
  EQUIPMENT_FILTER,
  type ExerciseDatasetItem
} from '../../../services/exerciseDatasetService'

interface ExerciseCatalogModalProps {
  onSelectExercise: (exercise: ExerciseDatasetItem) => void
  onClose: () => void
}

export function ExerciseCatalogModal({ onSelectExercise, onClose }: ExerciseCatalogModalProps) {
  const [search, setSearch] = useState('')
  const [selectedMuscle, setSelectedMuscle] = useState('todos')
  const [selectedEquipment, setSelectedEquipment] = useState('todos')
  const [inspectingExercise, setInspectingExercise] = useState<ExerciseDatasetItem | null>(null)

  const exercises = useMemo(() => {
    return exerciseDatasetService.getExercises(search, selectedMuscle, selectedEquipment)
  }, [search, selectedMuscle, selectedEquipment])

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
      <div className="bg-surface border border-border w-full max-w-2xl rounded-3xl shadow-2xl flex flex-col max-h-[90dvh] overflow-hidden">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-border bg-background/50 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-emerald-500/20 text-emerald-400">
              <Dumbbell size={20} />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-white">Catálogo de Exercícios</h2>
              <p className="text-xs text-gray-400">Selecione para adicionar à sua ficha</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-gray-400 hover:text-white hover:bg-white/10 rounded-full transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Search & Filter Controls */}
        <div className="p-4 border-b border-border space-y-3 bg-surface shrink-0">
          {/* Search bar */}
          <div className="relative">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Buscar por nome (ex: Supino, Agachamento, Rosca, Puxada...)"
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full bg-background border border-border rounded-xl pl-10 pr-4 py-2.5 text-xs sm:text-sm text-white placeholder:text-gray-500 focus:outline-none focus:border-primary"
              autoFocus
            />
          </div>

          {/* Muscle Group Chips */}
          <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
            {MUSCLE_GROUPS_FILTER.map(m => (
              <button
                key={m.id}
                type="button"
                onClick={() => setSelectedMuscle(m.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 ${
                  selectedMuscle === m.id
                    ? 'bg-primary text-white shadow-md shadow-primary/20'
                    : 'bg-background text-gray-400 hover:text-white border border-border'
                }`}
              >
                <span>{m.icon}</span>
                <span>{m.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Exercise List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {exercises.length === 0 ? (
            <div className="text-center py-12 text-xs text-gray-500">
              Nenhum exercício encontrado com esses filtros. Tente buscar outro termo!
            </div>
          ) : (
            exercises.map(ex => (
              <div
                key={ex.id}
                className="glass-card p-3.5 rounded-2xl flex items-center justify-between group hover:border-primary/50 transition-colors"
              >
                <div className="space-y-1 pr-3">
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-sm text-white">{ex.name_pt}</h3>
                    <span className="text-[10px] text-gray-400 font-mono italic">({ex.name})</span>
                  </div>
                  <div className="flex items-center gap-2 text-[11px] text-gray-400 flex-wrap">
                    <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 font-medium">
                      🎯 {ex.target_muscle_pt}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-white/5 text-gray-300 font-medium">
                      ⚙️ {ex.equipment_pt}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setInspectingExercise(ex)}
                    className="p-2 text-gray-400 hover:text-white hover:bg-white/10 rounded-xl transition-colors"
                    title="Ver Instruções"
                  >
                    <Info size={16} />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectExercise(ex)
                      onClose()
                    }}
                    className="px-3.5 py-2 bg-primary hover:bg-primaryHover text-white font-bold text-xs rounded-xl flex items-center gap-1.5 shadow-md shadow-primary/20 transition-all"
                  >
                    <Plus size={14} /> Selecionar
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Modal Detalhes/Instruções do Exercício selecionado */}
        {inspectingExercise && (
          <div className="absolute inset-0 z-20 bg-background/95 backdrop-blur-md p-6 flex flex-col justify-between animate-in zoom-in-95">
            <div className="space-y-4 overflow-y-auto pr-1">
              <div className="flex justify-between items-start">
                <div>
                  <span className="text-[10px] uppercase font-bold text-emerald-400 tracking-wider">
                    Instruções de Execução
                  </span>
                  <h3 className="text-lg font-bold text-white">{inspectingExercise.name_pt}</h3>
                  <p className="text-xs text-gray-400 italic">{inspectingExercise.name}</p>
                </div>
                <button
                  onClick={() => setInspectingExercise(null)}
                  className="p-1.5 text-gray-400 hover:text-white rounded-full bg-surface"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="glass-card p-3 rounded-xl">
                  <span className="text-gray-400 block text-[10px] uppercase">Músculo Alvo</span>
                  <span className="font-bold text-emerald-400">{inspectingExercise.target_muscle_pt}</span>
                </div>
                <div className="glass-card p-3 rounded-xl">
                  <span className="text-gray-400 block text-[10px] uppercase">Equipamento</span>
                  <span className="font-bold text-white">{inspectingExercise.equipment_pt}</span>
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="text-xs font-bold text-gray-300 uppercase tracking-wider">Passo a Passo:</h4>
                <ol className="space-y-2 text-xs text-gray-300 list-decimal list-inside bg-surface/50 p-3.5 rounded-2xl border border-border">
                  {inspectingExercise.instruction_steps_pt.map((step, idx) => (
                    <li key={idx} className="leading-relaxed">
                      <span className="text-gray-200">{step}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>

            <div className="pt-4 flex gap-3 border-t border-border">
              <button
                type="button"
                onClick={() => setInspectingExercise(null)}
                className="flex-1 py-3 bg-surface border border-border rounded-xl text-xs font-semibold text-gray-300"
              >
                Voltar
              </button>
              <button
                type="button"
                onClick={() => {
                  onSelectExercise(inspectingExercise)
                  onClose()
                }}
                className="flex-1 py-3 bg-primary hover:bg-primaryHover rounded-xl text-xs font-bold text-white shadow-lg shadow-primary/30 flex items-center justify-center gap-1.5"
              >
                <Plus size={16} /> Adicionar este Exercício
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
