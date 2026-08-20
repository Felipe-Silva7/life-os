import { supabase } from '../lib/supabaseClient'
import type { Database } from '../types/database.types'

export type FixedExpense = Database['public']['Tables']['financial_fixed_expenses']['Row']
export type FixedExpenseInsert = Database['public']['Tables']['financial_fixed_expenses']['Insert']
export type FixedExpenseUpdate = Database['public']['Tables']['financial_fixed_expenses']['Update']

export type Transaction = Database['public']['Tables']['financial_transactions']['Row']
export type TransactionInsert = Database['public']['Tables']['financial_transactions']['Insert']
export type TransactionUpdate = Database['public']['Tables']['financial_transactions']['Update']

export interface FinanceFilters {
  startDate?: string
  endDate?: string
  tipo?: 'receita' | 'despesa' | 'todos'
  categoria?: string
  status?: 'pago' | 'pendente' | 'agendado' | 'todos'
  search?: string
}

export interface MonthlyFinancialSummary {
  totalReceitas: number
  totalDespesas: number
  saldoLiquido: number
  totalFixosMes: number
  totalFixosPendentes: number
  categoriasDespesa: { categoria: string; total: number; percentual: number }[]
  despesasPorDia: { data: string; total: number }[]
  fluxoMensal: { mes: string; receitas: number; despesas: number; saldo: number }[]
}

export const FINANCE_CATEGORIES = [
  { id: 'moradia', label: 'Moradia (Aluguel, Luz, Água)', icon: 'Home', color: '#6366f1' },
  { id: 'alimentacao', label: 'Alimentação & Mercado', icon: 'Utensils', color: '#10b981' },
  { id: 'transporte', label: 'Transporte & Veículos', icon: 'Car', color: '#3b82f6' },
  { id: 'saude', label: 'Saúde & Suplementação', icon: 'Activity', color: '#ec4899' },
  { id: 'educacao', label: 'Educação & Livros', icon: 'BookOpen', color: '#f59e0b' },
  { id: 'lazer', label: 'Lazer & Viagens', icon: 'Smile', color: '#8b5cf6' },
  { id: 'assinaturas', label: 'Assinaturas & Serviços', icon: 'CreditCard', color: '#14b8a6' },
  { id: 'investimentos', label: 'Investimentos & Reserva', icon: 'TrendingUp', color: '#06b6d4' },
  { id: 'trabalho', label: 'Trabalho / Salário', icon: 'Briefcase', color: '#22c55e' },
  { id: 'outros', label: 'Outros / Diversos', icon: 'MoreHorizontal', color: '#71717a' },
]

export const financeService = {
  // === GASTOS FIXOS ===
  async getFixedExpenses() {
    const { data, error } = await (supabase.from('financial_fixed_expenses') as any)
      .select('*')
      .order('dia_vencimento', { ascending: true })
    
    if (error) throw error
    return data as FixedExpense[]
  },

  async addFixedExpense(expense: FixedExpenseInsert) {
    const { data, error } = await (supabase.from('financial_fixed_expenses') as any)
      .insert(expense)
      .select()
      .single()
    
    if (error) throw error
    return data as FixedExpense
  },

  async updateFixedExpense(id: string, updates: FixedExpenseUpdate) {
    const { data, error } = await (supabase.from('financial_fixed_expenses') as any)
      .update(updates)
      .eq('id', id)
      .select()
      .single()
    
    if (error) throw error
    return data as FixedExpense
  },

  async deleteFixedExpense(id: string) {
    const { error } = await (supabase.from('financial_fixed_expenses') as any)
      .delete()
      .eq('id', id)
    
    if (error) throw error
  },

  // === TRANSAÇÕES ===
  async getTransactions(filters?: FinanceFilters) {
    let query = supabase.from('financial_transactions').select('*') as any

    if (filters?.startDate) {
      query = query.gte('data', filters.startDate)
    }
    if (filters?.endDate) {
      query = query.lte('data', filters.endDate)
    }
    if (filters?.tipo && filters.tipo !== 'todos') {
      query = query.eq('tipo', filters.tipo)
    }
    if (filters?.categoria && filters.categoria !== 'todas') {
      query = query.eq('categoria', filters.categoria)
    }
    if (filters?.status && filters.status !== 'todos') {
      query = query.eq('status', filters.status)
    }

    const { data, error } = await query.order('data', { ascending: false }).order('created_at', { ascending: false })
    
    if (error) throw error
    return data as Transaction[]
  },

  async addTransaction(transaction: TransactionInsert) {
    const { data, error } = await (supabase.from('financial_transactions') as any)
      .insert(transaction)
      .select()
      .single()
    
    if (error) throw error
    return data as Transaction
  },

  async updateTransaction(id: string, updates: TransactionUpdate) {
    const { data, error } = await (supabase.from('financial_transactions') as any)
      .update(updates)
      .eq('id', id)
      .select()
      .single()
    
    if (error) throw error
    return data as Transaction
  },

  async deleteTransaction(id: string) {
    const { error } = await (supabase.from('financial_transactions') as any)
      .delete()
      .eq('id', id)
    
    if (error) throw error
  },

  // === RESUMO & CÁLCULOS ===
  async getMonthlyDashboard(yearMonth: string): Promise<MonthlyFinancialSummary> {
    const [year, month] = yearMonth.split('-')
    const startOfMonth = `${year}-${month}-01`
    const lastDay = new Date(Number(year), Number(month), 0).getDate()
    const endOfMonth = `${year}-${month}-${String(lastDay).padStart(2, '0')}`

    const [transactionsRes, fixedExpensesRes] = await Promise.all([
      (supabase.from('financial_transactions') as any)
        .select('*')
        .gte('data', startOfMonth)
        .lte('data', endOfMonth),
      (supabase.from('financial_fixed_expenses') as any)
        .select('*')
        .eq('ativo', true)
    ])

    if (transactionsRes.error) throw transactionsRes.error
    if (fixedExpensesRes.error) throw fixedExpensesRes.error

    const transactions = (transactionsRes.data || []) as Transaction[]
    const fixedExpenses = (fixedExpensesRes.data || []) as FixedExpense[]

    let totalReceitas = 0
    let totalDespesas = 0
    const catMap: Record<string, number> = {}
    const dayMap: Record<string, number> = {}

    transactions.forEach(t => {
      const val = Number(t.valor) || 0
      if (t.tipo === 'receita') {
        if (t.status === 'pago') totalReceitas += val
      } else {
        totalDespesas += val
        catMap[t.categoria] = (catMap[t.categoria] || 0) + val
        const d = t.data
        dayMap[d] = (dayMap[d] || 0) + val
      }
    })

    // Calcular fixos mensais
    let totalFixosMes = 0
    let totalFixosPendentes = 0

    fixedExpenses.forEach(f => {
      const val = f.frequencia === 'semanal' ? Number(f.valor) * 4 : Number(f.valor)
      totalFixosMes += val
      
      // Checar se já há transação associada a este fixo neste mês
      const paid = transactions.some(t => t.fixed_expense_id === f.id && t.status === 'pago')
      if (!paid) {
        totalFixosPendentes += val
      }
    })

    const saldoLiquido = totalReceitas - totalDespesas

    const categoriasDespesa = Object.entries(catMap).map(([categoria, total]) => ({
      categoria,
      total,
      percentual: totalDespesas > 0 ? Math.round((total / totalDespesas) * 100) : 0
    })).sort((a, b) => b.total - a.total)

    const despesasPorDia = Object.entries(dayMap).map(([data, total]) => ({
      data,
      total
    })).sort((a, b) => a.data.localeCompare(b.data))

    // Carregar histórico de 6 meses para o gráfico de fluxo
    const fluxoMensal: { mes: string; receitas: number; despesas: number; saldo: number }[] = []
    const sixMonthsAgo = new Date(Number(year), Number(month) - 6, 1).toISOString().split('T')[0]

    const { data: pastTransactions } = await (supabase.from('financial_transactions') as any)
      .select('*')
      .gte('data', sixMonthsAgo)
      .lte('data', endOfMonth)

    if (pastTransactions) {
      const monthsMap: Record<string, { receitas: number; despesas: number }> = {}
      pastTransactions.forEach((pt: Transaction) => {
        const ym = pt.data.substring(0, 7) // 'YYYY-MM'
        if (!monthsMap[ym]) monthsMap[ym] = { receitas: 0, despesas: 0 }
        const val = Number(pt.valor) || 0
        if (pt.tipo === 'receita') {
          monthsMap[ym].receitas += val
        } else {
          monthsMap[ym].despesas += val
        }
      })

      Object.entries(monthsMap).sort().forEach(([mes, vals]) => {
        fluxoMensal.push({
          mes,
          receitas: vals.receitas,
          despesas: vals.despesas,
          saldo: vals.receitas - vals.despesas
        })
      })
    }

    return {
      totalReceitas,
      totalDespesas,
      saldoLiquido,
      totalFixosMes,
      totalFixosPendentes,
      categoriasDespesa,
      despesasPorDia,
      fluxoMensal
    }
  }
}
