import { Dumbbell, Play, Edit3, Trash2, ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { WorkoutPlan, GymExercise } from '../../../services/gymService'

interface WorkoutPlanCardProps {
  plan: WorkoutPlan & { gym_exercises: GymExercise[] }
  onStartWorkout: (plan: WorkoutPlan & { gym_exercises: GymExercise[] }) => void
  onEdit: (plan: WorkoutPlan) => void
  onDelete: (id: string) => void
}

export function WorkoutPlanCard({
  plan,
  onStartWorkout,
  onEdit,
  onDelete
}: WorkoutPlanCardProps) {
  const totalExercises = plan.gym_exercises?.length || 0

  return (
    <div className="glass-card p-4 hover:border-primary/50 transition-all flex flex-col justify-between group">
      <div>
        <div className="flex items-start justify-between gap-2 mb-2">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
              <Dumbbell size={20} />
            </div>
            <div>
              <h3 className="font-bold text-base text-white group-hover:text-primary transition-colors">
                {plan.nome}
              </h3>
              {plan.dia_semana && (
                <span className="text-[11px] text-gray-400">
                  {plan.dia_semana}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
            <button
              onClick={() => onEdit(plan)}
              className="p-1 text-gray-400 hover:text-white transition-colors"
              title="Editar Ficha"
            >
              <Edit3 size={14} />
            </button>
            <button
              onClick={() => onDelete(plan.id)}
              className="p-1 text-gray-400 hover:text-rose-400 transition-colors"
              title="Excluir Ficha"
            >
              <Trash2 size={14} />
            </button>
          </div>
        </div>

        {plan.descricao && (
          <p className="text-xs text-gray-400 mb-3 line-clamp-2">{plan.descricao}</p>
        )}

        {/* Exercícios resumo */}
        <div className="space-y-1.5 my-3 py-2 border-y border-border/50">
          {plan.gym_exercises?.slice(0, 4).map((ex, idx) => (
            <div key={ex.id || idx} className="flex justify-between items-center text-xs">
              <span className="text-gray-300 truncate pr-2">• {ex.nome}</span>
              <span className="text-gray-500 shrink-0">
                {ex.series}x{ex.repeticoes} {ex.carga_padrao ? `(${ex.carga_padrao}kg)` : ''}
              </span>
            </div>
          ))}
          {totalExercises > 4 && (
            <p className="text-[10px] text-gray-500 italic">+ {totalExercises - 4} outros exercícios</p>
          )}
          {totalExercises === 0 && (
            <p className="text-xs text-gray-500 py-1">Nenhum exercício cadastrado nesta ficha.</p>
          )}
        </div>
      </div>

      <div className="flex gap-2 pt-2">
        <Link
          to={`/gym/routine/${plan.id}`}
          className="flex-1 py-2 bg-surface hover:bg-surface/80 border border-border rounded-xl text-xs font-semibold text-gray-300 flex items-center justify-center gap-1 transition-colors"
        >
          Ver Ficha <ChevronRight size={14} />
        </Link>
        <button
          onClick={() => onStartWorkout(plan)}
          disabled={totalExercises === 0}
          className="flex-1 py-2 bg-emerald-500 hover:bg-emerald-600 disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-md shadow-emerald-500/20 transition-colors"
        >
          <Play size={14} fill="currentColor" /> Treinar Agora
        </button>
      </div>
    </div>
  )
}
