import { useState } from 'react'
import {
  Dumbbell,
  Plus,
  Flame,
  Calendar,
  Activity,
  History,
  Scale,
  Play,
  TrendingUp,
  CheckCircle2,
  BookOpen
} from 'lucide-react'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { Link } from 'react-router-dom'
import { formatDateSafe } from '../../../utils/dateUtils'
import {
  useWorkoutPlans,
  useWorkoutSessions,
  useDeleteWorkoutPlan
} from '../hooks/useGym'
import { WorkoutPlanCard } from '../components/WorkoutPlanCard'
import { WorkoutPlanModal } from '../components/WorkoutPlanModal'
import { LiveWorkoutModal } from '../components/LiveWorkoutModal'
import type { WorkoutPlan, GymExercise } from '../../../services/gymService'

export function Gym() {
  const { data: plans, isLoading: isLoadingPlans } = useWorkoutPlans()
  const { data: sessions, isLoading: isLoadingSessions } = useWorkoutSessions(10)
  const deletePlan = useDeleteWorkoutPlan()

  const [activeTab, setActiveTab] = useState<'fichas' | 'historico'>('fichas')
  const [isPlanModalOpen, setIsPlanModalOpen] = useState(false)
  const [editingPlan, setEditingPlan] = useState<WorkoutPlan | null>(null)
  
  // Active live workout
  const [activeLiveWorkout, setActiveLiveWorkout] = useState<(WorkoutPlan & { gym_exercises: GymExercise[] }) | null>(null)

  const handleStartWorkout = (plan: WorkoutPlan & { gym_exercises: GymExercise[] }) => {
    setActiveLiveWorkout(plan)
  }

  const handleEditPlan = (plan: WorkoutPlan) => {
    setEditingPlan(plan)
    setIsPlanModalOpen(true)
  }

  const handleDeletePlan = async (id: string) => {
    if (confirm('Tem certeza que deseja excluir esta ficha de treino?')) {
      await deletePlan.mutateAsync(id)
    }
  }

  return (
    <div className="space-y-6 pb-24">
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            Workout & Gym OS
          </h1>
          <p className="text-sm text-gray-400">Rotinas de treino, execução ao vivo e evolução</p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Link
            to="/gym/exercises"
            className="px-3 py-2 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 border border-emerald-500/20 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors"
          >
            <BookOpen size={15} /> Catálogo
          </Link>
          <Link
            to="/gym/evolution"
            className="px-3 py-2 bg-surface hover:bg-surface/80 border border-border rounded-xl text-xs font-semibold text-gray-300 flex items-center gap-1.5 transition-colors"
          >
            <Scale size={15} /> Medidas & Peso
          </Link>
          <button
            onClick={() => {
              setEditingPlan(null)
              setIsPlanModalOpen(true)
            }}
            className="px-3.5 py-2 bg-primary text-white rounded-xl text-xs font-bold hover:bg-primaryHover transition-colors flex items-center gap-1.5 shadow-md shadow-primary/25"
          >
            <Plus size={16} /> Nova Ficha
          </button>
        </div>
      </header>

      {/* Tabs */}
      <div className="flex p-1 bg-surface rounded-xl border border-border">
        <button
          onClick={() => setActiveTab('fichas')}
          className={`flex-1 py-2 text-xs font-semibold rounded-lg flex items-center justify-center gap-2 transition-all ${
            activeTab === 'fichas'
              ? 'bg-primary text-white shadow-md'
              : 'text-gray-400 hover:text-white'
          }`}
        >
          <Dumbbell size={14} /> Minhas Fichas ({plans?.length || 0})
        </button>
        <button
          onClick={() => setActiveTab('historico')}
          className={`flex-1 py-2 text-xs font-semibold rounded-lg flex items-center justify-center gap-2 transition-all ${
            activeTab === 'historico'
              ? 'bg-primary text-white shadow-md'
              : 'text-gray-400 hover:text-white'
          }`}
        >
          <History size={14} /> Histórico de Treinos
        </button>
      </div>

      {/* TAB CONTENT: Fichas de Treino */}
      {activeTab === 'fichas' && (
        <div className="space-y-4">
          {isLoadingPlans ? (
            <div className="p-8 text-center text-xs text-gray-500">Carregando fichas de treino...</div>
          ) : plans?.length === 0 ? (
            <div className="glass-card p-8 text-center space-y-4">
              <div className="w-14 h-14 bg-surface rounded-2xl flex items-center justify-center mx-auto text-primary">
                <Dumbbell size={28} />
              </div>
              <div>
                <h3 className="font-bold text-white text-base">Nenhuma ficha criada</h3>
                <p className="text-xs text-gray-400 mt-1">
                  Monte suas divisões de treino (ex: Treino A - Peito, Treino B - Costas, etc.)
                </p>
              </div>
              <button
                onClick={() => {
                  setEditingPlan(null)
                  setIsPlanModalOpen(true)
                }}
                className="px-4 py-2 bg-primary text-white text-xs font-bold rounded-xl shadow-lg shadow-primary/25"
              >
                Criar Primeira Ficha
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {plans?.map(plan => (
                <WorkoutPlanCard
                  key={plan.id}
                  plan={plan}
                  onStartWorkout={handleStartWorkout}
                  onEdit={handleEditPlan}
                  onDelete={handleDeletePlan}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB CONTENT: Histórico de Sessões */}
      {activeTab === 'historico' && (
        <div className="space-y-3">
          {isLoadingSessions ? (
            <div className="p-8 text-center text-xs text-gray-500">Carregando histórico...</div>
          ) : sessions?.length === 0 ? (
            <div className="text-center py-12 glass-card text-xs text-gray-500">
              Nenhuma sessão de treino concluída ainda. Inicie um treino acima!
            </div>
          ) : (
            sessions?.map(session => (
              <div key={session.id} className="glass-card p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
                      <CheckCircle2 size={20} />
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-white">{session.workout_name}</h4>
                      <p className="text-[11px] text-gray-400">
                        {formatDateSafe(session.data, "EEEE, d 'de' MMMM")}
                      </p>
                    </div>
                  </div>
                  {session.duracao_minutos && (
                    <span className="text-xs font-semibold text-gray-400 bg-surface px-2.5 py-1 rounded-lg border border-border">
                      {session.duracao_minutos} min
                    </span>
                  )}
                </div>

                {/* Resumo dos logs */}
                {session.gym_workout_logs && session.gym_workout_logs.length > 0 && (
                  <div className="bg-background/50 rounded-xl p-3 border border-border/50 text-xs space-y-1.5">
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block mb-1">
                      Exercícios e Cargas Registradas:
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                      {session.gym_workout_logs.map(log => (
                        <div key={log.id} className="flex justify-between text-gray-300">
                          <span className="truncate pr-2">• {log.exercise_name} (Série {log.serie_numero})</span>
                          <span className="text-emerald-400 font-bold shrink-0">
                            {log.repeticoes} reps @ {log.carga_kg}kg
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {session.observacoes && (
                  <p className="text-xs text-gray-400 italic">"{session.observacoes}"</p>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* Plan Modal */}
      {isPlanModalOpen && (
        <WorkoutPlanModal
          plan={editingPlan}
          onClose={() => {
            setIsPlanModalOpen(false)
            setEditingPlan(null)
          }}
        />
      )}

      {/* Live Workout Modal */}
      {activeLiveWorkout && (
        <LiveWorkoutModal
          plan={activeLiveWorkout}
          onClose={() => setActiveLiveWorkout(null)}
        />
      )}
    </div>
  )
}
