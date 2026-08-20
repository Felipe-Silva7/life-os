export interface FinanceCategory {
  id: string
  label: string
  icon: string
  color: string
  isCustom?: boolean
}

export const DEFAULT_FINANCE_CATEGORIES: FinanceCategory[] = [
  { id: 'moradia', label: 'Moradia (Aluguel, Luz, Água)', icon: 'Home', color: '#6366f1' },
  { id: 'alimentacao', label: 'Alimentação & Mercado', icon: 'Utensils', color: '#10b981' },
  { id: 'transporte', label: 'Transporte & Veículos', icon: 'Car', color: '#3b82f6' },
  { id: 'saude', label: 'Saúde & Suplementação', icon: 'Activity', color: '#ec4899' },
  { id: 'educacao', label: 'Educação & Livros', icon: 'BookOpen', color: '#f59e0b' },
  { id: 'lazer', label: 'Lazer & Viagens', icon: 'Smile', color: '#8b5cf6' },
  { id: 'assinaturas', label: 'Assinaturas & Serviços', icon: 'CreditCard', color: '#14b8a6' },
  { id: 'investimentos', label: 'Investimentos & Reserva', icon: 'TrendingUp', color: '#06b6d4' },
  { id: 'trabalho', label: 'Trabalho / Salário', icon: 'Briefcase', color: '#22c55e' },
  { id: 'outros', label: 'Outros / Diversos', icon: 'MoreHorizontal', color: '#71717a' },
]

const STORAGE_KEY = 'lifeos_custom_finance_categories'

export const financeCategoryService = {
  getCustomCategories(): FinanceCategory[] {
    try {
      const stored = localStorage.getItem(STORAGE_KEY)
      if (!stored) return []
      return JSON.parse(stored) as FinanceCategory[]
    } catch {
      return []
    }
  },

  getAllCategories(): FinanceCategory[] {
    const custom = this.getCustomCategories()
    return [...DEFAULT_FINANCE_CATEGORIES, ...custom]
  },

  getCategoryById(id: string): FinanceCategory {
    const all = this.getAllCategories()
    const found = all.find(c => c.id.toLowerCase() === id.toLowerCase())
    if (found) return found

    // Fallback formatado caso seja uma categoria personalizada sem registro
    const cleanLabel = id.replace(/^(custom_)/, '').replace(/_/g, ' ')
    const formattedLabel = cleanLabel.charAt(0).toUpperCase() + cleanLabel.slice(1)
    return {
      id,
      label: formattedLabel,
      icon: 'Tag',
      color: '#6366f1',
      isCustom: true
    }
  },

  addCustomCategory(label: string, color = '#6366f1', icon = 'Tag'): FinanceCategory {
    const trimmed = label.trim()
    if (!trimmed) throw new Error('Nome da categoria é obrigatório')

    // Gerar um ID seguro a partir do nome
    const slug = trimmed
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]/g, '_')
      .replace(/_+/g, '_')

    const newId = `custom_${slug}_${Date.now().toString().slice(-4)}`

    const newCategory: FinanceCategory = {
      id: newId,
      label: trimmed,
      icon,
      color,
      isCustom: true
    }

    const current = this.getCustomCategories()
    const updated = [...current, newCategory]
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated))

    // Disparar evento para atualizar qualquer componente ouvindo
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('finance_categories_updated', { detail: newCategory }))
    }

    return newCategory
  },

  deleteCustomCategory(id: string): void {
    const current = this.getCustomCategories()
    const updated = current.filter(c => c.id !== id)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated))

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('finance_categories_updated'))
    }
  }
}
