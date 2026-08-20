import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  notificationService,
  type NotificationSettingsInsert
} from '../../../services/notificationService'
import { useAuth } from '../../../context/AuthContext'

export function useNotificationSettings() {
  const { user } = useAuth()
  return useQuery({
    queryKey: ['notification-settings', user?.id],
    queryFn: () => (user ? notificationService.getSettings(user.id) : null),
    enabled: !!user,
  })
}

export function useUpdateNotificationSettings() {
  const queryClient = useQueryClient()
  const { user } = useAuth()
  
  return useMutation({
    mutationFn: (settings: NotificationSettingsInsert) =>
      notificationService.upsertSettings(settings),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notification-settings', user?.id] })
    },
  })
}
