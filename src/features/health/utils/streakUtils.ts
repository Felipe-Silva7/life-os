import type { HealthHabit } from '../../../services/healthService'
import { getTodayDateString, formatDateSafe } from '../../../utils/dateUtils'

export function isHabitDayProductive(habit?: HealthHabit | null): boolean {
  if (!habit) return false
  return Boolean(
    habit.creatina ||
    habit.treino ||
    habit.pedal ||
    habit.whey ||
    habit.leitura_feita ||
    (habit.agua_litros && Number(habit.agua_litros) >= 1.5)
  )
}

export function calculateStreak(history: HealthHabit[]): number {
  if (!history || history.length === 0) return 0

  const today = getTodayDateString()
  const sorted = [...history].sort((a, b) => new Date(b.data).getTime() - new Date(a.data).getTime())

  let currentStreak = 0

  for (let i = 0; i < 365; i++) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    const year = d.getFullYear()
    const month = String(d.getMonth() + 1).padStart(2, '0')
    const day = String(d.getDate()).padStart(2, '0')
    const dateStr = `${year}-${month}-${day}`

    const record = sorted.find(h => h.data === dateStr)
    const isDone = isHabitDayProductive(record)

    if (i === 0) {
      // Hoje: se já completou algum hábito, conta +1
      if (isDone) {
        currentStreak = 1
      }
      continue
    }

    if (isDone) {
      currentStreak++
    } else {
      // Quebrou a sequência no passado
      break
    }
  }

  return currentStreak
}
