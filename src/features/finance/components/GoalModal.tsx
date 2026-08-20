import { useState, useEffect, type FormEvent } from 'react'
import { X, Target, Palette, Calendar, DollarSign, AlignLeft } from 'lucide-react'
import { useAuth } from '../../../context/AuthContext'
import { useCreateGoal, useUpdateGoal } from '../hooks/useFinance'
import type { FinancialGoal } from '../../../services/financeService'

interface GoalModalProps {
  goal?: FinancialGoal | null
  onClose: () => void
}

const PRESET_COLORS = [
  '#6366f1', // Indigo
  '#10b981', // Emerald
  '#3b82f6', // Blue
  '#f59e0b', // Amber
  '#ec4899', // Pink
  '#8b5cf6', // Purple
  '#06b6d4', // Cyan
  '#f43f5e', // Rose
]

export function GoalModal({ goal, onClose }: GoalModalProps) {
  const { user } = useAuth()
  const createGoal = useCreateGoal()
  const updateGoal = useUpdateGoal()

  const [titulo, setTitulo] = useState(goal?.titulo || '')
  const [descricao, setDescricao] = useState(goal?.descricao || '')
  const [valorAlvo, setValorAlvo] = useState(goal?.valor_alvo ? String(goal.valor_alvo) : '')
  const [valorAtual, setValorAtual] = useState(goal?.valor_atual ? String(goal.valor_atual) : '0')
  const [dataAlvo, setDataAlvo] = useState(goal?.data_alvo || '')
  const [cor, setCor] = useState(goal?.cor || PRESET_COLORS[0])
  const [error, setError] = useState('')

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')

    if (!titulo.trim()) {
      setError('Por favor, informe o título do objetivo.')
      return
    }

    const valorAlvoNum = parseFloat(valorAlvo.replace(',', '.'))
    if (isNaN(valorAlvoNum) || valorAlvoNum <= 0) {
      setError('Informe um valor alvo válido maior que zero.')
      return
    }

    const valorAtualNum = parseFloat(valorAtual.replace(',', '.')) || 0

    if (!user) return

    try {
      if (goal) {
        await updateGoal.mutateAsync({
          id: goal.id,
          updates: {
            titulo: titulo.trim(),
            descricao: descricao.trim() || null,
            valor_alvo: valorAlvoNum,
            valor_atual: valorAtualNum,
            data_alvo: dataAlvo || null,
            cor,
          }
        })
      } else {
        await createGoal.mutateAsync({
          user_id: user.id,
          titulo: titulo.trim(),
          descricao: descricao.trim() || null,
          valor_alvo: valorAlvoNum,
          valor_atual: valorAtualNum,
          data_alvo: dataAlvo || null,
          cor,
          status: valorAtualNum >= valorAlvoNum ? 'concluido' : 'em_progresso'
        })
      }
      onClose()
    } catch (err: any) {
      setError(err.message || 'Erro ao salvar objetivo.')
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/70 backdrop-blur-sm animate-in fade-in">
      <div className="glass-card w-full max-w-lg p-5 sm:p-6 rounded-3xl space-y-4 border border-border shadow-2xl max-h-[90dvh] overflow-y-auto">
        <div className="flex items-center justify-between sticky top-0 bg-surface/90 backdrop-blur-md pb-2 z-10">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 rounded-2xl bg-primary/20 text-primary">
              <Target size={20} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">
                {goal ? 'Editar Objetivo / Cofrinho' : 'Novo Objetivo / Cofrinho'}
              </h2>
              <p className="text-xs text-gray-400">Defina uma meta para juntar dinheiro</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 text-gray-400 hover:text-white rounded-full hover:bg-surface">
            <X size={20} />
          </button>
        </div>

        {error && (
          <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs rounded-xl">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-gray-300 block mb-1.5">
              Título do Objetivo *
            </label>
            <input
              type="text"
              required
              placeholder="Ex: Bicicleta nova, Reserva de emergência, Viagem"
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              className="w-full bg-surface border border-border rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-primary"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-gray-300 block mb-1.5">
                Valor Alvo (Meta) *
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-gray-400">
                  R$
                </span>
                <input
                  type="number"
                  step="0.01"
                  required
                  placeholder="3500.00"
                  value={valorAlvo}
                  onChange={(e) => setValorAlvo(e.target.value)}
                  className="w-full bg-surface border border-border rounded-xl pl-9 pr-4 py-2.5 text-sm text-white focus:outline-none focus:border-primary"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-gray-300 block mb-1.5">
                Valor Já Guardado Inicial
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-gray-400">
                  R$
                </span>
                <input
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  value={valorAtual}
                  onChange={(e) => setValorAtual(e.target.value)}
                  className="w-full bg-surface border border-border rounded-xl pl-9 pr-4 py-2.5 text-sm text-white focus:outline-none focus:border-primary"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-gray-300 block mb-1.5">
                Prazo / Data Alvo (Opcional)
              </label>
              <input
                type="date"
                value={dataAlvo}
                onChange={(e) => setDataAlvo(e.target.value)}
                className="w-full bg-surface border border-border rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-primary"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-gray-300 block mb-1.5">
                Cor do Cofrinho
              </label>
              <div className="flex items-center gap-2 pt-1">
                {PRESET_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setCor(c)}
                    className={`w-6 h-6 rounded-full transition-transform ${
                      cor === c ? 'scale-125 ring-2 ring-white ring-offset-2 ring-offset-background' : 'opacity-70 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-gray-300 block mb-1.5">
              Descrição / Observações (Opcional)
            </label>
            <textarea
              rows={2}
              placeholder="Ex: Modelo Aro 29 Shimano com freio hidráulico..."
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              className="w-full bg-surface border border-border rounded-xl px-4 py-2 text-sm text-white focus:outline-none focus:border-primary resize-none"
            />
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3 rounded-xl bg-surface border border-border text-gray-300 font-semibold text-sm hover:bg-surface/80 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={createGoal.isPending || updateGoal.isPending}
              className="flex-1 py-3 rounded-xl bg-primary hover:bg-primaryHover text-white font-bold text-sm transition-colors shadow-lg shadow-primary/25 disabled:opacity-50"
            >
              {goal ? 'Salvar Alterações' : 'Criar Objetivo'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
