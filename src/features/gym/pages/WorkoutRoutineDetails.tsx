import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  Plus,
  Dumbbell,
  Play,
  Edit2,
  Trash2,
  TrendingUp,
  Clock,
  Printer,
  BookOpen,
  X
} from 'lucide-react'
import {
  useWorkoutPlan,
  useDeleteExercise
} from '../hooks/useGym'
import { ExerciseModal } from '../components/ExerciseModal'
import { ExerciseCatalogModal } from '../components/ExerciseCatalogModal'
import { ExerciseProgressChart } from '../components/ExerciseProgressChart'
import { LiveWorkoutModal } from '../components/LiveWorkoutModal'
import { PrintWorkoutSheet } from '../components/PrintWorkoutSheet'
import { triggerPrint } from '../../../utils/printUtils'
import {
  exerciseDatasetService,
  type ExerciseDatasetItem
} from '../../../services/exerciseDatasetService'
import type { GymExercise } from '../../../services/gymService'

export function WorkoutRoutineDetails() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { data: plan, isLoading } = useWorkoutPlan(id || '')
  const deleteExercise = useDeleteExercise()

  const [isExerciseModalOpen, setIsExerciseModalOpen] = useState(false)
  const [isCatalogModalOpen, setIsCatalogModalOpen] = useState(false)
  const [selectedCatalogExercise, setSelectedCatalogExercise] = useState<ExerciseDatasetItem | null>(null)
  const [editingExercise, setEditingExercise] = useState<GymExercise | null>(null)
  const [selectedExerciseForChart, setSelectedExerciseForChart] = useState<string | null>(null)
  const [isLiveWorkoutOpen, setIsLiveWorkoutOpen] = useState(false)
  const [previewGifExercise, setPreviewGifExercise] = useState<ExerciseDatasetItem | null>(null)

  if (isLoading) {
    return <div className="p-8 text-center text-xs text-gray-500">Carregando ficha de treino...</div>
  }

  if (!plan) {
    return (
      <div className="p-8 text-center space-y-3">
        <p className="text-gray-400">Ficha não encontrada.</p>
        <button onClick={() => navigate('/gym')} className="text-primary text-sm hover:underline">
          Voltar para Academia
        </button>
      </div>
    )
  }

  const handleDelete = async (exerciseId: string) => {
    if (confirm('Tem certeza que deseja excluir este exercício?')) {
      await deleteExercise.mutateAsync({ id: exerciseId, workoutPlanId: plan.id })
    }
  }

  const handlePrint = () => {
    triggerPrint(`LifeOS - Ficha de Treino - ${plan.nome}`)
  }

  const handleSelectFromCatalog = (catEx: ExerciseDatasetItem) => {
    setSelectedCatalogExercise(catEx)
    setEditingExercise(null)
    setIsCatalogModalOpen(false)
    setIsExerciseModalOpen(true)
  }

  return (
    <>
      <div className="space-y-6 pb-24">
        {/* Top Navigation */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate('/gym')}
              className="w-10 h-10 rounded-full bg-surface border border-border flex items-center justify-center hover:bg-surface/80 text-gray-300 transition-colors"
            >
              <ArrowLeft size={18} />
            </button>
            <div>
              <h1 className="text-xl font-bold text-white">{plan.nome}</h1>
              <p className="text-xs text-gray-400">{plan.dia_semana || 'Ficha personalizada'}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="px-3 py-2 bg-surface hover:bg-surface/80 border border-border rounded-xl text-xs font-semibold text-gray-300 flex items-center gap-1.5 transition-colors"
              title="Imprimir ou Salvar PDF"
            >
              <Printer size={15} /> Imprimir / PDF
            </button>
            <button
              onClick={() => setIsLiveWorkoutOpen(true)}
              disabled={!plan.gym_exercises || plan.gym_exercises.length === 0}
              className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-lg shadow-emerald-500/25 transition-all"
            >
              <Play size={14} fill="currentColor" /> Iniciar Treino
            </button>
          </div>
        </header>

        {plan.descricao && (
          <div className="glass-card p-4 rounded-2xl text-xs text-gray-300">
            <span className="font-semibold text-white block mb-1">Foco da Rotina:</span>
            {plan.descricao}
          </div>
        )}

        {/* Header dos Exercícios */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-white">Exercícios Cadastrados</h2>
            <p className="text-xs text-gray-400">{plan.gym_exercises?.length || 0} exercícios na rotina</p>
          </div>
          
          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsCatalogModalOpen(true)}
              className="px-3 py-1.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 rounded-xl text-xs font-semibold hover:bg-emerald-500/20 flex items-center gap-1.5 transition-colors"
            >
              <BookOpen size={14} /> Explorar Catálogo
            </button>
            <button
              onClick={() => {
                setEditingExercise(null)
                setSelectedCatalogExercise(null)
                setIsExerciseModalOpen(true)
              }}
              className="px-3 py-1.5 bg-primary text-white rounded-xl text-xs font-semibold hover:bg-primaryHover transition-colors flex items-center gap-1.5 shadow-md shadow-primary/20"
            >
              <Plus size={14} /> Novo Exercício
            </button>
          </div>
        </div>

        {/* Lista de Exercícios */}
        <div className="space-y-3">
          {plan.gym_exercises?.length === 0 ? (
            <div className="glass-card p-8 text-center text-xs text-gray-500 space-y-3 rounded-2xl">
              <p>Nenhum exercício cadastrado nesta ficha ainda.</p>
              <div className="flex justify-center gap-2">
                <button
                  onClick={() => setIsCatalogModalOpen(true)}
                  className="px-3 py-2 bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 rounded-xl font-semibold flex items-center gap-1"
                >
                  <BookOpen size={14} /> Escolher do Catálogo
                </button>
                <button
                  onClick={() => {
                    setEditingExercise(null)
                    setSelectedCatalogExercise(null)
                    setIsExerciseModalOpen(true)
                  }}
                  className="px-3 py-2 bg-primary text-white rounded-xl font-semibold flex items-center gap-1"
                >
                  <Plus size={14} /> Criar Manual
                </button>
              </div>
            </div>
          ) : (
            plan.gym_exercises?.map((ex, index) => {
              const matchedItem = exerciseDatasetService.findExerciseByName(ex.nome)

              return (
                <div key={ex.id || index} className="glass-card p-4 space-y-3 rounded-2xl group">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      {/* GIF animation thumbnail if matched, or index badge */}
                      {matchedItem ? (
                        <div
                          onClick={() => setPreviewGifExercise(matchedItem)}
                          className="w-12 h-12 rounded-xl overflow-hidden bg-black/60 border border-emerald-500/30 cursor-pointer relative hover:border-emerald-400 transition-all shrink-0"
                          title="Clique para ver animação de execução"
                        >
                          <img
                            src={matchedItem.gif_url || matchedItem.image_url}
                            alt={ex.nome}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      ) : (
                        <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold text-sm shrink-0">
                          {index + 1}
                        </div>
                      )}

                      <div>
                        <h3 className="font-bold text-sm text-white">{ex.nome}</h3>
                        <span className="text-[11px] text-gray-400 bg-white/5 px-2 py-0.5 rounded-md">
                          {ex.grupo_muscular}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      {matchedItem && (
                        <button
                          onClick={() => setPreviewGifExercise(matchedItem)}
                          className="p-1.5 rounded-lg text-xs flex items-center gap-1 text-emerald-400 hover:bg-emerald-500/10 transition-colors"
                          title="Ver animação"
                        >
                          <Play size={14} />
                        </button>
                      )}
                      <button
                        onClick={() => setSelectedExerciseForChart(selectedExerciseForChart === ex.nome ? null : ex.nome)}
                        className={`p-1.5 rounded-lg text-xs flex items-center gap-1 transition-colors ${
                          selectedExerciseForChart === ex.nome
                            ? 'bg-primary text-white'
                            : 'text-gray-400 hover:text-white hover:bg-white/5'
                        }`}
                        title="Ver histórico de evolução"
                      >
                        <TrendingUp size={14} />
                      </button>
                      <button
                        onClick={() => {
                          setEditingExercise(ex)
                          setSelectedCatalogExercise(null)
                          setIsExerciseModalOpen(true)
                        }}
                        className="p-1.5 text-gray-400 hover:text-white transition-colors"
                        title="Editar"
                      >
                        <Edit2 size={14} />
                      </button>
                      <button
                        onClick={() => handleDelete(ex.id)}
                        className="p-1.5 text-gray-400 hover:text-rose-400 transition-colors"
                        title="Excluir"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  {/* Informações da Série & Carga */}
                  <div className="grid grid-cols-3 gap-2 pt-1 border-t border-border/40 text-center">
                    <div className="bg-background/60 p-2 rounded-xl">
                      <span className="text-[10px] text-gray-500 uppercase font-medium">Séries x Reps</span>
                      <p className="text-xs font-bold text-white">{ex.series}x {ex.repeticoes}</p>
                    </div>
                    <div className="bg-background/60 p-2 rounded-xl">
                      <span className="text-[10px] text-gray-500 uppercase font-medium">Carga Atual</span>
                      <p className="text-xs font-bold text-emerald-400">{ex.carga_padrao || 0} kg</p>
                    </div>
                    <div className="bg-background/60 p-2 rounded-xl">
                      <span className="text-[10px] text-gray-500 uppercase font-medium">Descanso</span>
                      <p className="text-xs font-bold text-white">{ex.descanso_segundos || 60}s</p>
                    </div>
                  </div>

                  {ex.observacoes && (
                    <p className="text-[11px] text-gray-400 italic bg-white/5 p-2 rounded-xl">
                      💡 {ex.observacoes}
                    </p>
                  )}

                  {/* Gráfico de Evolução inline se clicado */}
                  {selectedExerciseForChart === ex.nome && (
                    <div className="pt-2 animate-in fade-in">
                      <ExerciseProgressChart exerciseName={ex.nome} />
                    </div>
                  )}
                </div>
              )
            })
          )}
        </div>

        {/* Modal de Prévia Rápida do GIF de Execução */}
        {previewGifExercise && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
            <div className="bg-surface border border-border w-full max-w-sm rounded-3xl p-5 shadow-2xl space-y-4 text-center">
              <div className="flex justify-between items-center">
                <h3 className="text-base font-bold text-white">{previewGifExercise.name_pt}</h3>
                <button
                  onClick={() => setPreviewGifExercise(null)}
                  className="p-1.5 text-gray-400 hover:text-white rounded-full bg-background"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="bg-black/60 p-2 rounded-2xl border border-white/10 flex justify-center">
                <img
                  src={previewGifExercise.gif_url}
                  alt={previewGifExercise.name_pt}
                  className="max-h-60 rounded-xl object-contain"
                />
              </div>

              <p className="text-xs text-gray-300 italic">
                🎯 {previewGifExercise.target_muscle_pt} • ⚙️ {previewGifExercise.equipment_pt}
              </p>

              <button
                onClick={() => setPreviewGifExercise(null)}
                className="w-full py-2.5 bg-primary hover:bg-primaryHover text-white text-xs font-bold rounded-xl"
              >
                Fechar
              </button>
            </div>
          </div>
        )}

        {/* Exercise Modal */}
        {isExerciseModalOpen && (
          <ExerciseModal
            workoutPlanId={plan.id}
            exercise={editingExercise}
            initialCatalogExercise={selectedCatalogExercise}
            onClose={() => {
              setIsExerciseModalOpen(false)
              setEditingExercise(null)
              setSelectedCatalogExercise(null)
            }}
          />
        )}

        {/* Exercise Catalog Modal */}
        {isCatalogModalOpen && (
          <ExerciseCatalogModal
            onSelectExercise={handleSelectFromCatalog}
            onClose={() => setIsCatalogModalOpen(false)}
          />
        )}

        {/* Live Workout Modal */}
        {isLiveWorkoutOpen && (
          <LiveWorkoutModal
            plan={plan}
            onClose={() => setIsLiveWorkoutOpen(false)}
          />
        )}
      </div>

      {/* Sheet Impressa renderizada apenas no modo print */}
      <PrintWorkoutSheet plan={plan} />
    </>
  )
}
