import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Wallet,
  Dumbbell,
  BookOpen,
  Car,
  Activity,
  Flame,
  Zap,
  Milk,
  Droplets,
  Plus,
  ArrowRight,
  TrendingDown,
  TrendingUp,
  CheckCircle2,
  Sparkles,
  Smartphone
} from 'lucide-react'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { useAuth } from '../../../context/AuthContext'
import { useHealthHabits, useUpdateHabit, useHealthHistory } from '../../health/hooks/useHealth'
import { useMonthlyDashboard } from '../../finance/hooks/useFinance'
import { useWorkoutPlans } from '../../gym/hooks/useGym'
import { useBooks } from '../../library/hooks/useLibrary'
import { useTotalExpenses } from '../../vehicles/hooks/useVehicles'
import { calculateStreak } from '../../health/utils/streakUtils'
import { NotificationBanner } from '../../notifications/components/NotificationBanner'
import { DatabaseSetupBanner } from '../../../components/DatabaseSetupBanner'
import { TransactionModal } from '../../finance/components/TransactionModal'
import { ReadingSessionModal } from '../../library/components/ReadingSessionModal'
import { LiveWorkoutModal } from '../../gym/components/LiveWorkoutModal'
import { getTodayDateString } from '../../../utils/dateUtils'
import type { WorkoutPlan, GymExercise } from '../../../services/gymService'
import type { Book } from '../../../services/libraryService'

export function Dashboard() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const today = getTodayDateString()
  const yearMonth = format(new Date(), 'yyyy-MM')

  // Modais rápidos
  const [isTransactionModalOpen, setIsTransactionModalOpen] = useState(false)
  const [activeReadingBook, setActiveReadingBook] = useState<any | null>(null)
  const [activeGymPlan, setActiveGymPlan] = useState<any | null>(null)

  // Consultas de dados
  const { data: habits } = useHealthHabits(today)
  const { data: history } = useHealthHistory()
  const { data: financeSummary, isLoading: isLoadingFinance } = useMonthlyDashboard(yearMonth)
  const { data: workoutPlans } = useWorkoutPlans()
  const { data: currentBooks } = useBooks('lendo')
  const { data: vehicleExpenses } = useTotalExpenses()
  const updateHabit = useUpdateHabit()

  const streak = calculateStreak(history || [])

  const getGreeting = () => {
    const hour = new Date().getHours()
    if (hour < 12) return 'Bom dia'
    if (hour < 18) return 'Boa tarde'
    return 'Boa noite'
  }

  // Ações de 1 toque no Dashboard
  const handleToggleHabit = async (field: 'creatina' | 'whey') => {
    if (!user) return
    const current = habits || { user_id: user.id, data: today }
    updateHabit.mutate({
      ...current,
      user_id: user.id,
      data: today,
      [field]: !current[field]
    })
  }

  const handleAddWater = async (litrosDelta: number) => {
    if (!user) return
    const current = habits || { user_id: user.id, data: today }
    const currentWater = current.agua_litros || 0
    const novoValor = Math.max(0, Number((currentWater + litrosDelta).toFixed(1)))
    updateHabit.mutate({
      ...current,
      user_id: user.id,
      data: today,
      agua_litros: novoValor
    })
  }

  const currentlyReadingBook = currentBooks && currentBooks.length > 0 ? currentBooks[0] : null
  const activeWorkoutPlan = workoutPlans && workoutPlans.length > 0 ? workoutPlans[0] : null

  return (
    <div className="space-y-6 pb-24">
      {/* Header */}
      <header className="flex justify-between items-center">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-white">
              {getGreeting()}, chefe
            </h1>
            <span className="inline-block animate-pulse">⚡</span>
          </div>
          <p className="text-xs text-gray-400 capitalize">
            {format(new Date(), "EEEE, d 'de' MMMM", { locale: ptBR })}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            to="/quick-check"
            className="p-2.5 rounded-2xl bg-amber-500/10 text-amber-400 border border-amber-500/20 hover:bg-amber-500/20 transition-all flex items-center gap-1.5 text-xs font-bold"
            title="Abrir Modo Widget Rápido"
          >
            <Smartphone size={16} />
            <span className="hidden sm:inline">Widget</span>
          </Link>

          <div className="flex items-center gap-1 px-3 py-1.5 rounded-2xl bg-surface border border-border text-orange-500 font-bold text-sm">
            <Flame size={16} fill="currentColor" />
            <span>{streak}d</span>
          </div>
        </div>
      </header>

      {/* Lembretes e Notificações Inteligentes */}
      <NotificationBanner />

      {/* Alerta de Banco de Dados se necessário */}
      <DatabaseSetupBanner />

      {/* Central de Ações Rápidas de 1 Toque */}
      <section className="glass-card p-4 rounded-3xl space-y-3">
        <div className="flex justify-between items-center">
          <span className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
            <Sparkles size={14} className="text-amber-400" /> Ações Rápidas de Hoje
          </span>
          <Link to="/quick-check" className="text-[11px] text-primary hover:underline">
            Modo Widget Completo
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {/* Creatina */}
          <button
            onClick={() => handleToggleHabit('creatina')}
            className={`p-3 rounded-2xl border transition-all flex items-center justify-between ${
              habits?.creatina
                ? 'bg-primary/20 border-primary text-primary'
                : 'bg-background border-border text-gray-400 hover:border-primary/50'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Zap size={18} className={habits?.creatina ? 'text-primary' : 'text-gray-500'} />
              <div className="text-left">
                <span className="text-xs font-bold text-white block">Creatina</span>
                <span className="text-[10px] text-gray-400">{habits?.creatina ? 'Tomado' : 'Tomar'}</span>
              </div>
            </div>
            <CheckCircle2 size={16} className={habits?.creatina ? 'text-primary' : 'text-gray-600'} />
          </button>

          {/* Whey Protein */}
          <button
            onClick={() => handleToggleHabit('whey')}
            className={`p-3 rounded-2xl border transition-all flex items-center justify-between ${
              habits?.whey
                ? 'bg-amber-500/20 border-amber-500 text-amber-400'
                : 'bg-background border-border text-gray-400 hover:border-amber-500/50'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Milk size={18} className={habits?.whey ? 'text-amber-400' : 'text-gray-500'} />
              <div className="text-left">
                <span className="text-xs font-bold text-white block">Whey</span>
                <span className="text-[10px] text-gray-400">{habits?.whey ? 'Tomado' : 'Tomar'}</span>
              </div>
            </div>
            <CheckCircle2 size={16} className={habits?.whey ? 'text-amber-400' : 'text-gray-600'} />
          </button>

          {/* Água */}
          <button
            onClick={() => handleAddWater(0.25)}
            className="p-3 bg-background hover:bg-surface border border-blue-500/20 rounded-2xl transition-all flex items-center justify-between text-blue-400"
          >
            <div className="flex items-center gap-2.5">
              <Droplets size={18} />
              <div className="text-left">
                <span className="text-xs font-bold text-white block">Água</span>
                <span className="text-[10px] text-blue-400 font-semibold">{habits?.agua_litros || 0}L / 3L</span>
              </div>
            </div>
            <span className="text-xs font-bold text-blue-400">+250ml</span>
          </button>

          {/* Gasto Rápido */}
          <button
            onClick={() => setIsTransactionModalOpen(true)}
            className="p-3 bg-background hover:bg-surface border border-rose-500/20 rounded-2xl transition-all flex items-center justify-between text-rose-400"
          >
            <div className="flex items-center gap-2.5">
              <TrendingDown size={18} />
              <div className="text-left">
                <span className="text-xs font-bold text-white block">Gasto</span>
                <span className="text-[10px] text-gray-400">Nova Saída</span>
              </div>
            </div>
            <Plus size={16} />
          </button>
        </div>
      </section>

      {/* Módulos do LifeOS (Visão 360) */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* 1. MÓDULO FINANCEIRO */}
        <div className="glass-card p-5 rounded-3xl flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="p-2.5 rounded-2xl bg-emerald-500/10 text-emerald-400">
                <Wallet size={20} />
              </div>
              <div>
                <h3 className="font-bold text-sm text-white">Finance OS</h3>
                <p className="text-[11px] text-gray-400">Balanço deste mês</p>
              </div>
            </div>
            <Link
              to="/finance"
              className="text-xs font-semibold text-primary hover:text-primaryHover flex items-center gap-1"
            >
              Ver Painel <ArrowRight size={13} />
            </Link>
          </div>

          <div className="space-y-2 py-1">
            <div className="flex justify-between items-baseline">
              <span className="text-xs text-gray-400">Saldo Líquido:</span>
              <span className={`text-xl font-bold ${
                (financeSummary?.saldoLiquido || 0) >= 0 ? 'text-emerald-400' : 'text-rose-400'
              }`}>
                R$ {(financeSummary?.saldoLiquido || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs pt-1 border-t border-border/40">
              <div className="text-left">
                <span className="text-gray-500 text-[10px] block">Entradas</span>
                <span className="font-semibold text-emerald-400">
                  + R$ {(financeSummary?.totalReceitas || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </span>
              </div>
              <div className="text-right">
                <span className="text-gray-500 text-[10px] block">Saídas</span>
                <span className="font-semibold text-rose-400">
                  - R$ {(financeSummary?.totalDespesas || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </span>
              </div>
            </div>
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => setIsTransactionModalOpen(true)}
              className="w-full py-2 bg-surface hover:bg-surface/80 border border-border rounded-xl text-xs font-semibold text-gray-300 flex items-center justify-center gap-1.5 transition-colors"
            >
              <Plus size={14} /> Registrar Transação
            </button>
          </div>
        </div>

        {/* 2. MÓDULO DE ACADEMIA & TREINO */}
        <div className="glass-card p-5 rounded-3xl flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="p-2.5 rounded-2xl bg-emerald-500/10 text-emerald-400">
                <Dumbbell size={20} />
              </div>
              <div>
                <h3 className="font-bold text-sm text-white">Workout & Gym OS</h3>
                <p className="text-[11px] text-gray-400">
                  {habits?.treino ? '✓ Treino concluído hoje' : 'Treino pendente'}
                </p>
              </div>
            </div>
            <Link
              to="/gym"
              className="text-xs font-semibold text-primary hover:text-primaryHover flex items-center gap-1"
            >
              Ver Fichas <ArrowRight size={13} />
            </Link>
          </div>

          {activeWorkoutPlan ? (
            <div className="space-y-2 py-1">
              <span className="text-xs text-gray-400 block">Ficha Sugerida:</span>
              <h4 className="text-base font-bold text-white">{activeWorkoutPlan.nome}</h4>
              <p className="text-xs text-gray-400">
                {activeWorkoutPlan.gym_exercises?.length || 0} exercícios cadastrados
              </p>
            </div>
          ) : (
            <div className="py-2 text-xs text-gray-500">
              Nenhuma ficha cadastrada ainda. Crie sua primeira rotina!
            </div>
          )}

          <div className="flex gap-2">
            {activeWorkoutPlan && (
              <button
                onClick={() => setActiveGymPlan(activeWorkoutPlan)}
                className="w-full py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-md shadow-emerald-500/20 transition-colors"
              >
                <Dumbbell size={14} /> Iniciar Treino Agora
              </button>
            )}
          </div>
        </div>

        {/* 3. MÓDULO DE LEITURA & LIVROS */}
        <div className="glass-card p-5 rounded-3xl flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="p-2.5 rounded-2xl bg-amber-500/10 text-amber-400">
                <BookOpen size={20} />
              </div>
              <div>
                <h3 className="font-bold text-sm text-white">Reading OS</h3>
                <p className="text-[11px] text-gray-400">Livro em andamento</p>
              </div>
            </div>
            <Link
              to="/library"
              className="text-xs font-semibold text-primary hover:text-primaryHover flex items-center gap-1"
            >
              Biblioteca <ArrowRight size={13} />
            </Link>
          </div>

          {currentlyReadingBook ? (
            <div className="flex gap-3 items-center py-1">
              <div className="w-12 h-16 bg-surface rounded-xl overflow-hidden shrink-0 border border-border">
                {currentlyReadingBook.capa_url ? (
                  <img src={currentlyReadingBook.capa_url} alt="" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-gray-600">
                    <BookOpen size={16} />
                  </div>
                )}
              </div>
              <div className="flex-1 min-w-0 space-y-1">
                <h4 className="text-sm font-bold text-white truncate">{currentlyReadingBook.titulo}</h4>
                <p className="text-xs text-gray-400 truncate">{currentlyReadingBook.autor}</p>
                <div className="text-[11px] text-primary font-bold">
                  {currentlyReadingBook.current_page || 0} / {currentlyReadingBook.total_pages || 0} págs
                </div>
              </div>
            </div>
          ) : (
            <div className="py-2 text-xs text-gray-500">
              Nenhum livro sendo lido no momento. Escolha um na biblioteca!
            </div>
          )}

          <div className="flex gap-2">
            {currentlyReadingBook && (
              <button
                onClick={() => setActiveReadingBook(currentlyReadingBook)}
                className="w-full py-2 bg-surface hover:bg-surface/80 border border-border rounded-xl text-xs font-semibold text-gray-300 flex items-center justify-center gap-1.5 transition-colors"
              >
                <Plus size={14} /> Registrar Leitura de Hoje
              </button>
            )}
          </div>
        </div>

        {/* 4. MÓDULO DE VEÍCULOS */}
        <div className="glass-card p-5 rounded-3xl flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="p-2.5 rounded-2xl bg-blue-500/10 text-blue-400">
                <Car size={20} />
              </div>
              <div>
                <h3 className="font-bold text-sm text-white">Veículos</h3>
                <p className="text-[11px] text-gray-400">Manutenções & Abastecimentos</p>
              </div>
            </div>
            <Link
              to="/vehicles"
              className="text-xs font-semibold text-primary hover:text-primaryHover flex items-center gap-1"
            >
              Meus Veículos <ArrowRight size={13} />
            </Link>
          </div>

          <div className="space-y-2 py-1">
            <div className="flex justify-between items-baseline">
              <span className="text-xs text-gray-400">Gastos com Veículos:</span>
              <span className="text-xl font-bold text-white">
                R$ {(vehicleExpenses || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </span>
            </div>
            <p className="text-[11px] text-gray-400">
              Integrado com o balanço financeiro global
            </p>
          </div>

          <div className="flex gap-2">
            <Link
              to="/vehicles"
              className="w-full py-2 bg-surface hover:bg-surface/80 border border-border rounded-xl text-xs font-semibold text-gray-300 flex items-center justify-center gap-1.5 transition-colors"
            >
              Gerenciar Veículos
            </Link>
          </div>
        </div>
      </section>

      {/* Modais Flutuantes do Dashboard */}
      {isTransactionModalOpen && (
        <TransactionModal
          defaultType="despesa"
          onClose={() => setIsTransactionModalOpen(false)}
        />
      )}

      {activeReadingBook && (
        <ReadingSessionModal
          book={activeReadingBook}
          onClose={() => setActiveReadingBook(null)}
        />
      )}

      {activeGymPlan && (
        <LiveWorkoutModal
          plan={activeGymPlan}
          onClose={() => setActiveGymPlan(null)}
        />
      )}
    </div>
  )
}
