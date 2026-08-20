import { describe, it, expect, vi, beforeEach } from 'vitest'
import { vehicleService, type Vehicle, type VehicleLog, type Maintenance } from '../vehicleService'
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

describe('vehicleService', () => {
  const mockVehicle: Vehicle = {
    id: 'v1',
    user_id: 'user1',
    nome: 'My Car',
    marca: 'Toyota',
    placa: 'ABC1234',
    tipo: 'carro',
    odometro: 10000,
    created_at: '2023-01-01T00:00:00Z',
    image_url: 'http://example.com/car.jpg',
    cor: 'Black',
    ano: 2020,
  }

  const mockVehicleLog: VehicleLog = {
    id: 'l1',
    vehicle_id: 'v1',
    user_id: 'user1',
    tipo: 'abastecimento',
    data: '2023-01-01',
    km: 10000,
    valor: 100,
    observacoes: 'Gasolina',
    created_at: '2023-01-01T00:00:00Z',
  }

  const mockMaintenance: Maintenance = {
    id: 'm1',
    vehicle_id: 'v1',
    user_id: 'user1',
    service_type: 'Oil Change',
    description: 'Changed engine oil',
    cost: 150,
    date: '2023-01-01',
    location: 'Mechanic Shop',
    km: 10000,
    invoice_url: 'http://example.com/invoice.pdf',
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

  describe('getVehicles', () => {
    it('should fetch all vehicles', async () => {
      const mockOrder = mockSupabaseFrom().order as vi.Mock
      mockOrder.mockResolvedValueOnce({ data: [mockVehicle], error: null })

      const vehicles = await vehicleService.getVehicles()
      expect(vehicles).toEqual([mockVehicle])
      expect(mockSupabaseFrom).toHaveBeenCalledWith('vehicles')
      expect(mockOrder).toHaveBeenCalledWith('created_at', { ascending: false })
    })

    it('should throw error if fetching vehicles fails', async () => {
      const mockOrder = mockSupabaseFrom().order as vi.Mock
      mockOrder.mockResolvedValueOnce({ data: null, error: new Error('Fetch failed') })

      await expect(vehicleService.getVehicles()).rejects.toThrow('Fetch failed')
    })
  })

  describe('getVehicleById', () => {
    it('should fetch a single vehicle by ID', async () => {
      const mockSingle = mockSupabaseFrom().single as vi.Mock
      mockSingle.mockResolvedValueOnce({ data: mockVehicle, error: null })

      const vehicle = await vehicleService.getVehicleById('v1')
      expect(vehicle).toEqual(mockVehicle)
      expect(mockSupabaseFrom).toHaveBeenCalledWith('vehicles')
      expect(mockSupabaseFrom().eq).toHaveBeenCalledWith('id', 'v1')
    })

    it('should throw error if fetching vehicle by ID fails', async () => {
      const mockSingle = mockSupabaseFrom().single as vi.Mock
      mockSingle.mockResolvedValueOnce({ data: null, error: new Error('Vehicle not found') })

      await expect(vehicleService.getVehicleById('v1')).rejects.toThrow('Vehicle not found')
    })
  })

  describe('createVehicle', () => {
    it('should create a new vehicle', async () => {
      const newVehicleData = { ...mockVehicle, id: undefined }
      const mockSingle = mockSupabaseFrom().single as vi.Mock
      mockSingle.mockResolvedValueOnce({ data: mockVehicle, error: null })

      const createdVehicle = await vehicleService.createVehicle(newVehicleData as any)
      expect(createdVehicle).toEqual(mockVehicle)
      expect(mockSupabaseFrom).toHaveBeenCalledWith('vehicles')
      expect(mockSupabaseFrom().insert).toHaveBeenCalledWith(newVehicleData)
    })

    it('should throw error if creating vehicle fails', async () => {
      const newVehicleData = { ...mockVehicle, id: undefined }
      const mockSingle = mockSupabaseFrom().single as vi.Mock
      mockSingle.mockResolvedValueOnce({ data: null, error: new Error('Create failed') })

      await expect(vehicleService.createVehicle(newVehicleData as any)).rejects.toThrow('Create failed')
    })
  })

  describe('updateVehicle', () => {
    it('should update an existing vehicle', async () => {
      const updates = { nome: 'Updated Car' }
      const mockSingle = mockSupabaseFrom().single as vi.Mock
      mockSingle.mockResolvedValueOnce({ data: { ...mockVehicle, ...updates }, error: null })

      const updatedVehicle = await vehicleService.updateVehicle('v1', updates)
      expect(updatedVehicle).toEqual({ ...mockVehicle, ...updates })
      expect(mockSupabaseFrom).toHaveBeenCalledWith('vehicles')
      expect(mockSupabaseFrom().update).toHaveBeenCalledWith(updates)
      expect(mockSupabaseFrom().eq).toHaveBeenCalledWith('id', 'v1')
    })

    it('should throw error if updating vehicle fails', async () => {
      const updates = { nome: 'Updated Car' }
      const mockSingle = mockSupabaseFrom().single as vi.Mock
      mockSingle.mockResolvedValueOnce({ data: null, error: new Error('Update failed') })

      await expect(vehicleService.updateVehicle('v1', updates)).rejects.toThrow('Update failed')
    })
  })

  describe('deleteVehicle', () => {
    it('should delete a vehicle', async () => {
      const mockEq = mockSupabaseFrom().eq as vi.Mock
      mockEq.mockResolvedValueOnce({ error: null })

      await expect(vehicleService.deleteVehicle('v1')).resolves.toBeUndefined()
      expect(mockSupabaseFrom).toHaveBeenCalledWith('vehicles')
      expect(mockSupabaseFrom().delete).toHaveBeenCalled()
      expect(mockEq).toHaveBeenCalledWith('id', 'v1')
    })

    it('should throw error if deleting vehicle fails', async () => {
      const mockEq = mockSupabaseFrom().eq as vi.Mock
      mockEq.mockResolvedValueOnce({ error: new Error('Delete failed') })

      await expect(vehicleService.deleteVehicle('v1')).rejects.toThrow('Delete failed')
    })
  })

  describe('getVehicleLogs', () => {
    it('should fetch vehicle logs for a given vehicle ID', async () => {
      const mockOrder = mockSupabaseFrom().order as vi.Mock
      mockOrder.mockResolvedValueOnce({ data: [mockVehicleLog], error: null })

      const logs = await vehicleService.getVehicleLogs('v1')
      expect(logs).toEqual([mockVehicleLog])
      expect(mockSupabaseFrom).toHaveBeenCalledWith('vehicle_logs')
      expect(mockSupabaseFrom().eq).toHaveBeenCalledWith('vehicle_id', 'v1')
    })

    it('should throw error if fetching vehicle logs fails', async () => {
      const mockOrder = mockSupabaseFrom().order as vi.Mock
      mockOrder.mockResolvedValueOnce({ data: null, error: new Error('Fetch failed') })

      await expect(vehicleService.getVehicleLogs('v1')).rejects.toThrow('Fetch failed')
    })
  })

  describe('addVehicleLog', () => {
    it('should add a new vehicle log', async () => {
      const newLogData = { ...mockVehicleLog, id: undefined }
      const mockSingle = mockSupabaseFrom().single as vi.Mock
      mockSingle.mockResolvedValueOnce({ data: mockVehicleLog, error: null })

      const addedLog = await vehicleService.addVehicleLog(newLogData as any)
      expect(addedLog).toEqual(mockVehicleLog)
      expect(mockSupabaseFrom).toHaveBeenCalledWith('vehicle_logs')
      expect(mockSupabaseFrom().insert).toHaveBeenCalledWith(newLogData)
    })

    it('should throw error if adding vehicle log fails', async () => {
      const newLogData = { ...mockVehicleLog, id: undefined }
      const mockSingle = mockSupabaseFrom().single as vi.Mock
      mockSingle.mockResolvedValueOnce({ data: null, error: new Error('Add failed') })

      await expect(vehicleService.addVehicleLog(newLogData as any)).rejects.toThrow('Add failed')
    })
  })

  describe('deleteVehicleLog', () => {
    it('should delete a vehicle log', async () => {
      const mockEq = mockSupabaseFrom().eq as vi.Mock
      mockEq.mockResolvedValueOnce({ error: null })

      await expect(vehicleService.deleteVehicleLog('l1')).resolves.toBeUndefined()
      expect(mockSupabaseFrom).toHaveBeenCalledWith('vehicle_logs')
      expect(mockSupabaseFrom().delete).toHaveBeenCalled()
      expect(mockEq).toHaveBeenCalledWith('id', 'l1')
    })

    it('should throw error if deleting vehicle log fails', async () => {
      const mockEq = mockSupabaseFrom().eq as vi.Mock
      mockEq.mockResolvedValueOnce({ error: new Error('Delete failed') })

      await expect(vehicleService.deleteVehicleLog('l1')).rejects.toThrow('Delete failed')
    })
  })

  describe('getVehicleExpenses', () => {
    it('should calculate total expenses for all vehicles if no vehicleId is provided', async () => {
      const mockSelect = mockSupabaseFrom().select as vi.Mock
      mockSelect.mockResolvedValueOnce({ data: [{ valor: 100 }, { valor: 200 }, { valor: null }], error: null })

      const total = await vehicleService.getVehicleExpenses()
      expect(total).toBe(300)
      expect(mockSupabaseFrom).toHaveBeenCalledWith('vehicle_logs')
    })

    it('should calculate total expenses for a specific vehicle', async () => {
      const mockEq = mockSupabaseFrom().eq as vi.Mock
      mockEq.mockResolvedValueOnce({ data: [{ valor: 50 }, { valor: 75 }], error: null })

      const total = await vehicleService.getVehicleExpenses('v1')
      expect(total).toBe(125)
      expect(mockSupabaseFrom).toHaveBeenCalledWith('vehicle_logs')
      expect(mockEq).toHaveBeenCalledWith('vehicle_id', 'v1')
    })

    it('should throw error if fetching expenses fails', async () => {
      const mockSelect = mockSupabaseFrom().select as vi.Mock
      mockSelect.mockResolvedValueOnce({ data: null, error: new Error('Fetch failed') })

      await expect(vehicleService.getVehicleExpenses()).rejects.toThrow('Fetch failed')
    })
  })

  describe('getMaintenances', () => {
    it('should fetch maintenances for a given vehicle ID', async () => {
      const mockOrder = mockSupabaseFrom().order as vi.Mock
      mockOrder.mockResolvedValueOnce({ data: [mockMaintenance], error: null })

      const maintenances = await vehicleService.getMaintenances('v1')
      expect(maintenances).toEqual([mockMaintenance])
      expect(mockSupabaseFrom).toHaveBeenCalledWith('maintenances')
    })

    it('should throw error if fetching maintenances fails', async () => {
      const mockOrder = mockSupabaseFrom().order as vi.Mock
      mockOrder.mockResolvedValueOnce({ data: null, error: new Error('Fetch failed') })

      await expect(vehicleService.getMaintenances('v1')).rejects.toThrow('Fetch failed')
    })
  })

  describe('deleteMaintenance', () => {
    it('should delete a maintenance record', async () => {
      const mockEq = mockSupabaseFrom().eq as vi.Mock
      mockEq.mockResolvedValueOnce({ error: null })

      await expect(vehicleService.deleteMaintenance('m1')).resolves.toBeUndefined()
      expect(mockSupabaseFrom).toHaveBeenCalledWith('maintenances')
      expect(mockSupabaseFrom().delete).toHaveBeenCalled()
      expect(mockEq).toHaveBeenCalledWith('id', 'm1')
    })

    it('should throw error if deleting maintenance fails', async () => {
      const mockEq = mockSupabaseFrom().eq as vi.Mock
      mockEq.mockResolvedValueOnce({ error: new Error('Delete failed') })

      await expect(vehicleService.deleteMaintenance('m1')).rejects.toThrow('Delete failed')
    })
  })
})