import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { libraryService } from '../../../services/libraryService'
import type { Book, BookStatus } from '../../../services/libraryService'
import type { Database } from '../../../types/database.types'

export function useBooks(status?: BookStatus) {
  return useQuery<Book[]>({
    queryKey: ['books', status],
    queryFn: () => libraryService.getBooks(status),
  })
}

export function useBook(id: string) {
  return useQuery<Book | null>({
    queryKey: ['book', id],
    queryFn: () => libraryService.getBookById(id),
    enabled: !!id,
  })
}

export function useAddBook() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: libraryService.addBook,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['books'] })
    },
  })
}

export function useUpdateBook() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: ({ id, updates }: { id: string, updates: Database['public']['Tables']['library']['Update'] }) => 
      libraryService.updateBook(id, updates),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['books'] })
      queryClient.invalidateQueries({ queryKey: ['book', variables.id] })
    },
  })
}

export function useDeleteBook() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: libraryService.deleteBook,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['books'] })
    },
  })
}

export function useMoveBookToReading() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: libraryService.moveBookToReading,
    onSuccess: (_, bookId) => {
      queryClient.invalidateQueries({ queryKey: ['books'] })
      queryClient.invalidateQueries({ queryKey: ['book', bookId] })
    },
  })
}
