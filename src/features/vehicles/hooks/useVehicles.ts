import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { vehicleService } from '../../../services/vehicleService'
import type { Vehicle, VehicleLog } from '../../../services/vehicleService'
import type { Database } from '../../../types/database.types'

export function useVehicles() {
  return useQuery<Vehicle[]>({
    queryKey: ['vehicles'],
    queryFn: vehicleService.getVehicles,
  })
}

export function useVehicle(id: string) {
  return useQuery<Vehicle | null>({
    queryKey: ['vehicle', id],
    queryFn: () => vehicleService.getVehicleById(id),
    enabled: !!id,
  })
}

export function useTotalExpenses() {
  return useQuery<number>({
    queryKey: ['vehicleExpenses'],
    queryFn: vehicleService.getTotalExpenses,
  })
}

export function useCreateVehicle() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: vehicleService.createVehicle,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vehicles'] })
    },
  })
}

export function useUpdateVehicle() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: ({ id, updates }: { id: string, updates: Database['public']['Tables']['vehicles']['Update'] }) => 
      vehicleService.updateVehicle(id, updates),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['vehicles'] })
      queryClient.invalidateQueries({ queryKey: ['vehicle', variables.id] })
    },
  })
}

export function useDeleteVehicle() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: vehicleService.deleteVehicle,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vehicles'] })
    },
  })
}

export function useVehicleLogs(vehicleId: string) {
  return useQuery<VehicleLog[]>({
    queryKey: ['vehicleLogs', vehicleId],
    queryFn: () => vehicleService.getVehicleLogs(vehicleId),
    enabled: !!vehicleId,
  })
}

export function useAddVehicleLog() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: vehicleService.addVehicleLog,
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['vehicleLogs', variables.vehicle_id] })
      queryClient.invalidateQueries({ queryKey: ['vehicle', variables.vehicle_id] }) // Atualiza odometro se precisar
      queryClient.invalidateQueries({ queryKey: ['vehicleExpenses'] })
    },
  })
}
