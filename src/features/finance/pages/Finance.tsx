import { useState } from 'react'
import {
  Plus,
  TrendingUp,
  TrendingDown,
  Calendar,
  Filter,
  Search,
  Trash2,
  Edit2,
  Layers,
  CalendarClock,
  PieChart,
  Target,
  ArrowUpRight,
  ArrowDownLeft,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  PiggyBank
} from 'lucide-react'
import { format, subMonths, addMonths } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { formatDateSafe } from '../../../utils/dateUtils'
import {
  FINANCE_CATEGORIES,
  type Transaction,
  type FinanceFilters,
  type FinancialGoal
} from '../../../services/financeService'
import {
  useTransactions,
  useMonthlyDashboard,
  useDeleteTransaction,
  useGoals
} from '../hooks/useFinance'
import { useFinanceCategories } from '../hooks/useFinanceCategories'
import { FinancialSummaryCard } from '../components/FinancialSummaryCard'
import { FinancialCharts } from '../components/FinancialCharts'
import { TransactionModal } from '../components/TransactionModal'
import { FixedExpensesManager } from '../components/FixedExpensesManager'
import { GoalCard } from '../components/GoalCard'
import { GoalModal } from '../components/GoalModal'
import { GoalDepositModal } from '../components/GoalDepositModal'
import { GoalDetailsModal } from '../components/GoalDetailsModal'

export function Finance() {
  const [currentDate, setCurrentDate] = useState(new Date())
  const yearMonth = format(currentDate, 'yyyy-MM')

  const [activeTab, setActiveTab] = useState<'visao_geral' | 'transacoes' | 'fixos' | 'objetivos'>('visao_geral')
  const [searchQuery, setSearchQuery] = useState('')
  const [filterTipo, setFilterTipo] = useState<'todos' | 'receita' | 'despesa'>('todos')
  const [filterCategoria, setFilterCategoria] = useState<string>('todas')
  const [filterStatus, setFilterStatus] = useState<string>('todos')

  const { categories, getCategory } = useFinanceCategories()

  // Modals de Transações
  const [isTransactionModalOpen, setIsTransactionModalOpen] = useState(false)
  const [transactionModalType, setTransactionModalType] = useState<'receita' | 'despesa'>('despesa')
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null)

  // Modals de Objetivos & Cofrinhos
  const [isGoalModalOpen, setIsGoalModalOpen] = useState(false)
  const [editingGoal, setEditingGoal] = useState<FinancialGoal | null>(null)
  const [depositGoal, setDepositGoal] = useState<FinancialGoal | null>(null)
  const [depositType, setDepositType] = useState<'deposito' | 'resgate'>('deposito')
  const [selectedGoalDetailsId, setSelectedGoalDetailsId] = useState<string | null>(null)

  // Queries
  const { data: summary, isLoading: isLoadingSummary } = useMonthlyDashboard(yearMonth)
  const { data: goals, isLoading: isLoadingGoals } = useGoals()
  
  const filters: FinanceFilters = {
    startDate: `${yearMonth}-01`,
    endDate: `${yearMonth}-31`,
    tipo: filterTipo !== 'todos' ? filterTipo : undefined,
    categoria: filterCategoria !== 'todas' ? filterCategoria : undefined,
    status: filterStatus !== 'todos' ? (filterStatus as any) : undefined
  }

  const { data: transactions, isLoading: isLoadingTransactions } = useTransactions(filters)
  const deleteTransaction = useDeleteTransaction()

  const handlePrevMonth = () => setCurrentDate(prev => subMonths(prev, 1))
  const handleNextMonth = () => setCurrentDate(prev => addMonths(prev, 1))
  const handleCurrentMonth = () => setCurrentDate(new Date())

  const filteredTransactions = transactions?.filter(t => {
    if (searchQuery && !t.descricao.toLowerCase().includes(searchQuery.toLowerCase())) {
      return false
    }
    return true
  }) || []

  const handleDeleteTransaction = async (id: string) => {
    if (confirm('Tem certeza que deseja excluir esta transação?')) {
      await deleteTransaction.mutateAsync(id)
    }
  }

  const openNewTransaction = (type: 'receita' | 'despesa') => {
    setEditingTransaction(null)
    setTransactionModalType(type)
    setIsTransactionModalOpen(true)
  }

  const openEditTransaction = (transaction: Transaction) => {
    setEditingTransaction(transaction)
    setTransactionModalType(transaction.tipo)
    setIsTransactionModalOpen(true)
  }

  // Ações de Objetivos
  const handleOpenDeposit = (goal: FinancialGoal, type: 'deposito' | 'resgate') => {
    setDepositGoal(goal)
    setDepositType(type)
  }

  // Cálculos de Objetivos
  const totalGuardadoCofrinhos = goals?.reduce((acc, g) => acc + (Number(g.valor_atual) || 0), 0) || 0
  const totalMetasCofrinhos = goals?.reduce((acc, g) => acc + (Number(g.valor_alvo) || 0), 0) || 0
  const totalConcluidos = goals?.filter(g => g.status === 'concluido' || (Number(g.valor_atual) >= Number(g.valor_alvo))).length || 0

  return (
    <div className="space-y-6 pb-24">
      {/* Header */}
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            Finance OS
          </h1>
          <p className="text-sm text-gray-400">Controle financeiro pessoal, cofrinhos e projeções</p>
        </div>

        {/* Date Selector and Action Buttons */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center bg-surface border border-border rounded-xl p-1">
            <button
              onClick={handlePrevMonth}
              className="p-1.5 hover:bg-white/5 rounded-lg text-gray-400 hover:text-white transition-colors"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              onClick={handleCurrentMonth}
              className="px-3 py-1 text-xs font-semibold text-white capitalize"
            >
              {format(currentDate, 'MMMM yyyy', { locale: ptBR })}
            </button>
            <button
              onClick={handleNextMonth}
              className="p-1.5 hover:bg-white/5 rounded-lg text-gray-400 hover:text-white transition-colors"
            >
              <ChevronRight size={16} />
            </button>
          </div>

          <button
            onClick={() => {
              setEditingGoal(null)
              setIsGoalModalOpen(true)
            }}
            className="px-3 py-2 bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 rounded-xl text-xs font-semibold hover:bg-indigo-500/20 transition-colors flex items-center gap-1.5"
          >
            <Target size={14} /> + Objetivo
          </button>

          <button
            onClick={() => openNewTransaction('receita')}
            className="px-3 py-2 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-xl text-xs font-semibold hover:bg-emerald-500/20 transition-colors flex items-center gap-1.5"
          >
            <ArrowDownLeft size={14} /> + Entrada
          </button>

          <button
            onClick={() => openNewTransaction('despesa')}
            className="px-3 py-2 bg-rose-500 text-white rounded-xl text-xs font-semibold hover:bg-rose-600 transition-colors flex items-center gap-1.5 shadow-md shadow-rose-500/20"
          >
            <ArrowUpRight size={14} /> + Saída
          </button>
        </div>
      </header>

      {/* Summary Cards */}
      <FinancialSummaryCard summary={summary} isLoading={isLoadingSummary} />

      {/* Navigation Tabs */}
      <div className="flex p-1 bg-surface rounded-xl border border-border overflow-x-auto">
        <button
          onClick={() => setActiveTab('visao_geral')}
          className={`flex-1 py-2 px-3 text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 transition-all shrink-0 ${
            activeTab === 'visao_geral'
              ? 'bg-primary text-white shadow-md'
              : 'text-gray-400 hover:text-white'
          }`}
        >
          <PieChart size={14} /> Visão Geral
        </button>
        <button
          onClick={() => setActiveTab('transacoes')}
          className={`flex-1 py-2 px-3 text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 transition-all shrink-0 ${
            activeTab === 'transacoes'
              ? 'bg-primary text-white shadow-md'
              : 'text-gray-400 hover:text-white'
          }`}
        >
          <Layers size={14} /> Transações ({filteredTransactions.length})
        </button>
        <button
          onClick={() => setActiveTab('objetivos')}
          className={`flex-1 py-2 px-3 text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 transition-all shrink-0 ${
            activeTab === 'objetivos'
              ? 'bg-primary text-white shadow-md'
              : 'text-gray-400 hover:text-white'
          }`}
        >
          <PiggyBank size={14} /> Objetivos & Cofrinhos ({goals?.length || 0})
        </button>
        <button
          onClick={() => setActiveTab('fixos')}
          className={`flex-1 py-2 px-3 text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 transition-all shrink-0 ${
            activeTab === 'fixos'
              ? 'bg-primary text-white shadow-md'
              : 'text-gray-400 hover:text-white'
          }`}
        >
          <CalendarClock size={14} /> Gastos Fixos
        </button>
      </div>

      {/* TAB CONTENT: Visão Geral */}
      {activeTab === 'visao_geral' && (
        <div className="space-y-6">
          <FinancialCharts summary={summary} isLoading={isLoadingSummary} />
          
          {/* Mini Seção de Objetivos no Overview */}
          {goals && goals.length > 0 && (
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                  <PiggyBank size={16} className="text-indigo-400" /> Cofrinhos em Andamento
                </h3>
                <button
                  onClick={() => setActiveTab('objetivos')}
                  className="text-xs text-primary hover:underline"
                >
                  Ver todos ({goals.length})
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {goals.slice(0, 2).map((goal) => (
                  <GoalCard
                    key={goal.id}
                    goal={goal}
                    onDeposit={(g) => handleOpenDeposit(g, 'deposito')}
                    onWithdraw={(g) => handleOpenDeposit(g, 'resgate')}
                    onOpenDetails={(g) => setSelectedGoalDetailsId(g.id)}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Transações Recentes */}
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <h3 className="text-sm font-semibold text-white">Transações Recentes</h3>
              <button
                onClick={() => setActiveTab('transacoes')}
                className="text-xs text-primary hover:underline"
              >
                Ver todas
              </button>
            </div>

            <div className="space-y-2">
              {filteredTransactions.slice(0, 5).map(t => {
                const cat = getCategory(t.categoria)
                const isIncome = t.tipo === 'receita'
                return (
                  <div key={t.id} className="glass-card p-3.5 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                          isIncome ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'
                        }`}
                      >
                        {isIncome ? <ArrowDownLeft size={18} /> : <ArrowUpRight size={18} />}
                      </div>
                      <div>
                        <p className="font-semibold text-sm text-white">{t.descricao}</p>
                        <p className="text-[11px] text-gray-400">
                          {formatDateSafe(t.data, 'dd/MM/yyyy')} • {cat.label.split('(')[0].trim()}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className={`font-bold text-sm ${isIncome ? 'text-emerald-400' : 'text-white'}`}>
                        {isIncome ? '+' : '-'} R$ {Number(t.valor).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </span>
                      <p className="text-[10px] text-gray-500 capitalize">{t.metodo_pagamento || 'pix'}</p>
                    </div>
                  </div>
                )
              })}
              {filteredTransactions.length === 0 && (
                <div className="text-center py-8 glass-card text-xs text-gray-500">
                  Nenhuma transação registrada neste mês.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB CONTENT: Objetivos & Cofrinhos */}
      {activeTab === 'objetivos' && (
        <div className="space-y-6">
          {/* Métricas de Cofrinho */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="glass-card p-4 rounded-2xl">
              <span className="text-xs text-gray-400 block">Total Guardado em Cofrinhos</span>
              <span className="text-xl font-bold text-emerald-400">
                R$ {totalGuardadoCofrinhos.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </span>
            </div>
            <div className="glass-card p-4 rounded-2xl">
              <span className="text-xs text-gray-400 block">Meta Total Acumulada</span>
              <span className="text-xl font-bold text-white">
                R$ {totalMetasCofrinhos.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </span>
            </div>
            <div className="glass-card p-4 rounded-2xl">
              <span className="text-xs text-gray-400 block">Objetivos Concluídos</span>
              <span className="text-xl font-bold text-indigo-400">
                {totalConcluidos} de {goals?.length || 0} metas
              </span>
            </div>
          </div>

          {/* Botão Novo Objetivo */}
          <div className="flex justify-between items-center">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <Target size={16} className="text-primary" /> Meus Cofrinhos & Metas
            </h3>
            <button
              onClick={() => {
                setEditingGoal(null)
                setIsGoalModalOpen(true)
              }}
              className="px-3.5 py-2 bg-primary hover:bg-primaryHover text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md shadow-primary/20 transition-all"
            >
              <Plus size={14} /> Novo Objetivo
            </button>
          </div>

          {/* Grid de Cards de Objetivos */}
          {isLoadingGoals ? (
            <div className="p-8 text-center text-xs text-gray-500">Carregando objetivos...</div>
          ) : !goals || goals.length === 0 ? (
            <div className="text-center py-12 glass-card rounded-3xl space-y-3 p-8 border border-dashed border-border">
              <div className="w-14 h-14 rounded-3xl bg-primary/10 text-primary flex items-center justify-center mx-auto">
                <PiggyBank size={28} />
              </div>
              <h4 className="text-base font-bold text-white">Nenhum objetivo cadastrado</h4>
              <p className="text-xs text-gray-400 max-w-sm mx-auto">
                Crie cofrinhos para juntar dinheiro para sua bicicleta nova, reserva de emergência, viagens ou qualquer sonho!
              </p>
              <button
                onClick={() => {
                  setEditingGoal(null)
                  setIsGoalModalOpen(true)
                }}
                className="px-4 py-2.5 bg-primary hover:bg-primaryHover text-white rounded-2xl text-xs font-bold transition-all inline-flex items-center gap-1.5 shadow-lg shadow-primary/25"
              >
                <Plus size={14} /> Criar Primeiro Objetivo
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {goals.map((goal) => (
                <GoalCard
                  key={goal.id}
                  goal={goal}
                  onDeposit={(g) => handleOpenDeposit(g, 'deposito')}
                  onWithdraw={(g) => handleOpenDeposit(g, 'resgate')}
                  onOpenDetails={(g) => setSelectedGoalDetailsId(g.id)}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB CONTENT: Transações (Extrato Completo) */}
      {activeTab === 'transacoes' && (
        <div className="space-y-4">
          {/* Filtros e Busca */}
          <div className="glass-card p-3.5 space-y-3">
            <div className="flex gap-2">
              <div className="flex-1 relative">
                <Search size={14} className="absolute left-3 top-3 text-gray-500" />
                <input
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="w-full bg-background border border-border rounded-xl pl-9 pr-3 py-2 text-xs text-white outline-none focus:border-primary"
                  placeholder="Buscar por descrição..."
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <select
                value={filterTipo}
                onChange={e => setFilterTipo(e.target.value as any)}
                className="bg-background border border-border rounded-xl p-2 text-xs text-white outline-none"
              >
                <option value="todos">Todos os tipos</option>
                <option value="despesa">Apenas Saídas</option>
                <option value="receita">Apenas Entradas</option>
              </select>

              <select
                value={filterCategoria}
                onChange={e => setFilterCategoria(e.target.value)}
                className="bg-background border border-border rounded-xl p-2 text-xs text-white outline-none"
              >
                <option value="todas">Todas as categorias</option>
                {categories.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.isCustom ? `⭐ ${c.label}` : c.label.split('(')[0].trim()}
                  </option>
                ))}
              </select>

              <select
                value={filterStatus}
                onChange={e => setFilterStatus(e.target.value)}
                className="bg-background border border-border rounded-xl p-2 text-xs text-white outline-none"
              >
                <option value="todos">Todos os status</option>
                <option value="pago">Pago / Recebido</option>
                <option value="pendente">Pendente</option>
                <option value="agendado">Agendado</option>
              </select>
            </div>
          </div>

          {/* Lista de Transações */}
          <div className="space-y-2">
            {isLoadingTransactions ? (
              <div className="p-8 text-center text-xs text-gray-500">Carregando transações...</div>
            ) : filteredTransactions.length === 0 ? (
              <div className="text-center py-12 glass-card text-xs text-gray-500">
                Nenhuma transação encontrada com os filtros selecionados.
              </div>
            ) : (
              filteredTransactions.map(t => {
                const cat = getCategory(t.categoria)
                const isIncome = t.tipo === 'receita'
                return (
                  <div key={t.id} className="glass-card p-3.5 flex items-center justify-between group">
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                          isIncome ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'
                        }`}
                      >
                        {isIncome ? <ArrowDownLeft size={20} /> : <ArrowUpRight size={20} />}
                      </div>
                      <div>
                        <h4 className="font-semibold text-sm text-white">{t.descricao}</h4>
                        <div className="flex items-center gap-2 text-[11px] text-gray-400">
                          <span>{formatDateSafe(t.data, 'dd/MM/yyyy')}</span>
                          <span>•</span>
                          <span className="px-2 py-0.5 rounded-md bg-white/5 text-gray-300">
                            {cat.label.split('(')[0].trim()}
                          </span>
                          {t.status === 'pendente' && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-400 font-medium">
                              Pendente
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <span className={`font-bold text-sm ${isIncome ? 'text-emerald-400' : 'text-white'}`}>
                          {isIncome ? '+' : '-'} R$ {Number(t.valor).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </span>
                        <p className="text-[10px] text-gray-500 uppercase">{t.metodo_pagamento || 'pix'}</p>
                      </div>

                      <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => openEditTransaction(t)}
                          className="p-1 text-gray-400 hover:text-white transition-colors"
                          title="Editar"
                        >
                          <Edit2 size={14} />
                        </button>
                        <button
                          onClick={() => handleDeleteTransaction(t.id)}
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
        </div>
      )}

      {/* TAB CONTENT: Gastos Fixos */}
      {activeTab === 'fixos' && <FixedExpensesManager />}

      {/* Modais de Transações */}
      {isTransactionModalOpen && (
        <TransactionModal
          transaction={editingTransaction}
          defaultType={transactionModalType}
          onClose={() => {
            setIsTransactionModalOpen(false)
            setEditingTransaction(null)
          }}
        />
      )}

      {/* Modais de Objetivos & Cofrinhos */}
      {isGoalModalOpen && (
        <GoalModal
          goal={editingGoal}
          onClose={() => {
            setIsGoalModalOpen(false)
            setEditingGoal(null)
          }}
        />
      )}

      {depositGoal && (
        <GoalDepositModal
          goal={depositGoal}
          defaultType={depositType}
          onClose={() => setDepositGoal(null)}
        />
      )}

      {selectedGoalDetailsId && (
        <GoalDetailsModal
          goalId={selectedGoalDetailsId}
          onClose={() => setSelectedGoalDetailsId(null)}
        />
      )}
    </div>
  )
}
