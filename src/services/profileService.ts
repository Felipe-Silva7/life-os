import { supabase } from '../lib/supabaseClient'
import type { Database } from '../types/database.types'

export type Profile = Database['public']['Tables']['profiles']['Row']

export const profileService = {
  async getProfile(userId: string) {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single()
    
    if (error) throw error
    return data
  },

  async updateProfile(userId: string, updates: Database['public']['Tables']['profiles']['Update']) {
    const { data, error } = await supabase
      .from('profiles')
      .upsert({ id: userId, ...updates } as any)
      .select()
      .single()
    
    if (error) throw error
    return data
  }
}
