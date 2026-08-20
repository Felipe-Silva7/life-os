import { supabase } from '../lib/supabaseClient'
import type { Database } from '../types/database.types'

export type Book = Database['public']['Tables']['library']['Row']
export type BookStatus = Book['status']
export type ReadingSession = Database['public']['Tables']['reading_sessions']['Row']
export type ReadingSessionInsert = Database['public']['Tables']['reading_sessions']['Insert']
export type ReadingQuote = Database['public']['Tables']['reading_quotes']['Row']
export type ReadingQuoteInsert = Database['public']['Tables']['reading_quotes']['Insert']

export interface ReadingStats {
  totalLivrosLidos: number
  totalLivrosLendo: number
  totalPaginasLidas: number
  mediaAvaliacao: number
  diasComLeitura: number
}

export const libraryService = {
  async getBooks(status?: BookStatus) {
    let query = supabase.from('library').select('*') as any

    if (status) {
      query = query.eq('status', status)
    }

    const { data, error } = await query
      .order('created_at', { ascending: false })
    
    if (error) {
      if (error.code === '42P01' || error.message?.includes('does not exist') || (error as any).status === 404) {
        console.warn('Tabela library não encontrada ou inacessível:', error.message)
        return [] as Book[]
      }
      throw error
    }
    return data as Book[]
  },

  async getBookById(id: string) {
    const { data, error } = await (supabase.from('library') as any)
      .select('*, reading_sessions(*), reading_quotes(*)')
      .eq('id', id)
      .single()
    
    if (error) throw error
    return data as (Book & { reading_sessions: ReadingSession[]; reading_quotes: ReadingQuote[] })
  },

  async addBook(book: Database['public']['Tables']['library']['Insert']) {
    const { data, error } = await (supabase.from('library') as any)
      .insert(book)
      .select()
      .single()
    
    if (error) throw error
    return data as Book
  },

  async updateBook(id: string, updates: Database['public']['Tables']['library']['Update']) {
    const { data, error } = await (supabase.from('library') as any)
      .update(updates)
      .eq('id', id)
      .select()
      .single()
    
    if (error) throw error
    return data as Book
  },

  async deleteBook(id: string) {
    const { error } = await (supabase.from('library') as any)
      .delete()
      .eq('id', id)
    
    if (error) throw error
  },

  async moveBookToReading(id: string) {
    const { data, error } = await (supabase.from('library') as any)
      .update({ status: 'lendo', start_date: new Date().toISOString().split('T')[0] })
      .eq('id', id)
      .select()
      .single()
    
    if (error) throw error
    return data as Book
  },

  // === SESSÕES DE LEITURA (LOGS DE PÁGINAS) ===
  async getReadingSessions(bookId?: string) {
    let query = supabase.from('reading_sessions').select('*, library(titulo, autor, capa_url)') as any

    if (bookId) {
      query = query.eq('book_id', bookId)
    }

    const { data, error } = await query.order('data', { ascending: false }).order('created_at', { ascending: false })
    if (error) throw error
    return data
  },

  async addReadingSession(session: ReadingSessionInsert) {
    // 1. Inserir a sessão
    const { data, error } = await (supabase.from('reading_sessions') as any)
      .insert(session)
      .select()
      .single()
    
    if (error) throw error

    // 2. Atualizar o progresso do livro
    if (session.pagina_final) {
      const { data: book } = await (supabase.from('library') as any)
        .select('total_pages')
        .eq('id', session.book_id)
        .single()
      
      const isFinished = book?.total_pages && session.pagina_final >= book.total_pages

      await (supabase.from('library') as any)
        .update({
          current_page: session.pagina_final,
          ...(isFinished ? {
            status: 'finalizado',
            end_date: session.data || new Date().toISOString().split('T')[0]
          } : {})
        })
        .eq('id', session.book_id)
    }

    // 3. Atualizar hábito diário de leitura
    const today = session.data || new Date().toISOString().split('T')[0]
    const { data: existingHabit } = await (supabase.from('health_habits') as any)
      .select('*')
      .eq('data', today)
      .maybeSingle()

    if (existingHabit) {
      await (supabase.from('health_habits') as any)
        .update({ leitura_feita: true })
        .eq('id', existingHabit.id)
    } else {
      await (supabase.from('health_habits') as any)
        .insert({
          user_id: session.user_id,
          data: today,
          leitura_feita: true
        })
    }

    return data as ReadingSession
  },

  async deleteReadingSession(id: string) {
    const { error } = await (supabase.from('reading_sessions') as any)
      .delete()
      .eq('id', id)
    
    if (error) throw error
  },

  // === CITAÇÕES & DESTAQUES ===
  async getQuotes(bookId?: string) {
    try {
      let query = supabase.from('reading_quotes').select('*') as any
      if (bookId) {
        query = query.eq('book_id', bookId)
      }
      const { data, error } = await query.order('created_at', { ascending: false })
      if (error) {
        console.warn('Tabela reading_quotes não encontrada ou inacessível:', error.message)
        return [] as ReadingQuote[]
      }
      return (data || []) as ReadingQuote[]
    } catch {
      return [] as ReadingQuote[]
    }
  },

  async addQuote(quote: ReadingQuoteInsert) {
    const { data, error } = await (supabase.from('reading_quotes') as any)
      .insert(quote)
      .select()
      .single()
    
    if (error) throw error
    return data as ReadingQuote
  },

  async deleteQuote(id: string) {
    const { error } = await (supabase.from('reading_quotes') as any)
      .delete()
      .eq('id', id)
    
    if (error) throw error
  },

  // === ESTATÍSTICAS ===
  async getReadingStats(): Promise<ReadingStats> {
    const [booksRes, sessionsRes] = await Promise.all([
      (supabase.from('library') as any).select('status, avaliacao'),
      (supabase.from('reading_sessions') as any).select('data, paginas_lidas')
    ])

    const books = (booksRes.data || []) as Book[]
    const sessions = (sessionsRes.data || []) as ReadingSession[]

    const totalLivrosLidos = books.filter(b => b.status === 'finalizado').length
    const totalLivrosLendo = books.filter(b => b.status === 'lendo').length
    
    const ratedBooks = books.filter(b => b.avaliacao && b.avaliacao > 0)
    const mediaAvaliacao = ratedBooks.length > 0
      ? Number((ratedBooks.reduce((sum, b) => sum + (b.avaliacao || 0), 0) / ratedBooks.length).toFixed(1))
      : 0

    const totalPaginasLidas = sessions.reduce((sum, s) => sum + (s.paginas_lidas || 0), 0)
    const uniqueDays = new Set(sessions.map(s => s.data))

    return {
      totalLivrosLidos,
      totalLivrosLendo,
      totalPaginasLidas,
      mediaAvaliacao,
      diasComLeitura: uniqueDays.size
    }
  }
}
