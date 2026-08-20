import { describe, it, expect, vi, beforeEach } from 'vitest'
import { libraryService, type Book } from '../libraryService'
import { supabase } from '../../lib/supabaseClient'

// Mocking Supabase client
vi.mock('../../lib/supabaseClient', () => {
  const mockFrom = vi.fn()
  return {
    supabase: {
      from: mockFrom,
    },
    __mockFrom: mockFrom,
  }
})

describe('libraryService', () => {
  const mockBook: Book = {
    id: '1',
    user_id: 'user1',
    titulo: 'Book Title',
    autor: 'Author Name',
    capa_url: 'http://example.com/cover.jpg',
    status: 'lendo',
    total_pages: 300,
    current_page: 150,
    start_date: '2023-01-01',
    end_date: null,
    categories: ['Fiction'],
    notes: { note: 'Some note' },
    avaliacao: 4,
    aprendizados: 'Some insights',
    formato: 'fisico',
    created_at: '2023-01-01T00:00:00Z',
  }

  let mockSupabaseFrom: any

  beforeEach(async () => {
    vi.clearAllMocks()
    const { __mockFrom } = await import('../../lib/supabaseClient') as any
    mockSupabaseFrom = __mockFrom

    // Setup a generic chainable mock for supabase.from
    const chainable = {
      select: vi.fn().mockReturnThis(),
      insert: vi.fn().mockReturnThis(),
      update: vi.fn().mockReturnThis(),
      delete: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnThis(),
      single: vi.fn().mockReturnThis(),
      maybeSingle: vi.fn().mockReturnThis(),
    }
    mockSupabaseFrom.mockReturnValue(chainable)
  })

  describe('getBooks', () => {
    it('should fetch all books if no status is provided', async () => {
      const mockOrder = mockSupabaseFrom().order as vi.Mock
      mockOrder.mockResolvedValueOnce({ data: [mockBook], error: null })

      const books = await libraryService.getBooks()
      expect(books).toEqual([mockBook])
      expect(mockSupabaseFrom).toHaveBeenCalledWith('library')
      expect(mockOrder).toHaveBeenCalledWith('created_at', { ascending: false })
    })

    it('should fetch books filtered by status', async () => {
      const mockEq = mockSupabaseFrom().eq as vi.Mock
      mockEq.mockReturnThis()
      const mockOrder = mockSupabaseFrom().order as vi.Mock
      mockOrder.mockResolvedValueOnce({ data: [mockBook], error: null })

      const books = await libraryService.getBooks('lendo')
      expect(books).toEqual([mockBook])
      expect(mockSupabaseFrom).toHaveBeenCalledWith('library')
      expect(mockEq).toHaveBeenCalledWith('status', 'lendo')
      expect(mockOrder).toHaveBeenCalledWith('created_at', { ascending: false })
    })

    it('should throw error if fetching books fails', async () => {
      const mockOrder = mockSupabaseFrom().order as vi.Mock
      mockOrder.mockResolvedValueOnce({ data: null, error: new Error('Fetch failed') })

      await expect(libraryService.getBooks()).rejects.toThrow('Fetch failed')
    })
  })

  describe('getBookById', () => {
    it('should fetch a single book by ID', async () => {
      const mockSingle = mockSupabaseFrom().single as vi.Mock
      mockSingle.mockResolvedValueOnce({ data: mockBook, error: null })

      const book = await libraryService.getBookById('1')
      expect(book).toEqual(mockBook)
      expect(mockSupabaseFrom).toHaveBeenCalledWith('library')
      expect(mockSupabaseFrom().eq).toHaveBeenCalledWith('id', '1')
    })

    it('should throw error if fetching book by ID fails', async () => {
      const mockSingle = mockSupabaseFrom().single as vi.Mock
      mockSingle.mockResolvedValueOnce({ data: null, error: new Error('Book not found') })

      await expect(libraryService.getBookById('1')).rejects.toThrow('Book not found')
    })
  })

  describe('addBook', () => {
    it('should add a new book', async () => {
      const newBookData = { ...mockBook, id: undefined }
      const mockSingle = mockSupabaseFrom().single as vi.Mock
      mockSingle.mockResolvedValueOnce({ data: mockBook, error: null })

      const addedBook = await libraryService.addBook(newBookData as any)
      expect(addedBook).toEqual(mockBook)
      expect(mockSupabaseFrom).toHaveBeenCalledWith('library')
      expect(mockSupabaseFrom().insert).toHaveBeenCalledWith(newBookData)
    })

    it('should throw error if adding book fails', async () => {
      const newBookData = { ...mockBook, id: undefined }
      const mockSingle = mockSupabaseFrom().single as vi.Mock
      mockSingle.mockResolvedValueOnce({ data: null, error: new Error('Insert failed') })

      await expect(libraryService.addBook(newBookData as any)).rejects.toThrow('Insert failed')
    })
  })

  describe('updateBook', () => {
    it('should update an existing book', async () => {
      const updates = { titulo: 'Updated Title' }
      const mockSingle = mockSupabaseFrom().single as vi.Mock
      mockSingle.mockResolvedValueOnce({ data: { ...mockBook, ...updates }, error: null })

      const updatedBook = await libraryService.updateBook('1', updates)
      expect(updatedBook).toEqual({ ...mockBook, ...updates })
      expect(mockSupabaseFrom).toHaveBeenCalledWith('library')
      expect(mockSupabaseFrom().update).toHaveBeenCalledWith(updates)
      expect(mockSupabaseFrom().eq).toHaveBeenCalledWith('id', '1')
    })

    it('should throw error if updating book fails', async () => {
      const updates = { titulo: 'Updated Title' }
      const mockSingle = mockSupabaseFrom().single as vi.Mock
      mockSingle.mockResolvedValueOnce({ data: null, error: new Error('Update failed') })

      await expect(libraryService.updateBook('1', updates)).rejects.toThrow('Update failed')
    })
  })

  describe('deleteBook', () => {
    it('should delete a book', async () => {
      const mockEq = mockSupabaseFrom().eq as vi.Mock
      mockEq.mockResolvedValueOnce({ error: null })

      await expect(libraryService.deleteBook('1')).resolves.toBeUndefined()
      expect(mockSupabaseFrom).toHaveBeenCalledWith('library')
      expect(mockSupabaseFrom().delete).toHaveBeenCalled()
      expect(mockEq).toHaveBeenCalledWith('id', '1')
    })

    it('should throw error if deleting book fails', async () => {
      const mockEq = mockSupabaseFrom().eq as vi.Mock
      mockEq.mockResolvedValueOnce({ error: new Error('Delete failed') })

      await expect(libraryService.deleteBook('1')).rejects.toThrow('Delete failed')
    })
  })

  describe('moveBookToReading', () => {
    it('should update book status to "lendo" and set start_date', async () => {
      const mockSingle = mockSupabaseFrom().single as vi.Mock
      mockSingle.mockResolvedValueOnce({ data: { ...mockBook, status: 'lendo', start_date: '2023-01-01' }, error: null })

      const updatedBook = await libraryService.moveBookToReading('1')
      expect(updatedBook.status).toBe('lendo')
      expect(mockSupabaseFrom().update).toHaveBeenCalledWith(expect.objectContaining({ status: 'lendo' }))
    })

    it('should throw error if moving book to reading fails', async () => {
      const mockSingle = mockSupabaseFrom().single as vi.Mock
      mockSingle.mockResolvedValueOnce({ data: null, error: new Error('Move failed') })

      await expect(libraryService.moveBookToReading('1')).rejects.toThrow('Move failed')
    })
  })
})