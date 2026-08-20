import { supabase } from '../lib/supabaseClient'
import type { Database } from '../types/database.types'

export type HealthHabit = Database['public']['Tables']['health_habits']['Row']
export type HealthActivity = Database['public']['Tables']['health_activities']['Row']

export const healthService = {
  async getHabitsByDate(date: string) {
    const { data, error } = await (supabase.from('health_habits') as any)
      .select('*')
      .eq('data', date)
      .maybeSingle()
    
    if (error) throw error
    return data as HealthHabit | null
  },

  async upsertHabit(habit: Database['public']['Tables']['health_habits']['Insert']) {
    const { data, error } = await (supabase.from('health_habits') as any)
      .upsert(habit, { onConflict: 'user_id, data' })
      .select()
      .single()
    
    if (error) throw error
    return data as HealthHabit
  },

  async toggleHabit(field: 'creatina' | 'treino' | 'pedal' | 'whey' | 'leitura_feita', date: string, userId: string) {
    const current = await this.getHabitsByDate(date)
    const currentValue = current ? !!current[field] : false
    
    return this.upsertHabit({
      ...(current || {}),
      user_id: userId,
      data: date,
      [field]: !currentValue
    })
  },

  async updateWaterIntake(litros: number, date: string, userId: string) {
    const current = await this.getHabitsByDate(date)
    return this.upsertHabit({
      ...(current || {}),
      user_id: userId,
      data: date,
      agua_litros: Math.max(0, Number(litros.toFixed(1)))
    })
  },

  async getActivities() {
    const { data, error } = await (supabase.from('health_activities') as any)
      .select('*')
      .order('data', { ascending: false })
      .limit(10)
    
    if (error) throw error
    return data as HealthActivity[]
  },

  async addActivity(activity: Database['public']['Tables']['health_activities']['Insert']) {
    const { data, error } = await (supabase.from('health_activities') as any)
      .insert(activity)
      .select()
      .single()
    
    if (error) throw error
    return data as HealthActivity
  },
  
  async getHabitHistory() {
    const { data, error } = await (supabase.from('health_habits') as any)
      .select('*')
      .order('data', { ascending: false })
      .limit(365)
    
    if (error) throw error
    return data as HealthHabit[]
  }
}
