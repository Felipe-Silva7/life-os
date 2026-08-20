import { describe, it, expect, beforeEach } from 'vitest'
import {
  financeCategoryService,
  DEFAULT_FINANCE_CATEGORIES
} from '../financeCategoryService'

describe('Finance Category Service', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('returns all default categories when no custom ones exist', () => {
    const all = financeCategoryService.getAllCategories()
    expect(all.length).toBe(DEFAULT_FINANCE_CATEGORIES.length)
    expect(all[0].id).toBe('moradia')
  })

  it('adds and persists a custom category', () => {
    const custom = financeCategoryService.addCustomCategory('Pet & Veterinário', '#ec4899')
    expect(custom.label).toBe('Pet & Veterinário')
    expect(custom.color).toBe('#ec4899')
    expect(custom.isCustom).toBe(true)

    const all = financeCategoryService.getAllCategories()
    expect(all.length).toBe(DEFAULT_FINANCE_CATEGORIES.length + 1)
    expect(all.some(c => c.label === 'Pet & Veterinário')).toBe(true)
  })

  it('retrieves category by ID or falls back gracefully', () => {
    const defaultCat = financeCategoryService.getCategoryById('moradia')
    expect(defaultCat.label).toContain('Moradia')

    const unknownCat = financeCategoryService.getCategoryById('custom_viagem_1234')
    expect(unknownCat).toBeDefined()
    expect(unknownCat.label).toBe('Viagem 1234')
  })

  it('deletes a custom category', () => {
    const custom = financeCategoryService.addCustomCategory('Cursos Online', '#f59e0b')
    expect(financeCategoryService.getCustomCategories().length).toBe(1)

    financeCategoryService.deleteCustomCategory(custom.id)
    expect(financeCategoryService.getCustomCategories().length).toBe(0)
  })
})
