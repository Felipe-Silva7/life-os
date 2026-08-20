import { useState } from 'react'
import { Plus, Edit2, Trash2, CalendarClock, CheckCircle, Clock } from 'lucide-react'
import { type FixedExpense } from '../../../services/financeService'
import { useFixedExpenses, useDeleteFixedExpense, useAddTransaction } from '../hooks/useFinance'
import { useFinanceCategories } from '../hooks/useFinanceCategories'
import { FixedExpenseModal } from './FixedExpenseModal'
import { useAuth } from '../../../context/AuthContext'
import { getTodayDateString } from '../../../utils/dateUtils'

export function FixedExpensesManager() {
  const { user } = useAuth()
  const { data: fixedExpenses, isLoading } = useFixedExpenses()
  const deleteFixedExpense = useDeleteFixedExpense()
  const addTransaction = useAddTransaction()
  const { getCategory } = useFinanceCategories()

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingExpense, setEditingExpense] = useState<FixedExpense | null>(null)
  const [payingExpense, setPayingExpense] = useState<FixedExpense | null>(null)

  const handleEdit = (expense: FixedExpense) => {
    setEditingExpense(expense)
    setIsModalOpen(true)
  }

  const handleDelete = async (id: string) => {
    if (confirm('Tem certeza que deseja excluir este gasto fixo?')) {
      await deleteFixedExpense.mutateAsync(id)
    }
  }

  const handleQuickPay = async (expense: FixedExpense) => {
    if (!user) return
    const today = getTodayDateString()

    await addTransaction.mutateAsync({
      user_id: user.id,
      tipo: 'despesa',
      descricao: `${expense.nome} (${expense.frequencia === 'semanal' ? 'Semanal' : 'Mensal'})`,
      valor: Number(expense.valor),
      categoria: expense.categoria,
      data: today,
      status: 'pago',
      fixed_expense_id: expense.id,
      metodo_pagamento: 'pix',
      observacoes: expense.observacoes
    })

    setPayingExpense(null)
  }

  if (isLoading) {
    return <div className="p-4 text-center text-gray-500 text-sm">Carregando gastos fixos...</div>
  }

  const totalMensal = fixedExpenses?.reduce((sum, f) => {
    if (!f.ativo) return sum
    const val = f.frequencia === 'semanal' ? Number(f.valor) * 4 : Number(f.valor)
    return sum + val
  }, 0) || 0

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-base font-semibold text-white">Gastos Fixos & Recorrentes</h2>
          <p className="text-xs text-gray-400">
            Total comprometido/mês:{' '}
            <span className="font-bold text-rose-400">
              R$ {totalMensal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </span>
          </p>
        </div>
        <button
          onClick={() => {
            setEditingExpense(null)
            setIsModalOpen(true)
          }}
          className="px-3 py-1.5 bg-primary text-white text-xs font-semibold rounded-xl hover:bg-primaryHover transition-colors flex items-center gap-1.5 shadow-md shadow-primary/20"
        >
          <Plus size={14} /> Novo Fixo
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {fixedExpenses?.length === 0 ? (
          <div className="col-span-full text-center py-8 glass-card text-gray-500 text-xs">
            Nenhum gasto fixo cadastrado. Cadastre aluguel, internet, contas recorrentes!
          </div>
        ) : (
          fixedExpenses?.map(expense => {
            const cat = getCategory(expense.categoria)
            return (
              <div
                key={expense.id}
                className={`glass-card p-4 flex items-center justify-between transition-all ${
                  expense.ativo ? 'border-border' : 'opacity-50 border-dashed border-gray-700'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center text-white"
                    style={{ backgroundColor: `${cat.color || '#6366f1'}20`, color: cat.color || '#6366f1' }}
                  >
                    <CalendarClock size={20} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-semibold text-sm text-white">{expense.nome}</h4>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/5 text-gray-400 uppercase font-medium">
                        {expense.frequencia}
                      </span>
                    </div>
                    <p className="text-xs text-gray-400">
                      Vence dia {expense.dia_vencimento} • {cat.label.split('(')[0].trim()}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col items-end gap-1.5">
                  <span className="text-sm font-bold text-rose-400">
                    R$ {Number(expense.valor).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </span>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleQuickPay(expense)}
                      className="p-1 px-2 text-[11px] bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 rounded-lg flex items-center gap-1 transition-colors"
                      title="Registrar pagamento deste mês"
                    >
                      <CheckCircle size={12} /> Pagar
                    </button>
                    <button
                      onClick={() => handleEdit(expense)}
                      className="p-1 text-gray-400 hover:text-white transition-colors"
                      title="Editar"
                    >
                      <Edit2 size={14} />
                    </button>
                    <button
                      onClick={() => handleDelete(expense.id)}
                      className="p-1 text-gray-400 hover:text-rose-400 transition-colors"
                      title="Excluir"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            )
          })
        )}
      </div>

      {isModalOpen && (
        <FixedExpenseModal
          expense={editingExpense}
          onClose={() => {
            setIsModalOpen(false)
            setEditingExpense(null)
          }}
        />
      )}
    </div>
  )
}
