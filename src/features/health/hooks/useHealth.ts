import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { healthService } from '../../../services/healthService'
import type { HealthHabit, HealthActivity } from '../../../services/healthService'

export function useHealthHabits(date: string) {
  return useQuery<HealthHabit | null>({
    queryKey: ['healthHabits', date],
    queryFn: () => healthService.getHabitsByDate(date),
  })
}

export function useUpdateHabit() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: healthService.upsertHabit,
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['healthHabits', variables.data] })
      queryClient.invalidateQueries({ queryKey: ['healthHistory'] }) // Para streak
    },
  })
}

export function useHealthActivities() {
  return useQuery<HealthActivity[]>({
    queryKey: ['healthActivities'],
    queryFn: healthService.getActivities,
  })
}

export function useAddActivity() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: healthService.addActivity,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['healthActivities'] })
    },
  })
}

export function useHealthHistory() {
  return useQuery<HealthHabit[]>({
    queryKey: ['healthHistory'],
    queryFn: healthService.getHabitHistory,
  })
}
