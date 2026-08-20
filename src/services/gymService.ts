import { supabase } from '../lib/supabaseClient'
import type { Database } from '../types/database.types'

export type WorkoutPlan = Database['public']['Tables']['gym_workout_plans']['Row']
export type WorkoutPlanInsert = Database['public']['Tables']['gym_workout_plans']['Insert']
export type WorkoutPlanUpdate = Database['public']['Tables']['gym_workout_plans']['Update']

export type GymExercise = Database['public']['Tables']['gym_exercises']['Row']
export type GymExerciseInsert = Database['public']['Tables']['gym_exercises']['Insert']
export type GymExerciseUpdate = Database['public']['Tables']['gym_exercises']['Update']

export type WorkoutSession = Database['public']['Tables']['gym_workout_sessions']['Row']
export type WorkoutSessionInsert = Database['public']['Tables']['gym_workout_sessions']['Insert']

export type WorkoutLog = Database['public']['Tables']['gym_workout_logs']['Row']
export type WorkoutLogInsert = Database['public']['Tables']['gym_workout_logs']['Insert']

export type BodyMeasurement = Database['public']['Tables']['gym_body_measurements']['Row']
export type BodyMeasurementInsert = Database['public']['Tables']['gym_body_measurements']['Insert']

export const MUSCLE_GROUPS = [
  'Peito',
  'Costas',
  'Pernas (Quadríceps/Posterior)',
  'Ombros',
  'Bíceps',
  'Tríceps',
  'Abdômen',
  'Panturrilha',
  'Trapézio',
  'Antebraço',
  'Cardio'
]

export const gymService = {
  // === FICHAS DE TREINO (WORKOUT PLANS) ===
  async getWorkoutPlans() {
    try {
      const { data, error } = await (supabase.from('gym_workout_plans') as any)
        .select('*, gym_exercises(*)')
        .order('ordem', { ascending: true })
        .order('created_at', { ascending: true })
      
      if (error) {
        console.warn('Tabela gym_workout_plans não encontrada ou inacessível:', error.message)
        return [] as (WorkoutPlan & { gym_exercises: GymExercise[] })[]
      }
      return (data || []) as (WorkoutPlan & { gym_exercises: GymExercise[] })[]
    } catch {
      return [] as (WorkoutPlan & { gym_exercises: GymExercise[] })[]
    }
  },

  async getWorkoutPlanById(id: string) {
    const { data, error } = await (supabase.from('gym_workout_plans') as any)
      .select('*, gym_exercises(*)')
      .eq('id', id)
      .single()
    
    if (error) throw error
    return data as (WorkoutPlan & { gym_exercises: GymExercise[] })
  },

  async createWorkoutPlan(plan: WorkoutPlanInsert) {
    const { data, error } = await (supabase.from('gym_workout_plans') as any)
      .insert(plan)
      .select()
      .single()
    
    if (error) throw error
    return data as WorkoutPlan
  },

  async updateWorkoutPlan(id: string, updates: WorkoutPlanUpdate) {
    const { data, error } = await (supabase.from('gym_workout_plans') as any)
      .update(updates)
      .eq('id', id)
      .select()
      .single()
    
    if (error) throw error
    return data as WorkoutPlan
  },

  async deleteWorkoutPlan(id: string) {
    const { error } = await (supabase.from('gym_workout_plans') as any)
      .delete()
      .eq('id', id)
    
    if (error) throw error
  },

  // === EXERCÍCIOS ===
  async getExercises(workoutPlanId: string) {
    const { data, error } = await (supabase.from('gym_exercises') as any)
      .select('*')
      .eq('workout_plan_id', workoutPlanId)
      .order('ordem', { ascending: true })
    
    if (error) throw error
    return data as GymExercise[]
  },

  async addExercise(exercise: GymExerciseInsert) {
    const { data, error } = await (supabase.from('gym_exercises') as any)
      .insert(exercise)
      .select()
      .single()
    
    if (error) throw error
    return data as GymExercise
  },

  async updateExercise(id: string, updates: GymExerciseUpdate) {
    const { data, error } = await (supabase.from('gym_exercises') as any)
      .update(updates)
      .eq('id', id)
      .select()
      .single()
    
    if (error) throw error
    return data as GymExercise
  },

  async deleteExercise(id: string) {
    const { error } = await (supabase.from('gym_exercises') as any)
      .delete()
      .eq('id', id)
    
    if (error) throw error
  },

  // === SESSÕES E LOGS DE EXECUÇÃO ===
  async completeWorkoutSession(
    sessionData: WorkoutSessionInsert,
    logsData: Omit<WorkoutLogInsert, 'session_id'>[]
  ) {
    // 1. Inserir a sessão
    const { data: session, error: sessionError } = await (supabase.from('gym_workout_sessions') as any)
      .insert(sessionData)
      .select()
      .single()
    
    if (sessionError) throw sessionError

    // 2. Inserir todos os logs das séries
    if (logsData.length > 0) {
      const logsWithSessionId = logsData.map(log => ({
        ...log,
        session_id: session.id
      }))

      const { error: logsError } = await (supabase.from('gym_workout_logs') as any)
        .insert(logsWithSessionId)
      
      if (logsError) throw logsError
    }

    // 3. Atualizar automaticamente a carga padrão dos exercícios com a maior carga feita hoje
    for (const log of logsData) {
      if (log.exercise_id && log.carga_kg > 0) {
        await (supabase.from('gym_exercises') as any)
          .update({ carga_padrao: log.carga_kg })
          .eq('id', log.exercise_id)
      }
    }

    // 4. Marcar o hábito de treino do dia como feito
    const today = sessionData.data || new Date().toISOString().split('T')[0]
    const { data: existingHabit } = await (supabase.from('health_habits') as any)
      .select('*')
      .eq('data', today)
      .maybeSingle()

    if (existingHabit) {
      await (supabase.from('health_habits') as any)
        .update({ treino: true })
        .eq('id', existingHabit.id)
    } else {
      await (supabase.from('health_habits') as any)
        .insert({
          user_id: sessionData.user_id,
          data: today,
          treino: true
        })
    }

    return session as WorkoutSession
  },

  async getWorkoutSessions(limit = 20) {
    try {
      const { data, error } = await (supabase.from('gym_workout_sessions') as any)
        .select('*, gym_workout_logs(*)')
        .order('data', { ascending: false })
        .order('created_at', { ascending: false })
        .limit(limit)
      
      if (error) {
        console.warn('Tabela gym_workout_sessions não encontrada ou inacessível:', error.message)
        return [] as (WorkoutSession & { gym_workout_logs: WorkoutLog[] })[]
      }
      return (data || []) as (WorkoutSession & { gym_workout_logs: WorkoutLog[] })[]
    } catch {
      return [] as (WorkoutSession & { gym_workout_logs: WorkoutLog[] })[]
    }
  },

  async getExerciseProgressHistory(exerciseName: string) {
    try {
      const { data, error } = await (supabase.from('gym_workout_logs') as any)
        .select('*, gym_workout_sessions(data)')
        .ilike('exercise_name', `%${exerciseName}%`)
        .order('created_at', { ascending: true })
      
      if (error) return []
      return data || []
    } catch {
      return []
    }
  },

  // === MEDIDAS CORPORAIS ===
  async getBodyMeasurements() {
    try {
      const { data, error } = await (supabase.from('gym_body_measurements') as any)
        .select('*')
        .order('data', { ascending: false })
      
      if (error) {
        console.warn('Tabela gym_body_measurements não encontrada ou inacessível:', error.message)
        return [] as BodyMeasurement[]
      }
      return (data || []) as BodyMeasurement[]
    } catch {
      return [] as BodyMeasurement[]
    }
  },

  async addBodyMeasurement(measurement: BodyMeasurementInsert) {
    const { data, error } = await (supabase.from('gym_body_measurements') as any)
      .insert(measurement)
      .select()
      .single()
    
    if (error) throw error
    return data as BodyMeasurement
  },

  async deleteBodyMeasurement(id: string) {
    const { error } = await (supabase.from('gym_body_measurements') as any)
      .delete()
      .eq('id', id)
    
    if (error) throw error
  }
}
