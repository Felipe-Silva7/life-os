import { supabase } from '../lib/supabaseClient'
import type { Database } from '../types/database.types'

export type Book = Database['public']['Tables']['library']['Row']

export const libraryService = {
  async getBooks() {
    const { data, error } = await (supabase.from('library') as any)
      .select('*')
      .order('created_at', { ascending: false })
    
    if (error) throw error
    return data
  },

  async addBook(book: Database['public']['Tables']['library']['Insert']) {
    const { data, error } = await (supabase.from('library') as any)
      .insert(book)
      .select()
      .single()
    
    if (error) throw error
    return data
  },

  async updateBook(id: string, updates: Database['public']['Tables']['library']['Update']) {
    const { data, error } = await (supabase.from('library') as any)
      .update(updates)
      .eq('id', id)
      .select()
      .single()
    
    if (error) throw error
    return data
  },

  async deleteBook(id: string) {
    const { error } = await (supabase.from('library') as any)
      .delete()
      .eq('id', id)
    
    if (error) throw error
  }
}
