import React, { useState, useEffect } from 'react'
import { X, Plus, Save, TrendingUp, TrendingDown } from 'lucide-react'
import {
  FINANCE_CATEGORIES,
  type Transaction,
  type TransactionInsert
} from '../../../services/financeService'
import { useAddTransaction, useUpdateTransaction } from '../hooks/useFinance'
import { useAuth } from '../../../context/AuthContext'
import { getTodayDateString } from '../../../utils/dateUtils'

interface TransactionModalProps {
  transaction?: Transaction | null
  onClose: () => void
  defaultType?: 'receita' | 'despesa'
}

export function TransactionModal({ transaction, onClose, defaultType = 'despesa' }: TransactionModalProps) {
  const { user } = useAuth()
  const addTransaction = useAddTransaction()
  const updateTransaction = useUpdateTransaction()

  const [tipo, setTipo] = useState<'receita' | 'despesa'>(transaction?.tipo || defaultType)
  const [descricao, setDescricao] = useState(transaction?.descricao || '')
  const [valor, setValor] = useState(transaction?.valor ? String(transaction.valor) : '')
  const [categoria, setCategoria] = useState(transaction?.categoria || 'alimentacao')
  const [data, setData] = useState(transaction?.data || getTodayDateString())
  const [status, setStatus] = useState<'pago' | 'pendente' | 'agendado'>(transaction?.status || 'pago')
  const [metodoPagamento, setMetodoPagamento] = useState<any>(transaction?.metodo_pagamento || 'pix')
  const [observacoes, setObservacoes] = useState(transaction?.observacoes || '')

  useEffect(() => {
    if (transaction) {
      setTipo(transaction.tipo)
      setDescricao(transaction.descricao)
      setValor(String(transaction.valor))
      setCategoria(transaction.categoria)
      setData(transaction.data)
      setStatus(transaction.status)
      setMetodoPagamento(transaction.metodo_pagamento || 'pix')
      setObservacoes(transaction.observacoes || '')
    }
  }, [transaction])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user || !descricao || !valor) return

    const numValor = Number(valor.replace(',', '.'))
    if (isNaN(numValor) || numValor <= 0) return

    if (transaction) {
      await updateTransaction.mutateAsync({
        id: transaction.id,
        updates: {
          tipo,
          descricao,
          valor: numValor,
          categoria,
          data,
          status,
          metodo_pagamento: metodoPagamento,
          observacoes
        }
      })
    } else {
      const newTransaction: TransactionInsert = {
        user_id: user.id,
        tipo,
        descricao,
        valor: numValor,
        categoria,
        data,
        status,
        metodo_pagamento: metodoPagamento,
        observacoes
      }
      await addTransaction.mutateAsync(newTransaction)
    }

    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-4 animate-in fade-in duration-150">
      <div className="w-full max-w-md bg-surface border border-border rounded-2xl overflow-hidden shadow-2xl flex flex-col max-h-[90dvh]">
        <div className="flex justify-between items-center p-4 border-b border-border bg-background/50 shrink-0">
          <h2 className="text-base sm:text-lg font-bold text-white">
            {transaction ? 'Editar Transação' : 'Nova Transação'}
          </h2>
          <button 
            type="button" 
            onClick={onClose} 
            className="p-1.5 text-gray-400 hover:text-white hover:bg-white/10 rounded-full transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Tipo Toggle */}
          <div className="grid grid-cols-2 gap-2 p-1 bg-background rounded-xl border border-border">
            <button
              type="button"
              onClick={() => setTipo('despesa')}
              className={`py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
                tipo === 'despesa'
                  ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <TrendingDown size={14} /> Saída (Despesa)
            </button>
            <button
              type="button"
              onClick={() => setTipo('receita')}
              className={`py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
                tipo === 'receita'
                  ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <TrendingUp size={14} /> Entrada (Receita)
            </button>
          </div>

          {/* Valor */}
          <div>
            <label className="block text-xs text-gray-400 mb-1">Valor (R$)</label>
            <input
              type="number"
              step="0.01"
              value={valor}
              onChange={e => setValor(e.target.value)}
              className="w-full bg-background border border-border rounded-xl p-3 text-xl font-bold text-white focus:border-primary outline-none"
              placeholder="0,00"
              required
              autoFocus
            />
          </div>

          {/* Descrição */}
          <div>
            <label className="block text-xs text-gray-400 mb-1">Descrição</label>
            <input
              value={descricao}
              onChange={e => setDescricao(e.target.value)}
              className="w-full bg-background border border-border rounded-xl p-2.5 text-sm text-white focus:border-primary outline-none"
              placeholder="Ex: Supermercado, Salário, Gasolina"
              required
            />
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

          {/* Data e Status */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-gray-400 mb-1">Data</label>
              <input
                type="date"
                value={data}
                onChange={e => setData(e.target.value)}
                className="w-full bg-background border border-border rounded-xl p-2.5 text-xs text-white focus:border-primary outline-none"
                required
              />
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1">Status</label>
              <select
                value={status}
                onChange={e => setStatus(e.target.value as any)}
                className="w-full bg-background border border-border rounded-xl p-2.5 text-xs text-white focus:border-primary outline-none"
              >
                <option value="pago">{tipo === 'receita' ? 'Recebido' : 'Pago'}</option>
                <option value="pendente">Pendente</option>
                <option value="agendado">Agendado</option>
              </select>
            </div>
          </div>

          {/* Método de Pagamento */}
          <div>
            <label className="block text-xs text-gray-400 mb-1">Forma de Pagamento</label>
            <select
              value={metodoPagamento}
              onChange={e => setMetodoPagamento(e.target.value)}
              className="w-full bg-background border border-border rounded-xl p-2.5 text-sm text-white focus:border-primary outline-none"
            >
              <option value="pix">Pix</option>
              <option value="cartao_credito">Cartão de Crédito</option>
              <option value="cartao_debito">Cartão de Débito</option>
              <option value="dinheiro">Dinheiro em Espécie</option>
              <option value="boleto">Boleto Bancário</option>
              <option value="outro">Outro</option>
            </select>
          </div>

          {/* Observações */}
          <div>
            <label className="block text-xs text-gray-400 mb-1">Observações (Opcional)</label>
            <textarea
              value={observacoes}
              onChange={e => setObservacoes(e.target.value)}
              rows={2}
              className="w-full bg-background border border-border rounded-xl p-2.5 text-sm text-white focus:border-primary outline-none resize-none"
              placeholder="Detalhes adicionais..."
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
              disabled={addTransaction.isPending || updateTransaction.isPending}
              className="flex-1 py-3 bg-primary text-white rounded-xl text-sm font-semibold hover:bg-primaryHover transition-colors flex items-center justify-center gap-2 shadow-lg shadow-primary/25"
            >
              {transaction ? <Save size={16} /> : <Plus size={16} />}
              {transaction ? 'Salvar Alterações' : 'Adicionar Transação'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
