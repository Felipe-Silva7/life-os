import { useState } from 'react'
import {
  X,
  Target,
  Plus,
  Minus,
  Calendar,
  Trash2,
  Edit2,
  ArrowDownRight,
  ArrowUpRight,
  TrendingUp,
  Clock,
  Sparkles
} from 'lucide-react'
import { format, differenceInDays } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { useGoal, useDeleteGoal, useDeleteGoalTransaction } from '../hooks/useFinance'
import { GoalDepositModal } from './GoalDepositModal'
import { GoalModal } from './GoalModal'
import type { FinancialGoal } from '../../../services/financeService'

interface GoalDetailsModalProps {
  goalId: string
  onClose: () => void
}

export function GoalDetailsModal({ goalId, onClose }: GoalDetailsModalProps) {
  const { data: goal, isLoading } = useGoal(goalId)
  const deleteGoal = useDeleteGoal()
  const deleteTransaction = useDeleteGoalTransaction()

  const [isDepositModalOpen, setIsDepositModalOpen] = useState(false)
  const [depositType, setDepositType] = useState<'deposito' | 'resgate'>('deposito')
  const [isEditModalOpen, setIsEditModalOpen] = useState(false)

  if (isLoading || !goal) {
    return null
  }

  const valorAtual = Number(goal.valor_atual) || 0
  const valorAlvo = Number(goal.valor_alvo) || 1
  const percentual = Math.min(100, Math.round((valorAtual / valorAlvo) * 100))
  const restante = Math.max(0, valorAlvo - valorAtual)
  const isConcluido = goal.status === 'concluido' || percentual >= 100

  const transactions = goal.financial_goal_transactions || []

  const handleDeleteGoal = async () => {
    if (window.confirm(`Tem certeza que deseja excluir o objetivo "${goal.titulo}" e todo o seu histórico de cofrinho?`)) {
      await deleteGoal.mutateAsync(goal.id)
      onClose()
    }
  }

  const handleDeleteTransaction = async (transId: string) => {
    if (window.confirm('Deseja excluir este registro de movimentação e reajustar o saldo do cofrinho?')) {
      await deleteTransaction.mutateAsync({ transactionId: transId, goalId: goal.id })
    }
  }

  const handleOpenDeposit = (type: 'deposito' | 'resgate') => {
    setDepositType(type)
    setIsDepositModalOpen(true)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in">
      <div className="glass-card w-full max-w-xl max-h-[90vh] flex flex-col rounded-3xl border border-border shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="p-5 border-b border-border/80 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-2xl flex items-center justify-center text-white"
              style={{ backgroundColor: `${goal.cor || '#6366f1'}33`, color: goal.cor || '#6366f1' }}
            >
              <Target size={20} />
            </div>
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                {goal.titulo}
                {isConcluido && (
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 text-[10px] font-bold">
                    Concluído 🎉
                  </span>
                )}
              </h2>
              {goal.descricao && <p className="text-xs text-gray-400">{goal.descricao}</p>}
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setIsEditModalOpen(true)}
              className="p-2 text-gray-400 hover:text-white rounded-xl hover:bg-surface transition-colors"
              title="Editar Objetivo"
            >
              <Edit2 size={16} />
            </button>
            <button
              onClick={handleDeleteGoal}
              className="p-2 text-gray-400 hover:text-rose-400 rounded-xl hover:bg-surface transition-colors"
              title="Excluir Objetivo"
            >
              <Trash2 size={16} />
            </button>
            <button onClick={onClose} className="p-2 text-gray-400 hover:text-white rounded-xl hover:bg-surface">
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="p-5 space-y-5 overflow-y-auto flex-1">
          {/* Progress Banner */}
          <div className="bg-surface border border-border rounded-2xl p-4 space-y-3">
            <div className="flex justify-between items-baseline">
              <div>
                <span className="text-[11px] text-gray-400 block">Guardado até agora:</span>
                <span className="text-2xl font-bold text-white">
                  R$ {valorAtual.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </span>
              </div>
              <div className="text-right">
                <span className="text-[11px] text-gray-400 block">Meta total:</span>
                <span className="text-sm font-semibold text-gray-300">
                  R$ {valorAlvo.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </span>
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-xs font-semibold">
                <span className="text-primary">{percentual}% concluído</span>
                {!isConcluido ? (
                  <span className="text-gray-400">
                    Faltam R$ {restante.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </span>
                ) : (
                  <span className="text-emerald-400">Meta Atingida!</span>
                )}
              </div>
              <div className="w-full bg-background rounded-full h-2.5 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    isConcluido ? 'bg-emerald-500' : 'bg-gradient-to-r from-primary to-emerald-400'
                  }`}
                  style={{ width: `${percentual}%` }}
                />
              </div>
            </div>

            {goal.data_alvo && (
              <div className="flex items-center gap-1.5 text-xs text-gray-400 pt-1">
                <Calendar size={13} />
                <span>Prazo desejado: {format(new Date(goal.data_alvo + 'T00:00:00'), "d 'de' MMMM 'de' yyyy", { locale: ptBR })}</span>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => handleOpenDeposit('deposito')}
              className="py-3 bg-primary hover:bg-primaryHover text-white rounded-2xl text-xs font-bold flex items-center justify-center gap-2 shadow-lg shadow-primary/25 transition-all"
            >
              <Plus size={16} /> Guardar Dinheiro (+ Aporte)
            </button>
            <button
              onClick={() => handleOpenDeposit('resgate')}
              className="py-3 bg-surface hover:bg-surface/80 border border-border text-gray-300 hover:text-rose-400 rounded-2xl text-xs font-bold flex items-center justify-center gap-2 transition-all"
            >
              <Minus size={16} /> Resgatar Dinheiro (- Saque)
            </button>
          </div>

          {/* Histórico de Movimentações (Entradas e Saídas do Cofrinho) */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
              <Clock size={14} className="text-primary" /> Histórico de Movimentações ({transactions.length})
            </h3>

            {transactions.length === 0 ? (
              <div className="py-8 text-center text-gray-500 text-xs bg-surface/40 rounded-2xl border border-dashed border-border">
                Nenhum aporte ou resgate registrado ainda. Comece guardando seu primeiro valor!
              </div>
            ) : (
              <div className="space-y-2">
                {transactions.map((t) => (
                  <div
                    key={t.id}
                    className="p-3.5 bg-surface/70 border border-border/80 rounded-2xl flex items-center justify-between gap-3 hover:bg-surface transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                          t.tipo === 'deposito'
                            ? 'bg-emerald-500/10 text-emerald-400'
                            : 'bg-rose-500/10 text-rose-400'
                        }`}
                      >
                        {t.tipo === 'deposito' ? <ArrowDownRight size={18} /> : <ArrowUpRight size={18} />}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-white capitalize">
                            {t.tipo === 'deposito' ? 'Aporte Guardado' : 'Resgate Efetuado'}
                          </span>
                          <span className="text-[10px] text-gray-500">
                            {format(new Date(t.data + 'T00:00:00'), "d 'de' MMM, yyyy", { locale: ptBR })}
                          </span>
                        </div>
                        {t.observacoes && (
                          <p className="text-xs text-gray-400">{t.observacoes}</p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span
                        className={`text-sm font-bold ${
                          t.tipo === 'deposito' ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {t.tipo === 'deposito' ? '+' : '-'} R${' '}
                        {Number(t.valor).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </span>
                      <button
                        onClick={() => handleDeleteTransaction(t.id)}
                        className="p-1.5 text-gray-500 hover:text-rose-400 rounded-lg hover:bg-background transition-colors"
                        title="Excluir movimentação"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {isDepositModalOpen && (
        <GoalDepositModal
          goal={goal}
          defaultType={depositType}
          onClose={() => setIsDepositModalOpen(false)}
        />
      )}

      {isEditModalOpen && (
        <GoalModal
          goal={goal}
          onClose={() => setIsEditModalOpen(false)}
        />
      )}
    </div>
  )
}
