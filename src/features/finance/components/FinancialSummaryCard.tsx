import { TrendingUp, TrendingDown, Wallet, CalendarClock } from 'lucide-react'
import type { MonthlyFinancialSummary } from '../../../services/financeService'

interface FinancialSummaryCardProps {
  summary: MonthlyFinancialSummary | undefined
  isLoading: boolean
}

export function FinancialSummaryCard({ summary, isLoading }: FinancialSummaryCardProps) {
  if (isLoading || !summary) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 animate-pulse">
        {[1, 2, 3, 4].map(i => (
          <div key={i} className="h-24 bg-surface rounded-2xl border border-border" />
        ))}
      </div>
    )
  }

  const { totalReceitas, totalDespesas, saldoLiquido, totalFixosPendentes } = summary

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
      {/* Saldo Líquido */}
      <div className="glass-card p-4 relative overflow-hidden flex flex-col justify-between">
        <div className="flex items-center justify-between text-gray-400 mb-2">
          <span className="text-xs font-medium uppercase tracking-wider">Saldo Líquido</span>
          <div className="p-1.5 rounded-lg bg-primary/10 text-primary">
            <Wallet size={16} />
          </div>
        </div>
        <div>
          <span className={`text-xl md:text-2xl font-bold ${saldoLiquido >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
            R$ {saldoLiquido.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </span>
          <p className="text-[11px] text-gray-400 mt-0.5">Balanço do mês</p>
        </div>
      </div>

      {/* Total Receitas */}
      <div className="glass-card p-4 flex flex-col justify-between">
        <div className="flex items-center justify-between text-gray-400 mb-2">
          <span className="text-xs font-medium uppercase tracking-wider">Entradas</span>
          <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400">
            <TrendingUp size={16} />
          </div>
        </div>
        <div>
          <span className="text-xl md:text-2xl font-bold text-emerald-400">
            R$ {totalReceitas.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </span>
          <p className="text-[11px] text-gray-400 mt-0.5">Recebido</p>
        </div>
      </div>

      {/* Total Despesas */}
      <div className="glass-card p-4 flex flex-col justify-between">
        <div className="flex items-center justify-between text-gray-400 mb-2">
          <span className="text-xs font-medium uppercase tracking-wider">Saídas</span>
          <div className="p-1.5 rounded-lg bg-rose-500/10 text-rose-400">
            <TrendingDown size={16} />
          </div>
        </div>
        <div>
          <span className="text-xl md:text-2xl font-bold text-rose-400">
            R$ {totalDespesas.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </span>
          <p className="text-[11px] text-gray-400 mt-0.5">Gastos registrados</p>
        </div>
      </div>

      {/* Fixos Pendentes */}
      <div className="glass-card p-4 flex flex-col justify-between">
        <div className="flex items-center justify-between text-gray-400 mb-2">
          <span className="text-xs font-medium uppercase tracking-wider">Fixos a Vencer</span>
          <div className="p-1.5 rounded-lg bg-amber-500/10 text-amber-400">
            <CalendarClock size={16} />
          </div>
        </div>
        <div>
          <span className="text-xl md:text-2xl font-bold text-amber-400">
            R$ {totalFixosPendentes.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </span>
          <p className="text-[11px] text-gray-400 mt-0.5">A pagar no ciclo</p>
        </div>
      </div>
    </div>
  )
}
