import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { profileService } from '../../../services/profileService'
import type { Profile } from '../../../services/profileService'
import type { Database } from '../../../types/database.types'

export function useProfile(userId: string | undefined) {
  return useQuery<Profile | null>({
    queryKey: ['profile', userId],
    queryFn: () => userId ? profileService.getProfile(userId) : Promise.reject('No user ID'),
    enabled: !!userId,
  })
}

export function useUpdateProfile() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: ({ userId, updates }: { userId: string, updates: Database['public']['Tables']['profiles']['Update'] }) => 
      profileService.updateProfile(userId, updates),
    onSuccess: (_, { userId }) => {
      queryClient.invalidateQueries({ queryKey: ['profile', userId] })
    },
  })
}
