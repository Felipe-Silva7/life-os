import React, { useState } from 'react'
import {
  Trash2,
  Edit,
  Filter,
  Download,
  Gauge,
  AlertTriangle,
  CheckCircle
} from 'lucide-react'
import { useVehicleLogs, useDeleteVehicleLog, useUpdateVehicleLog } from '../hooks/useVehicles'
import type { VehicleLog } from '../../../services/vehicleService'
import { format, parseISO } from 'date-fns'
import { ptBR } from 'date-fns/locale'

interface ExpenseManagerProps {
  vehicleId: string
}

interface ExpenseFilters {
  tipo: string | null
  startDate: string | null
  endDate: string | null
  minValue: number | null
  maxValue: number | null
}

export function ExpenseManager({ vehicleId }: ExpenseManagerProps) {
  const { data: logs, isLoading } = useVehicleLogs(vehicleId)
  const deleteLog = useDeleteVehicleLog()
  const updateLog = useUpdateVehicleLog()
  
  const [editingLog, setEditingLog] = useState<VehicleLog | null>(null)
  const [showFilters, setShowFilters] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null)
  const [filters, setFilters] = useState<ExpenseFilters>({
    tipo: null,
    startDate: null,
    endDate: null,
    minValue: null,
    maxValue: null
  })

  const filteredLogs = logs?.filter(log => {
    if (filters.tipo && log.tipo !== filters.tipo) return false
    if (filters.startDate && log.data < filters.startDate) return false
    if (filters.endDate && log.data > filters.endDate) return false
    if (filters.minValue && (log.valor || 0) < filters.minValue) return false
    if (filters.maxValue && (log.valor || 0) > filters.maxValue) return false
    return true
  }) || []

  const totalExpenses = filteredLogs.reduce((sum, log) => sum + (log.valor || 0), 0)
  const totalRefuels = filteredLogs.filter(log => log.tipo === 'abastecimento').length
  const totalMaintenance = filteredLogs.filter(log => log.tipo === 'manutencao').length

  const handleDelete = async (logId: string) => {
    await deleteLog.mutateAsync(logId)
    setShowDeleteConfirm(null)
  }

  const handleEdit = (log: VehicleLog) => {
    setEditingLog(log)
  }

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingLog) return

    await updateLog.mutateAsync({
      id: editingLog.id,
      updates: {
        data: editingLog.data,
        km: editingLog.km,
        valor: editingLog.valor,
        observacoes: editingLog.observacoes,
        tipo: editingLog.tipo
      }
    })

    setEditingLog(null)
  }

  const getLogIcon = (type: string) => {
    switch (type) {
      case 'abastecimento': return <Gauge size={16} className="text-blue-400" />
      case 'manutencao': return <AlertTriangle size={16} className="text-orange-400" />
      case 'troca_oleo': return <CheckCircle size={16} className="text-green-400" />
      default: return <DollarSign size={16} className="text-gray-400" />
    }
  }

  const getLogTypeLabel = (type: string) => {
    switch (type) {
      case 'abastecimento': return 'Abastecimento'
      case 'manutencao': return 'Manutenção'
      case 'troca_oleo': return 'Troca de Óleo'
      default: return 'Despesa'
    }
  }

  if (isLoading) {
    return <div className="p-4 text-center text-gray-400">Carregando despesas...</div>
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Gestão de Despesas</h2>
        <div className="flex gap-2">
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="flex items-center gap-2 px-3 py-2 text-sm bg-surface border border-border rounded-lg hover:bg-surface/80"
          >
            <Filter size={16} />
            Filtros
          </button>
          <button className="flex items-center gap-2 px-3 py-2 text-sm bg-primary text-white rounded-lg hover:bg-primary/90">
            <Download size={16} />
            Exportar
          </button>
        </div>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-3 gap-4">
        <div className="glass-card p-4 text-center">
          <p className="text-sm text-gray-400">Total Gasto</p>
          <p className="text-xl font-bold text-green-400">
            R$ {totalExpenses.toFixed(2)}
          </p>
        </div>
        <div className="glass-card p-4 text-center">
          <p className="text-sm text-gray-400">Abastecimentos</p>
          <p className="text-xl font-bold text-blue-400">{totalRefuels}</p>
        </div>
        <div className="glass-card p-4 text-center">
          <p className="text-sm text-gray-400">Manutenções</p>
          <p className="text-xl font-bold text-orange-400">{totalMaintenance}</p>
        </div>
      </div>

      {/* Filters */}
      {showFilters && (
        <div className="glass-card p-4 space-y-4">
          <h3 className="font-medium">Filtros</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <select
              value={filters.tipo || ''}
              onChange={(e) => setFilters({ ...filters, tipo: e.target.value || null })}
              className="bg-background border border-border rounded-lg p-2 text-sm"
            >
              <option value="">Todos os tipos</option>
              <option value="abastecimento">Abastecimento</option>
              <option value="manutencao">Manutenção</option>
              <option value="troca_oleo">Troca de Óleo</option>
            </select>
            
            <input
              type="date"
              value={filters.startDate || ''}
              onChange={(e) => setFilters({ ...filters, startDate: e.target.value || null })}
              className="bg-background border border-border rounded-lg p-2 text-sm"
              placeholder="Data inicial"
            />
            
            <input
              type="date"
              value={filters.endDate || ''}
              onChange={(e) => setFilters({ ...filters, endDate: e.target.value || null })}
              className="bg-background border border-border rounded-lg p-2 text-sm"
              placeholder="Data final"
            />
            
            <input
              type="number"
              value={filters.minValue || ''}
              onChange={(e) => setFilters({ ...filters, minValue: e.target.value ? Number(e.target.value) : null })}
              className="bg-background border border-border rounded-lg p-2 text-sm"
              placeholder="Valor mínimo"
              step="0.01"
            />
          </div>
        </div>
      )}

      {/* Expenses List */}
      <div className="space-y-3">
        {filteredLogs.length === 0 ? (
          <div className="text-center py-8 text-gray-400">
            Nenhuma despesa encontrada
          </div>
        ) : (
          filteredLogs.map((log) => (
            <div key={log.id} className="glass-card p-4">
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-3">
                  <div className="p-2 bg-white/5 rounded-lg">
                    {getLogIcon(log.tipo || '')}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-medium">
                        {getLogTypeLabel(log.tipo || '')}
                      </span>
                      {log.km && (
                        <span className="text-xs text-gray-400 bg-white/5 px-2 py-1 rounded">
                          {log.km.toLocaleString()} km
                        </span>
                      )}
                    </div>
                    
                    <p className="text-sm text-gray-400 mb-2">
                      {format(parseISO(log.data), "dd 'de' MMMM 'de' yyyy", { locale: ptBR })}
                    </p>
                    
                    {log.observacoes && (
                      <p className="text-sm text-gray-300">{log.observacoes}</p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-lg font-bold text-green-400">
                    R$ {log.valor?.toFixed(2)}
                  </span>
                  
                  <div className="flex gap-1">
                    <button
                      onClick={() => handleEdit(log)}
                      className="p-1 hover:bg-white/10 rounded transition-colors"
                      title="Editar"
                    >
                      <Edit size={14} className="text-gray-400" />
                    </button>
                    
                    <button
                      onClick={() => setShowDeleteConfirm(log.id)}
                      className="p-1 hover:bg-red-500/20 rounded transition-colors"
                      title="Excluir"
                    >
                      <Trash2 size={14} className="text-red-400" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Edit Modal */}
      {editingLog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-md bg-surface border border-border rounded-2xl p-6">
            <h3 className="text-lg font-bold mb-4">Editar Despesa</h3>
            
            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div>
                <label className="block text-sm text-gray-400 mb-1">Data</label>
                <input
                  type="date"
                  value={editingLog.data}
                  onChange={(e) => setEditingLog({ ...editingLog, data: e.target.value })}
                  className="w-full bg-background border border-border rounded-lg p-2"
                  required
                />
              </div>
              
              <div>
                <label className="block text-sm text-gray-400 mb-1">Valor (R$)</label>
                <input
                  type="number"
                  step="0.01"
                  value={editingLog.valor || ''}
                  onChange={(e) => setEditingLog({ ...editingLog, valor: Number(e.target.value) })}
                  className="w-full bg-background border border-border rounded-lg p-2"
                  required
                />
              </div>
              
              <div>
                <label className="block text-sm text-gray-400 mb-1">Quilometragem</label>
                <input
                  type="number"
                  value={editingLog.km || ''}
                  onChange={(e) => setEditingLog({ ...editingLog, km: Number(e.target.value) })}
                  className="w-full bg-background border border-border rounded-lg p-2"
                />
              </div>
              
              <div>
                <label className="block text-sm text-gray-400 mb-1">Observações</label>
                <textarea
                  value={editingLog.observacoes || ''}
                  onChange={(e) => setEditingLog({ ...editingLog, observacoes: e.target.value })}
                  className="w-full bg-background border border-border rounded-lg p-2"
                  rows={3}
                />
              </div>
              
              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setEditingLog(null)}
                  className="flex-1 py-2 text-gray-400 hover:bg-white/5 rounded-lg"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 bg-primary text-white rounded-lg hover:bg-primary/90"
                >
                  Salvar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-md bg-surface border border-border rounded-2xl p-6">
            <h3 className="text-lg font-bold mb-4 text-red-400">Confirmar Exclusão</h3>
            
            <p className="text-gray-300 mb-6">
              Tem certeza que deseja excluir esta despesa? Esta ação não pode ser desfeita.
            </p>
            
            <div className="flex gap-3">
              <button
                onClick={() => setShowDeleteConfirm(null)}
                className="flex-1 py-2 text-gray-400 hover:bg-white/5 rounded-lg"
              >
                Cancelar
              </button>
              <button
                onClick={() => handleDelete(showDeleteConfirm)}
                className="flex-1 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600"
              >
                Excluir
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}