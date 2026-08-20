import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  financeService,
  type FinanceFilters,
  type TransactionInsert,
  type TransactionUpdate,
  type FixedExpenseInsert,
  type FixedExpenseUpdate,
  type FinancialGoalInsert,
  type FinancialGoalUpdate,
  type FinancialGoalTransactionInsert
} from '../../../services/financeService'

// === GASTOS FIXOS ===
export function useFixedExpenses() {
  return useQuery({
    queryKey: ['fixed-expenses'],
    queryFn: () => financeService.getFixedExpenses(),
  })
}

export function useAddFixedExpense() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (expense: FixedExpenseInsert) => financeService.addFixedExpense(expense),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['fixed-expenses'] })
      queryClient.invalidateQueries({ queryKey: ['finance-monthly'] })
    },
  })
}

export function useUpdateFixedExpense() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: FixedExpenseUpdate }) =>
      financeService.updateFixedExpense(id, updates),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['fixed-expenses'] })
      queryClient.invalidateQueries({ queryKey: ['finance-monthly'] })
    },
  })
}

export function useDeleteFixedExpense() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => financeService.deleteFixedExpense(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['fixed-expenses'] })
      queryClient.invalidateQueries({ queryKey: ['finance-monthly'] })
    },
  })
}

// === TRANSAÇÕES ===
export function useTransactions(filters?: FinanceFilters) {
  return useQuery({
    queryKey: ['transactions', filters],
    queryFn: () => financeService.getTransactions(filters),
  })
}

export function useAddTransaction() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (transaction: TransactionInsert) => financeService.addTransaction(transaction),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] })
      queryClient.invalidateQueries({ queryKey: ['finance-monthly'] })
    },
  })
}

export function useUpdateTransaction() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: TransactionUpdate }) =>
      financeService.updateTransaction(id, updates),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] })
      queryClient.invalidateQueries({ queryKey: ['finance-monthly'] })
    },
  })
}

export function useDeleteTransaction() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => financeService.deleteTransaction(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] })
      queryClient.invalidateQueries({ queryKey: ['finance-monthly'] })
    },
  })
}

// === OBJETIVOS FINANCEIROS & COFRINHOS ===
export function useGoals() {
  return useQuery({
    queryKey: ['financial-goals'],
    queryFn: () => financeService.getGoals(),
  })
}

export function useGoal(id: string) {
  return useQuery({
    queryKey: ['financial-goals', id],
    queryFn: () => financeService.getGoalById(id),
    enabled: !!id,
  })
}

export function useCreateGoal() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (goal: FinancialGoalInsert) => financeService.createGoal(goal),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['financial-goals'] })
    },
  })
}

export function useUpdateGoal() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: FinancialGoalUpdate }) =>
      financeService.updateGoal(id, updates),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['financial-goals'] })
      queryClient.invalidateQueries({ queryKey: ['financial-goals', variables.id] })
    },
  })
}

export function useDeleteGoal() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => financeService.deleteGoal(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['financial-goals'] })
    },
  })
}

export function useAddGoalTransaction() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (transaction: FinancialGoalTransactionInsert) =>
      financeService.addGoalTransaction(transaction),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['financial-goals'] })
      queryClient.invalidateQueries({ queryKey: ['financial-goals', variables.goal_id] })
    },
  })
}

export function useDeleteGoalTransaction() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ transactionId, goalId }: { transactionId: string; goalId: string }) =>
      financeService.deleteGoalTransaction(transactionId, goalId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['financial-goals'] })
      queryClient.invalidateQueries({ queryKey: ['financial-goals', variables.goalId] })
    },
  })
}

// === RESUMO MENSAL ===
export function useMonthlyDashboard(yearMonth: string) {
  return useQuery({
    queryKey: ['finance-monthly', yearMonth],
    queryFn: () => financeService.getMonthlySummary(yearMonth),
  })
}
