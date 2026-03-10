import { supabase } from '../lib/supabaseClient'
import type { Database } from '../types/database.types'

export type HealthHabit = Database['public']['Tables']['health_habits']['Row']
export type HealthActivity = Database['public']['Tables']['health_activities']['Row']

export const healthService = {
  async getHabitsByDate(date: string) {
    const { data, error } = await (supabase.from('health_habits') as any)
      .select('*')
      .eq('data', date)
      .maybeSingle() // Pode não existir registro para o dia ainda
    
    if (error) throw error
    return data
  },

  async upsertHabit(habit: Database['public']['Tables']['health_habits']['Insert']) {
    // Como user_id e data são unique, upsert funciona bem
    const { data, error } = await (supabase.from('health_habits') as any)
      .upsert(habit, { onConflict: 'user_id, data' })
      .select()
      .single()
    
    if (error) throw error
    return data
  },

  async getActivities() {
    const { data, error } = await (supabase.from('health_activities') as any)
      .select('*')
      .order('data', { ascending: false })
      .limit(10)
    
    if (error) throw error
    return data
  },

  async addActivity(activity: Database['public']['Tables']['health_activities']['Insert']) {
    const { data, error } = await (supabase.from('health_activities') as any)
      .insert(activity)
      .select()
      .single()
    
    if (error) throw error
    return data
  },
  
  async getHabitHistory() {
    // Para calcular streak
    const { data, error } = await (supabase.from('health_habits') as any)
      .select('*')
      .order('data', { ascending: false })
      .limit(365)
    
    if (error) throw error
    return data
  }
}
