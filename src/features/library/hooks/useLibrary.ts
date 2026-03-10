import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { libraryService } from '../../../services/libraryService'
import type { Book } from '../../../services/libraryService'
import type { Database } from '../../../types/database.types'

export function useBooks() {
  return useQuery<Book[]>({
    queryKey: ['books'],
    queryFn: libraryService.getBooks,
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
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['books'] })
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
