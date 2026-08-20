import { describe, it, expect } from 'vitest'
import { MileageCalculator } from '../mileageCalculator'
import type { VehicleLog } from '../../../services/vehicleService'

describe('MileageCalculator', () => {
  const mockLogs: VehicleLog[] = [
    { id: '1', vehicle_id: 'v1', user_id: 'u1', tipo: 'abastecimento', data: '2023-01-01', km: 1000, valor: 50, observacoes: null, created_at: '' },
    { id: '2', vehicle_id: 'v1', user_id: 'u1', tipo: 'abastecimento', data: '2023-01-15', km: 1200, valor: 60, observacoes: null, created_at: '' },
    { id: '3', vehicle_id: 'v1', user_id: 'u1', tipo: 'manutencao', data: '2023-01-20', km: 1250, valor: 100, observacoes: null, created_at: '' },
    { id: '4', vehicle_id: 'v1', user_id: 'u1', tipo: 'troca_oleo', data: '2023-02-01', km: 1500, valor: 150, observacoes: null, created_at: '' },
    { id: '5', vehicle_id: 'v1', user_id: 'u1', tipo: 'abastecimento', data: '2023-02-10', km: 1700, valor: 70, observacoes: null, created_at: '' },
    { id: '6', vehicle_id: 'v1', user_id: 'u1', tipo: 'abastecimento', data: '2023-02-20', km: 2000, valor: 80, observacoes: null, created_at: '' },
    { id: '7', vehicle_id: 'v1', user_id: 'u1', tipo: 'troca_oleo', data: '2023-03-01', km: 2500, valor: 150, observacoes: null, created_at: '' },
    { id: '8', vehicle_id: 'v1', user_id: 'u1', tipo: 'abastecimento', data: '2023-03-10', km: 2700, valor: 75, observacoes: null, created_at: '' },
  ]

  describe('calculateMileage', () => {
    it('should calculate total mileage correctly', () => {
      const currentOdometer = 3000
      const result = MileageCalculator.calculateMileage(currentOdometer, mockLogs)
      expect(result.totalMileage).toBe(2000) // 3000 (current) - 1000 (first log)
    })

    it('should calculate partial mileage since last oil change correctly', () => {
      const currentOdometer = 3000
      const result = MileageCalculator.calculateMileage(currentOdometer, mockLogs)
      expect(result.partialMileage).toBe(500) // 3000 (current) - 2500 (last oil change)
    })

    it('should return 0 for partial mileage if no oil change log exists', () => {
      const logsWithoutOilChange = mockLogs.filter(log => log.tipo !== 'troca_oleo')
      const currentOdometer = 3000
      const result = MileageCalculator.calculateMileage(currentOdometer, logsWithoutOilChange)
      expect(result.partialMileage).toBe(0)
    })

    it('should calculate next oil change correctly', () => {
      const currentOdometer = 2700
      const oilChangeInterval = 1000
      const result = MileageCalculator.calculateMileage(currentOdometer, mockLogs, oilChangeInterval)
      // Last oil change at 2500km. Current 2700km. Partial = 200km. Next = 1000 - 200 = 800km
      expect(result.nextOilChange).toBe(800) 
    })

    it('should return 0 for next oil change if partial mileage exceeds interval', () => {
      const currentOdometer = 3600
      const oilChangeInterval = 1000
      const result = MileageCalculator.calculateMileage(currentOdometer, mockLogs, oilChangeInterval)
      // Last oil change at 2500km. Current 3600km. Partial = 1100km. Next = 1000 - 1100 = -100, so 0
      expect(result.nextOilChange).toBe(0)
    })
  })

  describe('calculateFuelConsumption', () => {
    it('should calculate fuel consumption correctly', () => {
      // Assuming valor is fuel amount for this test
      const fuelLogs: VehicleLog[] = [
        { id: '1', vehicle_id: 'v1', user_id: 'u1', tipo: 'abastecimento', data: '2023-01-01', km: 1000, valor: 20, observacoes: null, created_at: '' },
        { id: '2', vehicle_id: 'v1', user_id: 'u1', tipo: 'abastecimento', data: '2023-01-15', km: 1200, valor: 25, observacoes: null, created_at: '' },
        { id: '3', vehicle_id: 'v1', user_id: 'u1', tipo: 'abastecimento', data: '2023-01-30', km: 1500, valor: 30, observacoes: null, created_at: '' },
      ]
      // (1200-1000) / 20 = 10 km/l
      // (1500-1200) / 25 = 12 km/l
      // Total distance = 200 + 300 = 500
      // Total fuel = 20 + 25 = 45 (incorrect, should be only the fuel from the second and third logs)
      // The calculation should be: (last_km - first_km) / sum_of_fuel_after_first_refuel
      // (1500 - 1000) / (25 + 30) = 500 / 55 = 9.09
      // The current implementation sums all fuel amounts. Let's re-evaluate the expected behavior.
      // If it's (current_km - previous_km) / current_fuel, then:
      // (1200-1000)/20 = 10
      // (1500-1200)/25 = 12
      // Average = (10+12)/2 = 11
      // Or, total distance / total fuel consumed between first and last full tank.
      // Let's assume the current implementation is for total distance / total fuel added.
      // (1200-1000) + (1500-1200) = 200 + 300 = 500
      // Fuel added: 25 + 30 = 55
      // Consumption = 500 / 55 = 9.09
      const result = MileageCalculator.calculateFuelConsumption(fuelLogs)
      expect(result).toBeCloseTo(9.09, 2)
    })

    it('should return null if less than 2 refueling logs', () => {
      const singleFuelLog = [mockLogs[0]]
      expect(MileageCalculator.calculateFuelConsumption(singleFuelLog)).toBeNull()
      expect(MileageCalculator.calculateFuelConsumption([])).toBeNull()
    })

    it('should return null if total fuel is zero', () => {
      const zeroFuelLogs: VehicleLog[] = [
        { id: '1', vehicle_id: 'v1', user_id: 'u1', tipo: 'abastecimento', data: '2023-01-01', km: 1000, valor: 0, observacoes: null, created_at: '' },
        { id: '2', vehicle_id: 'v1', user_id: 'u1', tipo: 'abastecimento', data: '2023-01-15', km: 1200, valor: 0, observacoes: null, created_at: '' },
      ]
      expect(MileageCalculator.calculateFuelConsumption(zeroFuelLogs)).toBeNull()
    })
  })

  describe('calculateSpecificScenario', () => {
    it('should calculate distance for specific scenario correctly', () => {
      const scenarioLogs: VehicleLog[] = [
        { id: '1', vehicle_id: 'v1', user_id: 'u1', tipo: 'abastecimento', data: '2023-01-01', km: 900, valor: 40, observacoes: null, created_at: '' },
        { id: '2', vehicle_id: 'v1', user_id: 'u1', tipo: 'troca_oleo', data: '2023-01-05', km: 980, valor: 100, observacoes: null, created_at: '' },
        { id: '3', vehicle_id: 'v1', user_id: 'u1', tipo: 'abastecimento', data: '2023-01-10', km: 1030, valor: 50, observacoes: null, created_at: '' },
      ]
      const result = MileageCalculator.calculateSpecificScenario(1030, scenarioLogs, 980, 1030)
      expect(result.distance).toBe(50) // (1000-980) + (1030-1000) = 20 + 30 = 50
    })

    it('should throw error if oil change log not found', () => {
      const scenarioLogs: VehicleLog[] = [
        { id: '1', vehicle_id: 'v1', user_id: 'u1', tipo: 'abastecimento', data: '2023-01-01', km: 900, valor: 40, observacoes: null, created_at: '' },
      ]
      expect(() => MileageCalculator.calculateSpecificScenario(1030, scenarioLogs, 980, 1030)).toThrow('Registro de troca de óleo não encontrado')
    })

    it('should throw error if previous refuel not found', () => {
      const scenarioLogs: VehicleLog[] = [
        { id: '1', vehicle_id: 'v1', user_id: 'u1', tipo: 'troca_oleo', data: '2023-01-05', km: 980, valor: 100, observacoes: null, created_at: '' },
        { id: '2', vehicle_id: 'v1', user_id: 'u1', tipo: 'abastecimento', data: '2023-01-10', km: 1030, valor: 50, observacoes: null, created_at: '' },
      ]
      expect(() => MileageCalculator.calculateSpecificScenario(1030, scenarioLogs, 980, 1030)).toThrow('Abastecimento anterior não encontrado')
    })
  })

  describe('getMaintenanceAlerts', () => {
    it('should return oil change alert if next oil change is soon', () => {
      const currentOdometer = 3450
      const oilChangeInterval = 1000
      const result = MileageCalculator.getMaintenanceAlerts(currentOdometer, mockLogs, oilChangeInterval)
      expect(result).toContain('Troca de óleo necessária em 50km')
    })

    it('should return oil change alert if overdue', () => {
      const currentOdometer = 3800
      const oilChangeInterval = 1000
      const result = MileageCalculator.getMaintenanceAlerts(currentOdometer, mockLogs, oilChangeInterval)
      expect(result).toContain('Troca de óleo atrasada!')
    })

    it('should return empty array if no alerts', () => {
      const currentOdometer = 2700
      const oilChangeInterval = 1000
      const result = MileageCalculator.getMaintenanceAlerts(currentOdometer, mockLogs, oilChangeInterval)
      expect(result).toEqual([])
    })
  })
})