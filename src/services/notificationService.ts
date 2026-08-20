import { supabase } from '../lib/supabaseClient'
import type { Database } from '../types/database.types'

export type NotificationSettings = Database['public']['Tables']['user_notifications_settings']['Row']
export type NotificationSettingsInsert = Database['public']['Tables']['user_notifications_settings']['Insert']

export interface PendingAlert {
  id: string
  title: string
  message: string
  type: 'creatina' | 'whey' | 'treino' | 'leitura' | 'financeiro' | 'veiculo'
  path: string
  icon: string
}

export const notificationService = {
  async requestPermission(): Promise<boolean> {
    if (!('Notification' in window)) {
      console.warn('Este navegador não suporta notificações de desktop.')
      return false
    }

    if (Notification.permission === 'granted') {
      return true
    }

    if (Notification.permission !== 'denied') {
      const permission = await Notification.requestPermission()
      return permission === 'granted'
    }

    return false
  },

  hasPermission(): boolean {
    return 'Notification' in window && Notification.permission === 'granted'
  },

  sendNotification(title: string, options?: NotificationOptions) {
    if (this.hasPermission()) {
      try {
        const defaultOptions: NotificationOptions = {
          icon: '/pwa-192x192.png',
          badge: '/pwa-192x192.png',
          ...options
        }
        return new Notification(title, defaultOptions)
      } catch (err) {
        console.error('Erro ao enviar notificação:', err)
      }
    }
    return null
  },

  async getSettings(userId: string): Promise<NotificationSettings | null> {
    const { data, error } = await (supabase.from('user_notifications_settings') as any)
      .select('*')
      .eq('user_id', userId)
      .maybeSingle()
    
    if (error) throw error
    return data as NotificationSettings | null
  },

  async upsertSettings(settings: NotificationSettingsInsert): Promise<NotificationSettings> {
    const { data, error } = await (supabase.from('user_notifications_settings') as any)
      .upsert(settings, { onConflict: 'user_id' })
      .select()
      .single()
    
    if (error) throw error
    return data as NotificationSettings
  }
}
