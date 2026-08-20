import { Target, Plus, Minus, Calendar, CheckCircle2, TrendingUp, Sparkles } from 'lucide-react'
import { format, differenceInDays } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import type { FinancialGoal } from '../../../services/financeService'

interface GoalCardProps {
  goal: FinancialGoal
  onDeposit: (goal: FinancialGoal) => void
  onWithdraw: (goal: FinancialGoal) => void
  onOpenDetails: (goal: FinancialGoal) => void
}

export function GoalCard({ goal, onDeposit, onWithdraw, onOpenDetails }: GoalCardProps) {
  const valorAtual = Number(goal.valor_atual) || 0
  const valorAlvo = Number(goal.valor_alvo) || 1
  const percentual = Math.min(100, Math.round((valorAtual / valorAlvo) * 100))
  const restante = Math.max(0, valorAlvo - valorAtual)
  const isConcluido = goal.status === 'concluido' || percentual >= 100

  const daysLeft = goal.data_alvo
    ? differenceInDays(new Date(goal.data_alvo + 'T23:59:59'), new Date())
    : null

  return (
    <div
      onClick={() => onOpenDetails(goal)}
      className="glass-card p-5 rounded-3xl space-y-4 hover:border-primary/50 transition-all cursor-pointer relative overflow-hidden group"
    >
      {/* Background Accent Pill */}
      <div
        className="absolute top-0 left-0 right-0 h-1.5"
        style={{ backgroundColor: goal.cor || '#6366f1' }}
      />

      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            className="w-12 h-12 rounded-2xl flex items-center justify-center text-white shrink-0 shadow-md"
            style={{ backgroundColor: `${goal.cor || '#6366f1'}33`, color: goal.cor || '#6366f1' }}
          >
            {isConcluido ? <CheckCircle2 size={24} className="text-emerald-400" /> : <Target size={24} />}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-base text-white group-hover:text-primary transition-colors">
                {goal.titulo}
              </h3>
              {isConcluido && (
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 text-[10px] font-bold">
                  Concluído! 🎉
                </span>
              )}
            </div>
            {goal.descricao && (
              <p className="text-xs text-gray-400 line-clamp-1">{goal.descricao}</p>
            )}
          </div>
        </div>

        <div className="text-right">
          <span className="text-lg font-bold text-white block">
            R$ {valorAtual.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
          </span>
          <span className="text-[11px] text-gray-400">
            de R$ {valorAlvo.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
          </span>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="space-y-1.5">
        <div className="flex justify-between text-xs font-semibold">
          <span className="text-gray-400">{percentual}% atingido</span>
          {!isConcluido ? (
            <span className="text-amber-400">
              Faltam R$ {restante.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </span>
          ) : (
            <span className="text-emerald-400 flex items-center gap-1">
              <Sparkles size={12} /> Meta batida!
            </span>
          )}
        </div>
        <div className="w-full bg-background/80 rounded-full h-3 overflow-hidden p-0.5 border border-border">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              isConcluido
                ? 'bg-emerald-500 shadow-lg shadow-emerald-500/50'
                : 'bg-gradient-to-r from-primary to-emerald-400'
            }`}
            style={{ width: `${percentual}%` }}
          />
        </div>
      </div>

      {/* Meta Footer & Quick Action Buttons */}
      <div className="flex items-center justify-between pt-1 border-t border-border/40" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-1.5 text-xs text-gray-400">
          <Calendar size={13} />
          {goal.data_alvo ? (
            <span>
              {format(new Date(goal.data_alvo + 'T00:00:00'), "d 'de' MMM, yyyy", { locale: ptBR })}
              {daysLeft !== null && (
                <span className={`ml-1 text-[11px] ${daysLeft < 0 ? 'text-rose-400' : 'text-gray-500'}`}>
                  ({daysLeft < 0 ? 'Expirado' : `${daysLeft} dias restantes`})
                </span>
              )}
            </span>
          ) : (
            <span>Sem prazo definido</span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => onWithdraw(goal)}
            className="px-2.5 py-1 rounded-xl bg-surface hover:bg-rose-500/10 text-gray-300 hover:text-rose-400 border border-border text-xs font-semibold flex items-center gap-1 transition-colors"
            title="Resgatar do cofrinho"
          >
            <Minus size={12} /> Resgatar
          </button>
          <button
            onClick={() => onDeposit(goal)}
            className="px-3 py-1 rounded-xl bg-primary hover:bg-primaryHover text-white text-xs font-bold flex items-center gap-1 shadow-md shadow-primary/20 transition-all"
            title="Guardar no cofrinho"
          >
            <Plus size={12} /> Guardar
          </button>
        </div>
      </div>
    </div>
  )
}
