import { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Search, Dumbbell, Info, X, ChevronRight, BookOpen } from 'lucide-react'
import {
  exerciseDatasetService,
  MUSCLE_GROUPS_FILTER,
  EQUIPMENT_FILTER,
  type ExerciseDatasetItem
} from '../../../services/exerciseDatasetService'

export function ExerciseCatalog() {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [selectedMuscle, setSelectedMuscle] = useState('todos')
  const [selectedEquipment, setSelectedEquipment] = useState('todos')
  const [selectedExercise, setSelectedExercise] = useState<ExerciseDatasetItem | null>(null)

  const exercises = useMemo(() => {
    return exerciseDatasetService.getExercises(search, selectedMuscle, selectedEquipment)
  }, [search, selectedMuscle, selectedEquipment])

  return (
    <div className="space-y-6 pb-24 text-white">
      {/* Header */}
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate(-1)}
            className="w-10 h-10 rounded-full bg-surface border border-border flex items-center justify-center hover:bg-surface/80 transition-colors"
          >
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-xl font-bold">Catálogo de Exercícios</h1>
            <p className="text-xs text-gray-400">Guia de execução e biomecânica</p>
          </div>
        </div>

        <button
          onClick={() => navigate('/gym')}
          className="px-3 py-1.5 bg-primary/10 text-primary border border-primary/20 rounded-xl text-xs font-bold hover:bg-primary/20 transition-colors"
        >
          Minhas Fichas
        </button>
      </header>

      {/* Search and Filters */}
      <div className="space-y-3">
        <div className="relative">
          <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Buscar por exercício, músculo ou equipamento..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full bg-surface border border-border rounded-2xl pl-11 pr-4 py-3 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:border-primary"
          />
        </div>

        {/* Muscle group badges */}
        <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none">
          {MUSCLE_GROUPS_FILTER.map(m => (
            <button
              key={m.id}
              onClick={() => setSelectedMuscle(m.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 ${
                selectedMuscle === m.id
                  ? 'bg-primary text-white shadow-lg shadow-primary/25'
                  : 'bg-surface text-gray-400 hover:text-white border border-border'
              }`}
            >
              <span>{m.icon}</span>
              <span>{m.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Exercise Grid */}
      <div className="space-y-3">
        <div className="flex justify-between items-center px-1">
          <span className="text-xs text-gray-400">
            Mostrando <strong>{exercises.length}</strong> exercícios
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {exercises.map(ex => (
            <div
              key={ex.id}
              onClick={() => setSelectedExercise(ex)}
              className="glass-card p-4 rounded-2xl flex items-center justify-between cursor-pointer hover:border-primary/50 transition-all group"
            >
              <div className="space-y-1.5 pr-2">
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-sm text-white group-hover:text-primary transition-colors">
                    {ex.name_pt}
                  </h3>
                </div>
                <p className="text-[11px] text-gray-400 italic">{ex.name}</p>
                <div className="flex items-center gap-2 text-[11px] pt-1">
                  <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 font-medium">
                    🎯 {ex.target_muscle_pt}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-white/5 text-gray-300 font-medium">
                    ⚙️ {ex.equipment_pt}
                  </span>
                </div>
              </div>

              <div className="w-8 h-8 rounded-full bg-surface border border-border flex items-center justify-center text-gray-400 group-hover:text-white group-hover:bg-primary transition-all shrink-0">
                <ChevronRight size={16} />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Detailed Inspection Modal */}
      {selectedExercise && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
          <div className="bg-surface border border-border w-full max-w-lg rounded-3xl p-6 shadow-2xl space-y-5 max-h-[90dvh] overflow-y-auto">
            <div className="flex justify-between items-start">
              <div>
                <span className="text-[10px] uppercase font-bold text-emerald-400 tracking-wider">
                  Detalhes do Exercício
                </span>
                <h2 className="text-xl font-bold text-white">{selectedExercise.name_pt}</h2>
                <p className="text-xs text-gray-400 italic">{selectedExercise.name}</p>
              </div>
              <button
                onClick={() => setSelectedExercise(null)}
                className="p-2 text-gray-400 hover:text-white rounded-full bg-background/50 hover:bg-background transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="glass-card p-3 rounded-2xl space-y-1">
                <span className="text-[10px] text-gray-400 uppercase font-semibold">Músculo Principal</span>
                <p className="font-bold text-emerald-400 text-sm">{selectedExercise.target_muscle_pt}</p>
              </div>
              <div className="glass-card p-3 rounded-2xl space-y-1">
                <span className="text-[10px] text-gray-400 uppercase font-semibold">Equipamento</span>
                <p className="font-bold text-white text-sm">{selectedExercise.equipment_pt}</p>
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-xs font-bold text-gray-300 uppercase tracking-wider">
                Como Executar Corretamente:
              </h3>
              <ol className="space-y-2.5 text-xs text-gray-200 list-decimal list-inside bg-background/50 p-4 rounded-2xl border border-border leading-relaxed">
                {selectedExercise.instruction_steps_pt.map((step, idx) => (
                  <li key={idx}>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </div>

            <button
              onClick={() => {
                navigate('/gym')
              }}
              className="w-full py-3 bg-primary hover:bg-primaryHover text-white font-bold text-sm rounded-2xl shadow-lg shadow-primary/25 transition-all"
            >
              Ir para Minhas Fichas de Treino
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
