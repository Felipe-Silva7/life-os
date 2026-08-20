import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  gymService,
  type WorkoutPlanInsert,
  type WorkoutPlanUpdate,
  type GymExerciseInsert,
  type GymExerciseUpdate,
  type WorkoutSessionInsert,
  type WorkoutLogInsert,
  type BodyMeasurementInsert
} from '../../../services/gymService'

export function useWorkoutPlans() {
  return useQuery({
    queryKey: ['workout-plans'],
    queryFn: () => gymService.getWorkoutPlans(),
  })
}

export function useWorkoutPlan(id: string) {
  return useQuery({
    queryKey: ['workout-plan', id],
    queryFn: () => gymService.getWorkoutPlanById(id),
    enabled: !!id,
  })
}

export function useCreateWorkoutPlan() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (plan: WorkoutPlanInsert) => gymService.createWorkoutPlan(plan),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workout-plans'] })
    },
  })
}

export function useUpdateWorkoutPlan() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: WorkoutPlanUpdate }) =>
      gymService.updateWorkoutPlan(id, updates),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['workout-plans'] })
      queryClient.invalidateQueries({ queryKey: ['workout-plan', variables.id] })
    },
  })
}

export function useDeleteWorkoutPlan() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => gymService.deleteWorkoutPlan(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workout-plans'] })
    },
  })
}

export function useAddExercise() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (exercise: GymExerciseInsert) => gymService.addExercise(exercise),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['workout-plan', variables.workout_plan_id] })
      queryClient.invalidateQueries({ queryKey: ['workout-plans'] })
    },
  })
}

export function useUpdateExercise() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, updates, workoutPlanId }: { id: string; updates: GymExerciseUpdate; workoutPlanId: string }) =>
      gymService.updateExercise(id, updates),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['workout-plan', variables.workoutPlanId] })
      queryClient.invalidateQueries({ queryKey: ['workout-plans'] })
    },
  })
}

export function useDeleteExercise() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, workoutPlanId }: { id: string; workoutPlanId: string }) =>
      gymService.deleteExercise(id),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['workout-plan', variables.workoutPlanId] })
      queryClient.invalidateQueries({ queryKey: ['workout-plans'] })
    },
  })
}

export function useCompleteWorkout() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      session,
      logs
    }: {
      session: WorkoutSessionInsert
      logs: Omit<WorkoutLogInsert, 'session_id'>[]
    }) => gymService.completeWorkoutSession(session, logs),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workout-sessions'] })
      queryClient.invalidateQueries({ queryKey: ['workout-plans'] })
      queryClient.invalidateQueries({ queryKey: ['health-habits'] })
      queryClient.invalidateQueries({ queryKey: ['health-history'] })
    },
  })
}

export function useWorkoutSessions(limit = 20) {
  return useQuery({
    queryKey: ['workout-sessions', limit],
    queryFn: () => gymService.getWorkoutSessions(limit),
  })
}

export function useExerciseProgress(exerciseName: string) {
  return useQuery({
    queryKey: ['exercise-progress', exerciseName],
    queryFn: () => gymService.getExerciseProgressHistory(exerciseName),
    enabled: !!exerciseName,
  })
}

export function useBodyMeasurements() {
  return useQuery({
    queryKey: ['body-measurements'],
    queryFn: () => gymService.getBodyMeasurements(),
  })
}

export function useAddBodyMeasurement() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (measurement: BodyMeasurementInsert) => gymService.addBodyMeasurement(measurement),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['body-measurements'] })
    },
  })
}

export function useDeleteBodyMeasurement() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => gymService.deleteBodyMeasurement(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['body-measurements'] })
    },
  })
}
