import { supabase } from '../lib/supabaseClient'
import type { Database } from '../types/database.types'

export type Vehicle = Database['public']['Tables']['vehicles']['Row']
export type VehicleLog = Database['public']['Tables']['vehicle_logs']['Row']
export type Maintenance = Database['public']['Tables']['maintenances']['Row']

export const vehicleService = {
  async getVehicles() {
    const { data, error } = await (supabase.from('vehicles') as any)
      .select('*')
      .order('created_at', { ascending: false })
    
    if (error) throw error
    return data
  },

  async getVehicleById(id: string) {
    const { data, error } = await (supabase.from('vehicles') as any)
      .select('*')
      .eq('id', id)
      .single()
    
    if (error) throw error
    return data
  },

  async createVehicle(vehicle: Database['public']['Tables']['vehicles']['Insert']) {
    const { data, error } = await (supabase.from('vehicles') as any)
      .insert(vehicle)
      .select()
      .single()
    
    if (error) throw error
    return data
  },

  async updateVehicle(id: string, updates: Database['public']['Tables']['vehicles']['Update']) {
    const { data, error } = await (supabase.from('vehicles') as any)
      .update(updates)
      .eq('id', id)
      .select()
      .single()
    
    if (error) throw error
    return data
  },

  async deleteVehicle(id: string) {
    const { error } = await (supabase.from('vehicles') as any)
      .delete()
      .eq('id', id)
    
    if (error) throw error
  },

  async getVehicleLogs(vehicleId: string) {
    const { data, error } = await (supabase.from('vehicle_logs') as any)
      .select('*')
      .eq('vehicle_id', vehicleId)
      .order('data', { ascending: false })
    
    if (error) throw error
    return data
  },

  async addVehicleLog(log: Database['public']['Tables']['vehicle_logs']['Insert']) {
    const { data, error } = await (supabase.from('vehicle_logs') as any)
      .insert(log)
      .select()
      .single()
    
    if (error) throw error
    return data
  },

  async deleteVehicleLog(id: string) {
    const { error } = await (supabase.from('vehicle_logs') as any)
      .delete()
      .eq('id', id)
    
    if (error) throw error
  },

  async updateVehicleLog(id: string, updates: Database['public']['Tables']['vehicle_logs']['Update']) {
    const { data, error } = await (supabase.from('vehicle_logs') as any)
      .update(updates)
      .eq('id', id)
      .select()
      .single()
    
    if (error) throw error
    return data
  },

  async getVehicleExpenses(vehicleId?: string) {
    let query = supabase.from('vehicle_logs').select('valor') as any

    if (vehicleId) {
      query = query.eq('vehicle_id', vehicleId)
    }
    
    const { data, error } = await query
    
    if (error) throw error
    
    const total = (data as Array<{ valor: number | null }>).reduce((acc, curr) => acc + (curr.valor || 0), 0)
    return total
  },

  // Maintenance functions
  async getMaintenances(vehicleId: string) {
    const { data, error } = await (supabase.from('maintenances') as any)
      .select('*')
      .eq('vehicle_id', vehicleId)
      .order('date', { ascending: false })
    
    if (error) throw error
    return data
  },

  async addMaintenance(maintenance: Database['public']['Tables']['maintenances']['Insert']) {
    const { data, error } = await (supabase.from('maintenances') as any)
      .insert(maintenance)
      .select()
      .single()
    
    if (error) throw error
    return data
  },

  async updateMaintenance(id: string, updates: Database['public']['Tables']['maintenances']['Update']) {
    const { data, error } = await (supabase.from('maintenances') as any)
      .update(updates)
      .eq('id', id)
      .select()
      .single()
    
    if (error) throw error
    return data
  },

  async deleteMaintenance(id: string) {
    const { error } = await (supabase.from('maintenances') as any)
      .delete()
      .eq('id', id)
    
    if (error) throw error
  }
}
