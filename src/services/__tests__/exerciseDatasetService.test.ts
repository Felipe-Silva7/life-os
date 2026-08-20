import { describe, it, expect } from 'vitest'
import { exerciseDatasetService, MUSCLE_GROUPS_FILTER } from '../exerciseDatasetService'

describe('Exercise Dataset Service', () => {
  it('retrieves all exercises when no filter is applied', () => {
    const all = exerciseDatasetService.getExercises()
    expect(all.length).toBeGreaterThan(15)
  })

  it('filters exercises by muscle group (e.g. Peito)', () => {
    const chestExercises = exerciseDatasetService.getExercises('', 'peito')
    expect(chestExercises.length).toBeGreaterThan(0)
    expect(chestExercises.some(e => e.name_pt.includes('Supino'))).toBe(true)
  })

  it('filters exercises by equipment (e.g. halteres / dumbbell)', () => {
    const dumbbellExercises = exerciseDatasetService.getExercises('', 'todos', 'halteres')
    expect(dumbbellExercises.length).toBeGreaterThan(0)
    expect(dumbbellExercises.every(e => e.equipment === 'dumbbell' || e.equipment_pt.includes('Halter'))).toBe(true)
  })

  it('searches exercises by query text in Portuguese and English', () => {
    const supinoResults = exerciseDatasetService.getExercises('supino')
    expect(supinoResults.length).toBeGreaterThan(0)

    const squatResults = exerciseDatasetService.getExercises('squat')
    expect(squatResults.length).toBeGreaterThan(0)
  })

  it('retrieves exercise by ID with instruction steps and gif url', () => {
    const item = exerciseDatasetService.getExerciseById('0025')
    expect(item).toBeDefined()
    expect(item?.name_pt).toBe('Supino Reto com Barra')
    expect(item?.gif_url).toContain('.gif')
    expect(item?.instruction_steps_pt.length).toBeGreaterThan(0)
  })
})
