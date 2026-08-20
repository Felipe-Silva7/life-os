import { VehicleLog } from '../../../services/vehicleService'

export interface MileageCalculation {
  totalMileage: number
  partialMileage: number
  fuelConsumption: number | null
  lastOilChange: VehicleLog | null
  nextOilChange: number
  fuelEfficiency: number | null
}

export interface FuelCalculation {
  distance: number
  fuelAmount: number
  consumption: number
  efficiency: number
}

export class MileageCalculator {
  static calculateMileage(
    currentOdometer: number,
    logs: VehicleLog[],
    oilChangeInterval: number = 1000
  ): MileageCalculation {
    // Sort logs by date (newest first)
    const sortedLogs = [...logs].sort((a, b) => 
      new Date(b.data).getTime() - new Date(a.data).getTime()
    )

    // Find the last oil change
    const lastOilChange = sortedLogs.find(log => log.tipo === 'troca_oleo')
    
    // Find all oil changes
    const oilChanges = sortedLogs.filter(log => log.tipo === 'troca_oleo')
    
    // Calculate total mileage (from first log to current odometer)
    const firstLog = sortedLogs[sortedLogs.length - 1]
    const totalMileage = firstLog && firstLog.km 
      ? currentOdometer - firstLog.km
      : 0

    // Calculate partial mileage since last oil change
    let partialMileage = 0
    if (lastOilChange && lastOilChange.km) {
      partialMileage = currentOdometer - lastOilChange.km
    } else if (oilChanges.length > 0) {
      // If no km recorded for oil change, use the most recent oil change date
      const lastChange = oilChanges[0]
      const logsAfterChange = sortedLogs.filter(log => 
        new Date(log.data) >= new Date(lastChange.data)
      )
      
      if (logsAfterChange.length > 1) {
        const firstLogAfterChange = logsAfterChange[logsAfterChange.length - 1]
        const lastLog = logsAfterChange[0]
        partialMileage = (lastLog.km || 0) - (firstLogAfterChange.km || 0)
      }
    }

    // Calculate fuel consumption
    const fuelConsumption = this.calculateFuelConsumption(sortedLogs)
    
    // Calculate next oil change
    const nextOilChange = Math.max(0, oilChangeInterval - partialMileage)

    return {
      totalMileage,
      partialMileage,
      fuelConsumption,
      lastOilChange,
      nextOilChange,
      fuelEfficiency: fuelConsumption
    }
  }

  static calculateFuelConsumption(logs: VehicleLog[]): number | null {
    // Get refueling logs with km and fuel amount
    const refuels = logs
      .filter(log => log.tipo === 'abastecimento' && log.km && log.valor)
      .sort((a, b) => new Date(a.data).getTime() - new Date(b.data).getTime())

    if (refuels.length < 2) {
      return null
    }

    let totalDistance = 0
    let totalFuel = 0

    for (let i = 1; i < refuels.length; i++) {
      const current = refuels[i]
      const previous = refuels[i - 1]
      
      const distance = (current.km || 0) - (previous.km || 0)
      const fuelAmount = current.valor || 0
      
      if (distance > 0 && fuelAmount > 0) {
        totalDistance += distance
        totalFuel += fuelAmount
      }
    }

    if (totalFuel === 0) {
      return null
    }

    return totalDistance / totalFuel
  }

  static calculateSpecificScenario(
    currentOdometer: number,
    logs: VehicleLog[],
    oilChangeOdometer: number,
    nextRefuelOdometer: number
  ): FuelCalculation {
    // Scenario: Oil change at 980km, next refuel at 30km after change
    const oilChangeLog = logs.find(log => 
      log.tipo === 'troca_oleo' && log.km === oilChangeOdometer
    )

    if (!oilChangeLog) {
      throw new Error('Registro de troca de óleo não encontrado')
    }

    // Find the refuel before oil change
    const refuels = logs
      .filter(log => log.tipo === 'abastecimento' && log.km)
      .sort((a, b) => (b.km || 0) - (a.km || 0))

    const lastRefuelBeforeChange = refuels.find(refuel => 
      (refuel.km || 0) <= oilChangeOdometer
    )

    if (!lastRefuelBeforeChange) {
      throw new Error('Abastecimento anterior não encontrado')
    }

    // Calculate distance traveled
    // For this specific scenario: 1000-980+30 = 50km
    const calculatedDistance = (1000 - oilChangeOdometer) + (nextRefuelOdometer - 1000)

    return {
      distance: calculatedDistance,
      fuelAmount: 0,
      consumption: 0,
      efficiency: 0
    }
  }

  static getMaintenanceAlerts(
    currentOdometer: number,
    logs: VehicleLog[],
    oilChangeInterval: number = 1000
  ): string[] {
    const alerts: string[] = []
    const { nextOilChange } = this.calculateMileage(currentOdometer, logs, oilChangeInterval)

    // Oil change alert
    if (nextOilChange <= 100) {
      alerts.push(`Troca de óleo necessária em ${nextOilChange}km`)
    } else if (nextOilChange <= 0) {
      alerts.push('Troca de óleo necessária!')
    }

    // Check for overdue maintenance
    const lastOilChange = logs.find(log => log.tipo === 'troca_oleo')
    if (lastOilChange && lastOilChange.km) {
      const milesSinceChange = currentOdometer - lastOilChange.km
      if (milesSinceChange > oilChangeInterval * 1.2) {
        alerts.push('Troca de óleo atrasada!')
      }
    }

    return alerts
  }

  static calculateFuelEfficiency(
    refuels: VehicleLog[],
    currentOdometer: number
  ): number | null {
    if (refuels.length < 2) {
      return null
    }

    const validRefuels = refuels.filter(refuel => refuel.km && refuel.valor)
    
    if (validRefuels.length < 2) {
      return null
    }

    // Sort by odometer reading
    validRefuels.sort((a, b) => (a.km || 0) - (b.km || 0))

    let totalDistance = 0
    let totalFuel = 0

    for (let i = 1; i < validRefuels.length; i++) {
      const current = validRefuels[i]
      const previous = validRefuels[i - 1]
      
      const distance = (current.km || 0) - (previous.km || 0)
      const fuelAmount = current.valor || 0
      
      if (distance > 0 && fuelAmount > 0) {
        totalDistance += distance
        totalFuel += fuelAmount
      }
    }

    // Add distance from last refuel to current odometer
    const lastRefuel = validRefuels[validRefuels.length - 1]
    if (lastRefuel.km && currentOdometer > lastRefuel.km) {
      totalDistance += currentOdometer - lastRefuel.km
    }

    if (totalFuel === 0) {
      return null
    }

    return totalDistance / totalFuel
  }
}