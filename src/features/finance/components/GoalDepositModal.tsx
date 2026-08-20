import { useState, type FormEvent } from 'react'
import { X, ArrowDownRight, ArrowUpRight, DollarSign, Plus, Minus } from 'lucide-react'
import { useAuth } from '../../../context/AuthContext'
import { useAddGoalTransaction } from '../hooks/useFinance'
import { getTodayDateString } from '../../../utils/dateUtils'
import type { FinancialGoal } from '../../../services/financeService'

interface GoalDepositModalProps {
  goal: FinancialGoal
  defaultType?: 'deposito' | 'resgate'
  onClose: () => void
}

const PRESET_AMOUNTS = [20, 50, 100, 200, 500]

export function GoalDepositModal({ goal, defaultType = 'deposito', onClose }: GoalDepositModalProps) {
  const { user } = useAuth()
  const addTransaction = useAddGoalTransaction()

  const [tipo, setTipo] = useState<'deposito' | 'resgate'>(defaultType)
  const [valor, setValor] = useState('')
  const [data, setData] = useState(getTodayDateString())
  const [observacoes, setObservacoes] = useState('')
  const [error, setError] = useState('')

  const valorAtual = Number(goal.valor_atual) || 0

  const handlePresetClick = (amount: number) => {
    const currentVal = parseFloat(valor.replace(',', '.')) || 0
    setValor(String(currentVal + amount))
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')

    const valorNum = parseFloat(valor.replace(',', '.'))
    if (isNaN(valorNum) || valorNum <= 0) {
      setError('Por favor, informe um valor válido maior que zero.')
      return
    }

    if (tipo === 'resgate' && valorNum > valorAtual) {
      setError(`Você não pode resgatar mais do que o saldo atual do cofrinho (R$ ${valorAtual.toFixed(2)}).`)
      return
    }

    if (!user) return

    try {
      await addTransaction.mutateAsync({
        goal_id: goal.id,
        user_id: user.id,
        tipo,
        valor: valorNum,
        data,
        observacoes: observacoes.trim() || null
      })
      onClose()
    } catch (err: any) {
      setError(err.message || 'Erro ao registrar movimentação no cofrinho.')
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/70 backdrop-blur-sm animate-in fade-in">
      <div className="glass-card w-full max-w-md p-5 sm:p-6 rounded-3xl space-y-4 border border-border shadow-2xl max-h-[90dvh] overflow-y-auto">
        <div className="flex items-center justify-between sticky top-0 bg-surface/90 backdrop-blur-md pb-2 z-10">
          <div className="flex items-center gap-2.5">
            <div className={`p-2.5 rounded-2xl ${
              tipo === 'deposito' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'
            }`}>
              {tipo === 'deposito' ? <ArrowDownRight size={20} /> : <ArrowUpRight size={20} />}
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">
                {tipo === 'deposito' ? 'Guardar Dinheiro' : 'Resgatar do Cofrinho'}
              </h2>
              <p className="text-xs text-gray-400">{goal.titulo}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 text-gray-400 hover:text-white rounded-full hover:bg-surface">
            <X size={20} />
          </button>
        </div>

        {/* Tipo Toggle */}
        <div className="flex p-1 bg-surface rounded-2xl border border-border">
          <button
            type="button"
            onClick={() => setTipo('deposito')}
            className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 ${
              tipo === 'deposito'
                ? 'bg-emerald-500 text-white shadow-md'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <Plus size={14} /> Guardar (+ Aporte)
          </button>
          <button
            type="button"
            onClick={() => setTipo('resgate')}
            className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 ${
              tipo === 'resgate'
                ? 'bg-rose-500 text-white shadow-md'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <Minus size={14} /> Resgatar (- Saque)
          </button>
        </div>

        {error && (
          <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs rounded-xl">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <div className="flex justify-between items-center mb-1.5">
              <label className="text-xs font-semibold text-gray-300">
                Valor da Movimentação *
              </label>
              <span className="text-xs text-gray-400">
                Saldo: <strong className="text-white">R$ {valorAtual.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</strong>
              </span>
            </div>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-gray-400">
                R$
              </span>
              <input
                type="number"
                step="0.01"
                required
                placeholder="100.00"
                value={valor}
                onChange={(e) => setValor(e.target.value)}
                className="w-full bg-surface border border-border rounded-xl pl-10 pr-4 py-3 text-base font-bold text-white focus:outline-none focus:border-primary"
              />
            </div>
          </div>

          {/* Quick preset chips */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[11px] text-gray-400 mr-1">Atalhos:</span>
            {PRESET_AMOUNTS.map((amt) => (
              <button
                key={amt}
                type="button"
                onClick={() => handlePresetClick(amt)}
                className="px-2.5 py-1 rounded-xl bg-surface hover:bg-surface/80 border border-border text-xs font-bold text-gray-300 hover:text-primary transition-colors"
              >
                + R${amt}
              </button>
            ))}
          </div>

          <div>
            <label className="text-xs font-semibold text-gray-300 block mb-1.5">
              Data do Registro
            </label>
            <input
              type="date"
              required
              value={data}
              onChange={(e) => setData(e.target.value)}
              className="w-full bg-surface border border-border rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-primary"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-gray-300 block mb-1.5">
              Motivo / Observação (Opcional)
            </label>
            <input
              type="text"
              placeholder="Ex: Sobra do salário, freela, economia..."
              value={observacoes}
              onChange={(e) => setObservacoes(e.target.value)}
              className="w-full bg-surface border border-border rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-primary"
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
              disabled={addTransaction.isPending}
              className={`flex-1 py-3 rounded-xl text-white font-bold text-sm transition-colors shadow-lg disabled:opacity-50 ${
                tipo === 'deposito'
                  ? 'bg-emerald-500 hover:bg-emerald-600 shadow-emerald-500/25'
                  : 'bg-rose-500 hover:bg-rose-600 shadow-rose-500/25'
              }`}
            >
              {addTransaction.isPending ? 'Registrando...' : tipo === 'deposito' ? 'Confirmar Aporte' : 'Confirmar Resgate'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
