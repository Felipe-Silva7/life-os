import { useState, useEffect, useRef } from 'react'
import {
  X,
  Check,
  Timer,
  Play,
  Pause,
  RotateCcw,
  CheckCircle2,
  Trophy,
  Plus
} from 'lucide-react'
import type { WorkoutPlan, GymExercise, WorkoutLogInsert } from '../../../services/gymService'
import { useCompleteWorkout } from '../hooks/useGym'
import { useAuth } from '../../../context/AuthContext'

interface LiveWorkoutModalProps {
  plan: WorkoutPlan & { gym_exercises: GymExercise[] }
  onClose: () => void
}

interface ActiveSet {
  serieNumero: number
  reps: number
  cargaKg: number
  completed: boolean
}

interface ActiveExerciseState {
  exerciseId: string
  exerciseName: string
  descansoSegundos: number
  sets: ActiveSet[]
}

export function LiveWorkoutModal({ plan, onClose }: LiveWorkoutModalProps) {
  const { user } = useAuth()
  const completeWorkout = useCompleteWorkout()

  // Tempo decorrido do treino
  const [elapsedSeconds, setElapsedSeconds] = useState(0)
  const [isPaused, setIsPaused] = useState(false)

  // Timer de descanso
  const [restTimeLeft, setRestTimeLeft] = useState<number | null>(null)
  const [restDuration, setRestDuration] = useState(60)

  // Estado dos exercícios e séries
  const [exerciseStates, setExerciseStates] = useState<ActiveExerciseState[]>([])
  const [observacoesTreino, setObservacoesTreino] = useState('')
  const [isFinished, setIsFinished] = useState(false)

  // Inicializar séries a partir dos exercícios da ficha
  useEffect(() => {
    if (plan?.gym_exercises) {
      const initialStates: ActiveExerciseState[] = plan.gym_exercises.map(ex => {
        const numSeries = ex.series || 3
        const defaultReps = parseInt(ex.repeticoes || '10') || 10
        const defaultCarga = Number(ex.carga_padrao) || 0

        const sets: ActiveSet[] = Array.from({ length: numSeries }).map((_, i) => ({
          serieNumero: i + 1,
          reps: defaultReps,
          cargaKg: defaultCarga,
          completed: false
        }))

        return {
          exerciseId: ex.id,
          exerciseName: ex.nome,
          descansoSegundos: ex.descanso_segundos || 60,
          sets
        }
      })
      setExerciseStates(initialStates)
    }
  }, [plan])

  // Cronômetro do Treino
  useEffect(() => {
    if (isPaused || isFinished) return
    const interval = setInterval(() => {
      setElapsedSeconds(prev => prev + 1)
    }, 1000)
    return () => clearInterval(interval)
  }, [isPaused, isFinished])

  // Cronômetro do Descanso
  useEffect(() => {
    if (restTimeLeft === null || restTimeLeft <= 0) return
    const interval = setInterval(() => {
      setRestTimeLeft(prev => {
        if (prev === null || prev <= 1) {
          // Bip sonoro se suportado
          try {
            if ('vibrate' in navigator) navigator.vibrate([100, 50, 100])
          } catch (e) {}
          return null
        }
        return prev - 1
      })
    }, 1000)
    return () => clearInterval(interval)
  }, [restTimeLeft])

  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60)
    const remSecs = secs % 60
    return `${String(mins).padStart(2, '0')}:${String(remSecs).padStart(2, '0')}`
  }

  const handleToggleSet = (exIndex: number, setIndex: number, descanso: number) => {
    setExerciseStates(prev => {
      const copy = [...prev]
      const currentSet = copy[exIndex].sets[setIndex]
      const willBeCompleted = !currentSet.completed
      currentSet.completed = willBeCompleted

      if (willBeCompleted) {
        setRestDuration(descanso)
        setRestTimeLeft(descanso)
      }

      return copy
    })
  }

  const handleAddSet = (exIndex: number) => {
    setExerciseStates(prev => {
      const copy = [...prev]
      const lastSet = copy[exIndex].sets[copy[exIndex].sets.length - 1]
      copy[exIndex].sets.push({
        serieNumero: copy[exIndex].sets.length + 1,
        reps: lastSet ? lastSet.reps : 10,
        cargaKg: lastSet ? lastSet.cargaKg : 0,
        completed: false
      })
      return copy
    })
  }

  const handleFinishWorkout = async () => {
    if (!user) return

    const logs: Omit<WorkoutLogInsert, 'session_id'>[] = []

    exerciseStates.forEach(ex => {
      ex.sets.forEach(s => {
        if (s.completed) {
          logs.push({
            user_id: user.id,
            exercise_id: ex.exerciseId,
            exercise_name: ex.exerciseName,
            serie_numero: s.serieNumero,
            repeticoes: s.reps,
            carga_kg: s.cargaKg
          })
        }
      })
    })

    const duracaoMinutos = Math.max(1, Math.round(elapsedSeconds / 60))
    const today = new Date().toISOString().split('T')[0]

    await completeWorkout.mutateAsync({
      session: {
        user_id: user.id,
        workout_plan_id: plan.id,
        workout_name: plan.nome,
        data: today,
        duracao_minutos: duracaoMinutos,
        observacoes: observacoesTreino || undefined
      },
      logs
    })

    setIsFinished(true)
  }

  const totalSetsDone = exerciseStates.reduce((acc, ex) => acc + ex.sets.filter(s => s.completed).length, 0)
  const totalSetsCount = exerciseStates.reduce((acc, ex) => acc + ex.sets.length, 0)
  const progressPercent = totalSetsCount > 0 ? Math.round((totalSetsDone / totalSetsCount) * 100) : 0

  if (isFinished) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md p-4 animate-in zoom-in-95">
        <div className="w-full max-w-sm bg-surface border border-border rounded-3xl p-6 text-center space-y-5">
          <div className="w-20 h-20 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto shadow-2xl shadow-emerald-500/30">
            <Trophy size={40} />
          </div>

          <div>
            <h2 className="text-2xl font-bold text-white">Treino Concluído!</h2>
            <p className="text-sm text-gray-400 mt-1">{plan.nome}</p>
          </div>

          <div className="grid grid-cols-2 gap-3 py-2">
            <div className="glass-card p-3 rounded-2xl">
              <span className="text-xs text-gray-400">Tempo Total</span>
              <p className="text-xl font-bold text-white">{formatTime(elapsedSeconds)}</p>
            </div>
            <div className="glass-card p-3 rounded-2xl">
              <span className="text-xs text-gray-400">Séries Feitas</span>
              <p className="text-xl font-bold text-emerald-400">{totalSetsDone} / {totalSetsCount}</p>
            </div>
          </div>

          <p className="text-xs text-emerald-400 font-medium">
            ✓ O hábito de treino de hoje foi registrado automaticamente!
          </p>

          <button
            onClick={onClose}
            className="w-full py-3.5 bg-emerald-500 hover:bg-emerald-600 text-white font-bold rounded-2xl shadow-lg shadow-emerald-500/30 transition-all"
          >
            Continuar
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-background text-white animate-in fade-in">
      {/* Header Fixo */}
      <header className="px-4 py-3 bg-surface/90 backdrop-blur-md border-b border-border flex items-center justify-between sticky top-0 z-10">
        <div>
          <span className="text-[10px] text-emerald-400 uppercase tracking-widest font-bold">Modo Treino Ativo</span>
          <h2 className="text-base font-bold truncate">{plan.nome}</h2>
        </div>

        {/* Cronômetro */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-background border border-border rounded-xl font-mono text-sm font-bold text-emerald-400">
            <Timer size={16} />
            {formatTime(elapsedSeconds)}
          </div>

          <button
            onClick={() => {
              if (confirm('Deseja realmente cancelar o treino em andamento?')) {
                onClose()
              }
            }}
            className="p-2 hover:bg-white/10 rounded-full text-gray-400 hover:text-white transition-colors"
          >
            <X size={20} />
          </button>
        </div>
      </header>

      {/* Barra de Progresso do Treino */}
      <div className="w-full bg-surface h-1.5">
        <div
          className="h-full bg-emerald-500 transition-all duration-300 shadow-[0_0_10px_rgba(16,185,129,0.5)]"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      {/* Floating Rest Timer Bar (quando ativo) */}
      {restTimeLeft !== null && (
        <div className="bg-primary/20 border-b border-primary/30 p-2.5 px-4 flex items-center justify-between animate-in slide-in-from-top">
          <div className="flex items-center gap-2">
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-primary"></span>
            </span>
            <span className="text-xs font-semibold text-primary">Descanso em andamento:</span>
          </div>

          <div className="flex items-center gap-3">
            <span className="font-mono text-base font-bold text-white">{restTimeLeft}s</span>
            <button
              onClick={() => setRestTimeLeft(null)}
              className="text-[11px] px-2 py-0.5 bg-white/10 hover:bg-white/20 rounded-lg text-gray-300"
            >
              Pular
            </button>
          </div>
        </div>
      )}

      {/* Lista de Exercícios com Séries Interativas */}
      <main className="flex-1 overflow-y-auto p-4 space-y-5 pb-32">
        {exerciseStates.map((ex, exIdx) => (
          <div key={ex.exerciseId || exIdx} className="glass-card p-4 rounded-2xl space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-white text-base">{ex.exerciseName}</h3>
                <span className="text-[11px] text-gray-400">Descanso sugerido: {ex.descansoSegundos}s</span>
              </div>
            </div>

            {/* Cabeçalho das séries */}
            <div className="grid grid-cols-12 gap-2 text-[11px] font-semibold text-gray-400 px-1">
              <span className="col-span-2 text-center">SÉRIE</span>
              <span className="col-span-4 text-center">CARGA (KG)</span>
              <span className="col-span-4 text-center">REPETIÇÕES</span>
              <span className="col-span-2 text-center">FEITO</span>
            </div>

            {/* Linhas das séries */}
            <div className="space-y-2">
              {ex.sets.map((s, sIdx) => (
                <div
                  key={sIdx}
                  className={`grid grid-cols-12 gap-2 items-center p-2 rounded-xl border transition-all ${
                    s.completed
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                      : 'bg-background border-border text-white'
                  }`}
                >
                  <span className="col-span-2 text-center font-bold text-xs">{s.serieNumero}</span>

                  <div className="col-span-4">
                    <input
                      type="number"
                      step="0.5"
                      value={s.cargaKg}
                      onChange={e => {
                        const val = Number(e.target.value) || 0
                        setExerciseStates(prev => {
                          const copy = [...prev]
                          copy[exIdx].sets[sIdx].cargaKg = val
                          return copy
                        })
                      }}
                      className="w-full bg-surface border border-border rounded-lg p-1.5 text-center text-xs font-bold text-white outline-none focus:border-primary"
                    />
                  </div>

                  <div className="col-span-4">
                    <input
                      type="number"
                      value={s.reps}
                      onChange={e => {
                        const val = Number(e.target.value) || 0
                        setExerciseStates(prev => {
                          const copy = [...prev]
                          copy[exIdx].sets[sIdx].reps = val
                          return copy
                        })
                      }}
                      className="w-full bg-surface border border-border rounded-lg p-1.5 text-center text-xs font-bold text-white outline-none focus:border-primary"
                    />
                  </div>

                  <div className="col-span-2 flex justify-center">
                    <button
                      type="button"
                      onClick={() => handleToggleSet(exIdx, sIdx, ex.descansoSegundos)}
                      className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all ${
                        s.completed
                          ? 'bg-emerald-500 text-white shadow-md shadow-emerald-500/30'
                          : 'bg-surface border border-border text-gray-400 hover:border-emerald-500/50'
                      }`}
                    >
                      <Check size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <button
              onClick={() => handleAddSet(exIdx)}
              className="w-full py-1.5 text-[11px] text-gray-400 hover:text-white bg-surface hover:bg-surface/80 rounded-xl border border-dashed border-border flex items-center justify-center gap-1 transition-colors"
            >
              <Plus size={12} /> Adicionar Série
            </button>
          </div>
        ))}

        {/* Observações da Sessão */}
        <div className="glass-card p-4 rounded-2xl">
          <label className="block text-xs text-gray-400 mb-1">Notas do Treino (Opcional)</label>
          <textarea
            value={observacoesTreino}
            onChange={e => setObservacoesTreino(e.target.value)}
            rows={2}
            className="w-full bg-background border border-border rounded-xl p-2.5 text-xs text-white outline-none focus:border-primary resize-none"
            placeholder="Como você se sentiu hoje, pump, fadiga..."
          />
        </div>
      </main>

      {/* Footer Fixo: Finalizar Treino */}
      <footer className="fixed bottom-0 left-0 right-0 p-4 bg-surface/90 backdrop-blur-md border-t border-border z-20">
        <button
          onClick={handleFinishWorkout}
          disabled={completeWorkout.isPending}
          className="w-full py-3.5 bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-white rounded-2xl font-bold text-sm shadow-xl shadow-emerald-500/25 flex items-center justify-center gap-2 transition-all"
        >
          <CheckCircle2 size={18} />
          Finalizar e Salvar Treino ({totalSetsDone} séries feitas)
        </button>
      </footer>
    </div>
  )
}
