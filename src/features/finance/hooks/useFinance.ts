import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  financeService,
  type FinanceFilters,
  type TransactionInsert,
  type TransactionUpdate,
  type FixedExpenseInsert,
  type FixedExpenseUpdate
} from '../../../services/financeService'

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

export function useMonthlyDashboard(yearMonth: string) {
  return useQuery({
    queryKey: ['finance-monthly', yearMonth],
    queryFn: () => financeService.getMonthlyDashboard(yearMonth),
  })
}
