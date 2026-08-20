import { describe, it, expect } from 'vitest'

describe('Gym & Workout Utilities', () => {
  it('calculates total workout volume (sets * reps * weight)', () => {
    const sets = [
      { reps: 10, weight: 80 },
      { reps: 10, weight: 80 },
      { reps: 8, weight: 85 },
      { reps: 6, weight: 90 }
    ]

    const totalVolume = sets.reduce((sum, s) => sum + (s.reps * s.weight), 0)
    expect(totalVolume).toBe((10 * 80) + (10 * 80) + (8 * 85) + (6 * 90))
    expect(totalVolume).toBe(2820)
  })

  it('determines the personal record (max load) from a workout session', () => {
    const logs = [
      { serie: 1, reps: 12, carga_kg: 50 },
      { serie: 2, reps: 10, carga_kg: 60 },
      { serie: 3, reps: 8, carga_kg: 70 },
      { serie: 4, reps: 6, carga_kg: 65 }
    ]

    const pr = Math.max(...logs.map(l => l.carga_kg))
    expect(pr).toBe(70)
  })
})
