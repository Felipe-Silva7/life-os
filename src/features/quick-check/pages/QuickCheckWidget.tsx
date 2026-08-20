import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Zap,
  Milk,
  Droplets,
  Dumbbell,
  BookOpen,
  ArrowLeft,
  CheckCircle2,
  Plus,
  TrendingDown,
  Sparkles,
  Smartphone
} from 'lucide-react'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { useHealthHabits, useUpdateHabit } from '../../health/hooks/useHealth'
import { useAuth } from '../../../context/AuthContext'
import { TransactionModal } from '../../finance/components/TransactionModal'
import { getTodayDateString } from '../../../utils/dateUtils'

export function QuickCheckWidget() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const today = getTodayDateString()
  
  const { data: habits, isLoading } = useHealthHabits(today)
  const updateHabit = useUpdateHabit()

  const [isTransactionModalOpen, setIsTransactionModalOpen] = useState(false)
  const [showPwaTip, setShowPwaTip] = useState(false)

  const handleToggleHabit = async (field: 'creatina' | 'whey' | 'treino' | 'leitura_feita') => {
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

  return (
    <div className="min-h-screen bg-background text-white p-4 max-w-lg mx-auto space-y-5 pb-24">
      {/* Header */}
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/')}
            className="w-10 h-10 rounded-full bg-surface border border-border flex items-center justify-center hover:bg-surface/80 text-gray-300"
          >
            <ArrowLeft size={18} />
          </button>
          <div>
            <h1 className="text-xl font-bold flex items-center gap-1.5 text-white">
              <Sparkles size={18} className="text-amber-400" /> LifeOS Widget
            </h1>
            <p className="text-xs text-gray-400 capitalize">
              {format(new Date(), "EEEE, d 'de' MMMM", { locale: ptBR })}
            </p>
          </div>
        </div>

        <button
          onClick={() => setShowPwaTip(!showPwaTip)}
          className="p-2 bg-surface hover:bg-surface/80 border border-border rounded-xl text-gray-400 hover:text-white transition-colors"
          title="Como adicionar como Widget na Tela Inicial"
        >
          <Smartphone size={18} />
        </button>
      </header>

      {/* Dica para Tela Inicial */}
      {showPwaTip && (
        <div className="glass-card p-4 rounded-2xl space-y-2 border-primary/30 animate-in fade-in">
          <h3 className="text-xs font-bold text-primary flex items-center gap-1.5">
            📱 Como fixar na tela inicial do seu celular:
          </h3>
          <p className="text-xs text-gray-300 leading-relaxed">
            No Chrome ou Safari do celular, toque no menu <strong>(3 pontinhos ou Compartilhar)</strong> e selecione <strong>"Adicionar à Tela de Início"</strong>. Assim você terá este Widget de 1 toque sempre na tela principal do celular!
          </p>
          <button
            onClick={() => setShowPwaTip(false)}
            className="text-[11px] text-gray-400 hover:text-white underline pt-1 block"
          >
            Entendido
          </button>
        </div>
      )}

      {/* Big Action Buttons Grid */}
      <div className="space-y-3">
        {/* 1. CREATINA */}
        <button
          onClick={() => handleToggleHabit('creatina')}
          className={`w-full p-5 rounded-3xl border transition-all flex items-center justify-between shadow-lg ${
            habits?.creatina
              ? 'bg-primary/20 border-primary text-primary shadow-primary/20'
              : 'bg-surface border-border text-gray-400 hover:border-primary/50'
          }`}
        >
          <div className="flex items-center gap-4">
            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center ${
              habits?.creatina ? 'bg-primary text-white' : 'bg-background text-gray-500'
            }`}>
              <Zap size={28} />
            </div>
            <div className="text-left">
              <h3 className="text-base font-bold text-white">Creatina</h3>
              <p className="text-xs text-gray-400">
                {habits?.creatina ? '✓ Tomado hoje!' : 'Toque para marcar como tomado'}
              </p>
            </div>
          </div>
          <div className={`w-9 h-9 rounded-full flex items-center justify-center ${
            habits?.creatina ? 'bg-primary text-white' : 'bg-background border border-border text-gray-600'
          }`}>
            <CheckCircle2 size={20} />
          </div>
        </button>

        {/* 2. WHEY PROTEIN */}
        <button
          onClick={() => handleToggleHabit('whey')}
          className={`w-full p-5 rounded-3xl border transition-all flex items-center justify-between shadow-lg ${
            habits?.whey
              ? 'bg-amber-500/20 border-amber-500 text-amber-400 shadow-amber-500/20'
              : 'bg-surface border-border text-gray-400 hover:border-amber-500/50'
          }`}
        >
          <div className="flex items-center gap-4">
            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center ${
              habits?.whey ? 'bg-amber-500 text-white' : 'bg-background text-gray-500'
            }`}>
              <Milk size={28} />
            </div>
            <div className="text-left">
              <h3 className="text-base font-bold text-white">Whey Protein</h3>
              <p className="text-xs text-gray-400">
                {habits?.whey ? '✓ Proteína batida hoje!' : 'Toque para marcar como tomado'}
              </p>
            </div>
          </div>
          <div className={`w-9 h-9 rounded-full flex items-center justify-center ${
            habits?.whey ? 'bg-amber-500 text-white' : 'bg-background border border-border text-gray-600'
          }`}>
            <CheckCircle2 size={20} />
          </div>
        </button>

        {/* 3. HIDRATAÇÃO & ÁGUA */}
        <div className="glass-card p-4 rounded-3xl space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-blue-500/10 text-blue-400 flex items-center justify-center">
                <Droplets size={22} />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">Água</h3>
                <p className="text-xs text-blue-400 font-bold">{habits?.agua_litros || 0} L / 3.0 L</p>
              </div>
            </div>
            <span className="text-xs font-semibold text-gray-400">
              {Math.min(100, Math.round(((habits?.agua_litros || 0) / 3) * 100))}%
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => handleAddWater(0.25)}
              className="py-2.5 bg-surface hover:bg-surface/80 border border-blue-500/20 rounded-2xl text-xs font-bold text-blue-400 flex items-center justify-center gap-1.5 transition-colors"
            >
              <Plus size={14} /> +250 ml
            </button>
            <button
              onClick={() => handleAddWater(0.5)}
              className="py-2.5 bg-blue-500 hover:bg-blue-600 rounded-2xl text-xs font-bold text-white flex items-center justify-center gap-1.5 shadow-md shadow-blue-500/25 transition-colors"
            >
              <Plus size={14} /> +500 ml
            </button>
          </div>
        </div>

        {/* 4. ATALHOS RÁPIDOS (Academia & Financeiro) */}
        <div className="grid grid-cols-2 gap-3 pt-1">
          <button
            onClick={() => navigate('/gym')}
            className="glass-card p-4 rounded-3xl flex flex-col items-center text-center gap-2 hover:border-emerald-500/50 transition-all group"
          >
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center group-hover:scale-110 transition-transform">
              <Dumbbell size={24} />
            </div>
            <div>
              <span className="text-xs font-bold text-white block">Iniciar Treino</span>
              <span className="text-[10px] text-gray-400">Abrir Academia</span>
            </div>
          </button>

          <button
            onClick={() => setIsTransactionModalOpen(true)}
            className="glass-card p-4 rounded-3xl flex flex-col items-center text-center gap-2 hover:border-rose-500/50 transition-all group"
          >
            <div className="w-12 h-12 rounded-2xl bg-rose-500/10 text-rose-400 flex items-center justify-center group-hover:scale-110 transition-transform">
              <TrendingDown size={24} />
            </div>
            <div>
              <span className="text-xs font-bold text-white block">Registrar Gasto</span>
              <span className="text-[10px] text-gray-400">+ Nova Despesa</span>
            </div>
          </button>
        </div>
      </div>

      {isTransactionModalOpen && (
        <TransactionModal
          defaultType="despesa"
          onClose={() => setIsTransactionModalOpen(false)}
        />
      )}
    </div>
  )
}
