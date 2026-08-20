import { describe, it, expect } from 'vitest'
import { calculateStreak, isHabitDayProductive } from '../streakUtils'
import { formatDateSafe, getTodayDateString } from '../../../../utils/dateUtils'
import type { HealthHabit } from '../../../../services/healthService'

describe('Health Streak & Date Utilities', () => {
  it('identifies productive days correctly', () => {
    const habitCreatina: Partial<HealthHabit> = { creatina: true }
    expect(isHabitDayProductive(habitCreatina as HealthHabit)).toBe(true)

    const habitWhey: Partial<HealthHabit> = { whey: true }
    expect(isHabitDayProductive(habitWhey as HealthHabit)).toBe(true)

    const habitWater: Partial<HealthHabit> = { agua_litros: 2.0 }
    expect(isHabitDayProductive(habitWater as HealthHabit)).toBe(true)

    const habitNone: Partial<HealthHabit> = { creatina: false, treino: false, pedal: false, whey: false, leitura_feita: false, agua_litros: 0.5 }
    expect(isHabitDayProductive(habitNone as HealthHabit)).toBe(false)
  })

  it('calculates consecutive streak accurately', () => {
    const today = getTodayDateString()
    const yesterdayDate = new Date()
    yesterdayDate.setDate(yesterdayDate.getDate() - 1)
    const year = yesterdayDate.getFullYear()
    const month = String(yesterdayDate.getMonth() + 1).padStart(2, '0')
    const day = String(yesterdayDate.getDate()).padStart(2, '0')
    const yesterday = `${year}-${month}-${day}`

    const history: HealthHabit[] = [
      { id: '1', user_id: 'u1', data: today, creatina: true, treino: false, pedal: false, whey: false, leitura_feita: false, agua_litros: 0, notas: null, created_at: '' },
      { id: '2', user_id: 'u1', data: yesterday, creatina: true, treino: true, pedal: false, whey: false, leitura_feita: false, agua_litros: 0, notas: null, created_at: '' }
    ]

    expect(calculateStreak(history)).toBe(2)
  })

  it('formats dates safely without UTC rollback', () => {
    const formatted = formatDateSafe('2026-08-20', 'dd/MM/yyyy')
    expect(formatted).toBe('20/08/2026')
  })
})
