import { useState, useEffect, useCallback } from 'react'
import {
  financeCategoryService,
  type FinanceCategory
} from '../../../services/financeCategoryService'

export function useFinanceCategories() {
  const [categories, setCategories] = useState<FinanceCategory[]>(() =>
    financeCategoryService.getAllCategories()
  )

  const reloadCategories = useCallback(() => {
    setCategories(financeCategoryService.getAllCategories())
  }, [])

  useEffect(() => {
    const handleUpdate = () => reloadCategories()
    window.addEventListener('finance_categories_updated', handleUpdate)
    window.addEventListener('storage', handleUpdate)

    return () => {
      window.removeEventListener('finance_categories_updated', handleUpdate)
      window.removeEventListener('storage', handleUpdate)
    }
  }, [reloadCategories])

  const addCategory = useCallback((label: string, color?: string, icon?: string) => {
    const newCat = financeCategoryService.addCustomCategory(label, color, icon)
    reloadCategories()
    return newCat
  }, [reloadCategories])

  const deleteCategory = useCallback((id: string) => {
    financeCategoryService.deleteCustomCategory(id)
    reloadCategories()
  }, [reloadCategories])

  const getCategory = useCallback((id: string) => {
    return financeCategoryService.getCategoryById(id)
  }, [])

  return {
    categories,
    customCategories: categories.filter(c => c.isCustom),
    addCategory,
    deleteCategory,
    getCategory
  }
}
