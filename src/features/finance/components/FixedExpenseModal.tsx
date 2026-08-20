import React, { useState, useEffect } from 'react'
import { X, Plus, Save } from 'lucide-react'
import {
  FINANCE_CATEGORIES,
  type FixedExpense,
  type FixedExpenseInsert
} from '../../../services/financeService'
import { useAddFixedExpense, useUpdateFixedExpense } from '../hooks/useFinance'
import { useAuth } from '../../../context/AuthContext'

interface FixedExpenseModalProps {
  expense?: FixedExpense | null
  onClose: () => void
}

export function FixedExpenseModal({ expense, onClose }: FixedExpenseModalProps) {
  const { user } = useAuth()
  const addFixedExpense = useAddFixedExpense()
  const updateFixedExpense = useUpdateFixedExpense()

  const [nome, setNome] = useState(expense?.nome || '')
  const [categoria, setCategoria] = useState(expense?.categoria || 'moradia')
  const [valor, setValor] = useState(expense?.valor ? String(expense.valor) : '')
  const [frequencia, setFrequencia] = useState<'mensal' | 'semanal' | 'anual'>(expense?.frequencia || 'mensal')
  const [diaVencimento, setDiaVencimento] = useState(expense?.dia_vencimento ? String(expense.dia_vencimento) : '5')
  const [ativo, setAtivo] = useState(expense?.ativo !== undefined ? expense.ativo : true)
  const [observacoes, setObservacoes] = useState(expense?.observacoes || '')

  useEffect(() => {
    if (expense) {
      setNome(expense.nome)
      setCategoria(expense.categoria)
      setValor(String(expense.valor))
      setFrequencia(expense.frequencia)
      setDiaVencimento(String(expense.dia_vencimento))
      setAtivo(expense.ativo)
      setObservacoes(expense.observacoes || '')
    }
  }, [expense])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user || !nome || !valor) return

    const numValor = Number(valor.replace(',', '.'))
    const numDia = Number(diaVencimento)
    if (isNaN(numValor) || numValor <= 0 || isNaN(numDia)) return

    if (expense) {
      await updateFixedExpense.mutateAsync({
        id: expense.id,
        updates: {
          nome,
          categoria,
          valor: numValor,
          frequencia,
          dia_vencimento: numDia,
          ativo,
          observacoes
        }
      })
    } else {
      const newExpense: FixedExpenseInsert = {
        user_id: user.id,
        nome,
        categoria,
        valor: numValor,
        frequencia,
        dia_vencimento: numDia,
        ativo,
        observacoes
      }
      await addFixedExpense.mutateAsync(newExpense)
    }

    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-150">
      <div className="w-full max-w-md bg-surface border border-border rounded-2xl overflow-hidden shadow-2xl">
        <div className="flex justify-between items-center p-4 border-b border-border bg-background/50">
          <h2 className="text-lg font-bold text-white">
            {expense ? 'Editar Gasto Fixo' : 'Novo Gasto Fixo / Recorrente'}
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full transition-colors">
            <X size={18} className="text-gray-400" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4 max-h-[85vh] overflow-y-auto">
          {/* Nome */}
          <div>
            <label className="block text-xs text-gray-400 mb-1">Nome do Gasto Fixo</label>
            <input
              value={nome}
              onChange={e => setNome(e.target.value)}
              className="w-full bg-background border border-border rounded-xl p-3 text-white font-medium focus:border-primary outline-none"
              placeholder="Ex: Aluguel, Internet, Academia, Mercado Semanal"
              required
              autoFocus
            />
          </div>

          {/* Valor */}
          <div>
            <label className="block text-xs text-gray-400 mb-1">Valor Estimado (R$)</label>
            <input
              type="number"
              step="0.01"
              value={valor}
              onChange={e => setValor(e.target.value)}
              className="w-full bg-background border border-border rounded-xl p-3 text-xl font-bold text-white focus:border-primary outline-none"
              placeholder="0,00"
              required
            />
          </div>

          {/* Frequência */}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs text-gray-400 mb-1">Frequência</label>
              <select
                value={frequencia}
                onChange={e => setFrequencia(e.target.value as any)}
                className="w-full bg-background border border-border rounded-xl p-2.5 text-sm text-white focus:border-primary outline-none"
              >
                <option value="mensal">Mensal</option>
                <option value="semanal">Semanal</option>
                <option value="anual">Anual</option>
              </select>
            </div>

            <div>
              <label className="block text-xs text-gray-400 mb-1">
                {frequencia === 'semanal' ? 'Dia da Semana (1=Seg, 7=Dom)' : 'Dia de Vencimento'}
              </label>
              <input
                type="number"
                min="1"
                max={frequencia === 'semanal' ? 7 : 31}
                value={diaVencimento}
                onChange={e => setDiaVencimento(e.target.value)}
                className="w-full bg-background border border-border rounded-xl p-2.5 text-sm text-white focus:border-primary outline-none"
                required
              />
            </div>
          </div>

          {/* Categoria */}
          <div>
            <label className="block text-xs text-gray-400 mb-1">Categoria</label>
            <select
              value={categoria}
              onChange={e => setCategoria(e.target.value)}
              className="w-full bg-background border border-border rounded-xl p-2.5 text-sm text-white focus:border-primary outline-none"
            >
              {FINANCE_CATEGORIES.map(cat => (
                <option key={cat.id} value={cat.id}>
                  {cat.label}
                </option>
              ))}
            </select>
          </div>

          {/* Status Ativo */}
          <div className="flex items-center gap-3 p-3 bg-background rounded-xl border border-border">
            <input
              type="checkbox"
              id="ativoCheckbox"
              checked={ativo}
              onChange={e => setAtivo(e.target.checked)}
              className="w-4 h-4 rounded text-primary focus:ring-primary bg-surface border-border"
            />
            <label htmlFor="ativoCheckbox" className="text-xs text-gray-300 cursor-pointer">
              Gasto Ativo (incluir na previsão orçamentária do mês)
            </label>
          </div>

          {/* Observações */}
          <div>
            <label className="block text-xs text-gray-400 mb-1">Observações (Opcional)</label>
            <textarea
              value={observacoes}
              onChange={e => setObservacoes(e.target.value)}
              rows={2}
              className="w-full bg-background border border-border rounded-xl p-2.5 text-sm text-white focus:border-primary outline-none resize-none"
              placeholder="Chave pix para pagamento, código de barras, etc."
            />
          </div>

          {/* Ações */}
          <div className="pt-2 flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3 text-gray-400 hover:bg-white/5 rounded-xl text-sm font-medium transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={addFixedExpense.isPending || updateFixedExpense.isPending}
              className="flex-1 py-3 bg-primary text-white rounded-xl text-sm font-semibold hover:bg-primaryHover transition-colors flex items-center justify-center gap-2 shadow-lg shadow-primary/25"
            >
              {expense ? <Save size={16} /> : <Plus size={16} />}
              {expense ? 'Salvar Alterações' : 'Salvar Gasto Fixo'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
