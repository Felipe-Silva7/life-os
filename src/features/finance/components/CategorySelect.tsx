import { useState } from 'react'
import { Plus, X, Tag, Check, Trash2 } from 'lucide-react'
import { useFinanceCategories } from '../hooks/useFinanceCategories'

interface CategorySelectProps {
  value: string
  onChange: (value: string) => void
  className?: string
  id?: string
  required?: boolean
}

const CATEGORY_COLORS = [
  { label: 'Índigo', value: '#6366f1' },
  { label: 'Esmeralda', value: '#10b981' },
  { label: 'Âmbar', value: '#f59e0b' },
  { label: 'Rosa', value: '#ec4899' },
  { label: 'Ciano', value: '#06b6d4' },
  { label: 'Roxo', value: '#8b5cf6' },
  { label: 'Laranja', value: '#f97316' },
  { label: 'Cinza', value: '#71717a' },
]

export function CategorySelect({
  value,
  onChange,
  className = '',
  id,
  required = true
}: CategorySelectProps) {
  const { categories, addCategory, deleteCategory } = useFinanceCategories()
  const [isCreating, setIsCreating] = useState(false)
  const [newLabel, setNewLabel] = useState('')
  const [newColor, setNewColor] = useState(CATEGORY_COLORS[0].value)
  const [error, setError] = useState('')

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault()
    e.stopPropagation()

    const trimmed = newLabel.trim()
    if (!trimmed) {
      setError('Informe o nome da categoria')
      return
    }

    try {
      const created = addCategory(trimmed, newColor)
      onChange(created.id)
      setNewLabel('')
      setError('')
      setIsCreating(false)
    } catch (err: any) {
      setError(err.message || 'Erro ao criar categoria')
    }
  }

  const defaultCategories = categories.filter(c => !c.isCustom)
  const customCategories = categories.filter(c => c.isCustom)

  return (
    <div className="space-y-2">
      {!isCreating ? (
        <div className="space-y-1.5">
          <div className="flex gap-2">
            <select
              id={id}
              value={value}
              onChange={e => {
                if (e.target.value === '__new__') {
                  setIsCreating(true)
                } else {
                  onChange(e.target.value)
                }
              }}
              required={required}
              className={`flex-1 bg-background border border-border rounded-xl p-2.5 text-sm text-white focus:border-primary outline-none ${className}`}
            >
              <optgroup label="Categorias Padrão">
                {defaultCategories.map(cat => (
                  <option key={cat.id} value={cat.id}>
                    {cat.label}
                  </option>
                ))}
              </optgroup>

              {customCategories.length > 0 && (
                <optgroup label="Minhas Categorias Personalizadas">
                  {customCategories.map(cat => (
                    <option key={cat.id} value={cat.id}>
                      ⭐ {cat.label}
                    </option>
                  ))}
                </optgroup>
              )}

              <option value="__new__" className="text-primary font-bold">
                + Criar Nova Categoria...
              </option>
            </select>

            <button
              type="button"
              onClick={() => setIsCreating(true)}
              className="px-3 py-2 bg-primary/10 hover:bg-primary/20 text-primary border border-primary/30 rounded-xl text-xs font-semibold flex items-center gap-1 transition-colors shrink-0"
              title="Adicionar nova categoria personalizada"
            >
              <Plus size={14} /> Nova
            </button>
          </div>
        </div>
      ) : (
        /* Painel de Criação Inline */
        <div className="p-3 bg-background/90 border border-primary/40 rounded-2xl space-y-3 animate-in fade-in">
          <div className="flex justify-between items-center">
            <span className="text-xs font-bold text-white flex items-center gap-1.5">
              <Tag size={13} className="text-primary" /> Criar Categoria de Gasto
            </span>
            <button
              type="button"
              onClick={() => {
                setIsCreating(false)
                setError('')
              }}
              className="p-1 text-gray-400 hover:text-white rounded-md"
            >
              <X size={14} />
            </button>
          </div>

          <div className="space-y-2">
            <input
              type="text"
              placeholder="Nome (ex: Pet, Jogos, Manutenção, Cursos...)"
              value={newLabel}
              onChange={e => setNewLabel(e.target.value)}
              className="w-full bg-surface border border-border rounded-xl p-2 text-xs sm:text-sm text-white focus:border-primary outline-none placeholder:text-gray-500"
              autoFocus
            />

            {/* Paleta de Cores */}
            <div>
              <span className="text-[10px] text-gray-400 block mb-1.5 font-medium">Escolha uma cor:</span>
              <div className="flex gap-1.5 flex-wrap">
                {CATEGORY_COLORS.map(c => (
                  <button
                    key={c.value}
                    type="button"
                    onClick={() => setNewColor(c.value)}
                    className="w-6 h-6 rounded-full flex items-center justify-center transition-transform hover:scale-110"
                    style={{ backgroundColor: c.value }}
                    title={c.label}
                  >
                    {newColor === c.value && <Check size={12} className="text-white drop-shadow" />}
                  </button>
                ))}
              </div>
            </div>

            {error && <p className="text-[11px] text-rose-400">{error}</p>}
          </div>

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                setIsCreating(false)
                setError('')
              }}
              className="flex-1 py-1.5 bg-surface text-gray-400 hover:text-white rounded-xl text-xs font-medium"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleCreate}
              className="flex-1 py-1.5 bg-primary hover:bg-primaryHover text-white rounded-xl text-xs font-bold shadow-md shadow-primary/20 flex items-center justify-center gap-1"
            >
              <Check size={13} /> Salvar e Usar
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
