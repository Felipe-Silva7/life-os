import React, { useState, FormEvent } from 'react'
import {
  Plus,
  Trash2,
  Edit,
  Wrench,
  MapPin,
  FileText,
  X
} from 'lucide-react'
import { useMaintenances, useAddMaintenance, useUpdateMaintenance, useDeleteMaintenance } from '../hooks/useVehicles'
import type { Maintenance } from '../../../services/vehicleService'
import { format, parseISO } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { useImageDelete } from '../../../hooks/useImageUpload'
import { ImageUpload } from '../../../components/ImageUpload'
import { supabase } from '../../../lib/supabaseClient'

interface MaintenanceManagerProps {
  vehicleId: string
}

export function MaintenanceManager({ vehicleId }: MaintenanceManagerProps) {
  const { data: maintenances, isLoading } = useMaintenances(vehicleId)
  const addMaintenance = useAddMaintenance()
  const updateMaintenance = useUpdateMaintenance()
  const deleteMaintenance = useDeleteMaintenance()
  const { deleteImage } = useImageDelete()

  const [showAddForm, setShowAddForm] = useState(false)
  const [editingMaintenance, setEditingMaintenance] = useState<Maintenance | null>(null)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null)
  
  const [serviceType, setServiceType] = useState('')
  const [description, setDescription] = useState('')
  const [cost, setCost] = useState('')
  const [date, setDate] = useState(new Date().toISOString().split('T')[0])
  const [location, setLocation] = useState('')
  const [km, setKm] = useState('')
  const [invoiceUrl, setInvoiceUrl] = useState<string | null>(null)
  const [invoicePath, setInvoicePath] = useState<string | null>(null)
  const [formError, setFormError] = useState('')
  const [uploadError, setUploadError] = useState('')

  const resetForm = () => {
    setServiceType('')
    setDescription('')
    setCost('')
    setDate(new Date().toISOString().split('T')[0])
    setLocation('')
    setKm('')
    setInvoiceUrl(null)
    setInvoicePath(null)
    setFormError('')
    setUploadError('')
  }

  const handleImageUploadSuccess = (result: { url: string; path: string }) => {
    setInvoiceUrl(result.url)
    setInvoicePath(result.path)
    setUploadError('')
  }

  const handleImageUploadError = (error: string) => {
    setUploadError(error)
  }

  const handleDeleteInvoice = async () => {
    if (invoicePath && invoicePath.startsWith('maintenances/')) {
      await deleteImage(invoicePath)
    }
    setInvoiceUrl(null)
    setInvoicePath(null)
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setFormError('')

    if (!serviceType) {
      setFormError('Tipo de serviço é obrigatório.')
      return
    }

    const costValue = cost ? Number(cost.replace(',', '.')) : null
    const kmValue = km ? Number(km) : null

    if (cost && isNaN(costValue!)) {
      setFormError('Custo deve ser um número válido.')
      return
    }
    if (km && isNaN(kmValue!)) {
      setFormError('Quilometragem deve ser um número válido.')
      return
    }

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      setFormError('Usuário não autenticado.')
      return
    }

    const maintenanceData = {
      vehicle_id: vehicleId,
      user_id: user.id,
      service_type: serviceType,
      description: description || null,
      cost: costValue,
      date: date,
      location: location || null,
      km: kmValue,
      invoice_url: invoiceUrl || null,
    }

    if (editingMaintenance) {
      await updateMaintenance.mutateAsync({
        id: editingMaintenance.id,
        updates: maintenanceData
      })
    } else {
      await addMaintenance.mutateAsync(maintenanceData)
    }
    
    setShowAddForm(false)
    setEditingMaintenance(null)
    resetForm()
  }

  const handleEdit = (maintenance: Maintenance) => {
    setEditingMaintenance(maintenance)
    setServiceType(maintenance.service_type)
    setDescription(maintenance.description || '')
    setCost(maintenance.cost?.toString() || '')
    setDate(maintenance.date)
    setLocation(maintenance.location || '')
    setKm(maintenance.km?.toString() || '')
    setInvoiceUrl(maintenance.invoice_url || null)
    setInvoicePath(maintenance.invoice_url ? maintenance.invoice_url.split('/').slice(7).join('/') : null) // Extract path from public URL
    setShowAddForm(true)
  }

  const handleDelete = async (maintenanceId: string, invoicePathToDelete: string | null) => {
    await deleteMaintenance.mutateAsync(maintenanceId)
    if (invoicePathToDelete && invoicePathToDelete.startsWith('maintenances/')) {
      await deleteImage(invoicePathToDelete)
    }
    setShowDeleteConfirm(null)
  }

  if (isLoading) {
    return <div className="p-4 text-center text-gray-400">Carregando manutenções...</div>
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Histórico de Manutenções</h2>
        <button
          onClick={() => { setShowAddForm(true); setEditingMaintenance(null); resetForm() }}
          className="flex items-center gap-2 px-3 py-2 text-sm bg-primary text-white rounded-lg hover:bg-primary/90"
        >
          <Plus size={16} />
          Nova Manutenção
        </button>
      </div>

      {/* Add/Edit Form */}
      {showAddForm && (
        <div className="glass-card p-4 animate-in fade-in slide-in-from-top-4">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-bold">{editingMaintenance ? 'Editar Manutenção' : 'Adicionar Nova Manutenção'}</h3>
            <button onClick={() => { setShowAddForm(false); resetForm(); setEditingMaintenance(null) }} className="p-2 hover:bg-white/10 rounded-full transition-colors">
              <X size={20} className="text-gray-400" />
            </button>
          </div>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            {formError && (
              <div className="p-3 bg-red-500/10 text-red-400 text-sm rounded-lg">
                {formError}
              </div>
            )}

            <div>
              <label className="block text-xs text-gray-400 mb-1">Tipo de Serviço</label>
              <input
                type="text"
                value={serviceType}
                onChange={(e) => setServiceType(e.target.value)}
                className="w-full bg-background border border-border rounded-lg p-2 text-sm"
                placeholder="Ex: Troca de Pneus, Revisão Geral"
                required
              />
            </div>

            <div>
              <label className="block text-xs text-gray-400 mb-1">Descrição Detalhada</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full bg-background border border-border rounded-lg p-2 text-sm"
                rows={3}
                placeholder="Detalhes do serviço realizado..."
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-gray-400 mb-1">Custo (R$)</label>
                <input
                  type="text"
                  value={cost}
                  onChange={(e) => setCost(e.target.value)}
                  className="w-full bg-background border border-border rounded-lg p-2 text-sm"
                  placeholder="Ex: 250.50"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-400 mb-1">Data</label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full bg-background border border-border rounded-lg p-2 text-sm"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-gray-400 mb-1">Local do Serviço</label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full bg-background border border-border rounded-lg p-2 text-sm"
                  placeholder="Ex: Oficina do Zé"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-400 mb-1">Quilometragem (opcional)</label>
                <input
                  type="number"
                  value={km}
                  onChange={(e) => setKm(e.target.value)}
                  className="w-full bg-background border border-border rounded-lg p-2 text-sm"
                  placeholder="Ex: 50000"
                />
              </div>
            </div>

            {/* Invoice Upload */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="block text-xs text-gray-400">Nota Fiscal / Imagem</label>
                {invoiceUrl && (
                  <button
                    type="button"
                    onClick={handleDeleteInvoice}
                    className="flex items-center gap-1 px-3 py-1 text-xs text-red-400 bg-red-500/10 rounded-lg hover:bg-red-500/20 transition-colors"
                  >
                    <Trash2 size={12} />
                    Remover
                  </button>
                )}
              </div>
              
              {invoiceUrl ? (
                <div className="flex flex-col items-center gap-4">
                  <a href={invoiceUrl} target="_blank" rel="noopener noreferrer" className="w-32 h-32 rounded-lg bg-background border-2 border-border flex items-center justify-center overflow-hidden group">
                    <img src={invoiceUrl} alt="Nota Fiscal" className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                  </a>
                  <p className="text-xs text-gray-400 text-center">
                    Nota fiscal carregada
                  </p>
                </div>
              ) : (
                <ImageUpload
                  onUploadSuccess={handleImageUploadSuccess}
                  onUploadError={handleImageUploadError}
                  folder="maintenances"
                  compress={true}
                  maxWidth={1000}
                  maxHeight={1000}
                  quality={0.8}
                />
              )}
              
              {uploadError && (
                <div className="p-3 bg-red-500/10 text-red-400 text-sm rounded-lg">
                  {uploadError}
                </div>
              )}
            </div>

            <div className="flex gap-3 pt-4">
              <button
                type="button"
                onClick={() => { setShowAddForm(false); resetForm(); setEditingMaintenance(null) }}
                className="flex-1 py-2 text-gray-400 hover:bg-white/5 rounded-lg"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="flex-1 py-2 bg-primary text-white rounded-lg hover:bg-primary/90"
              >
                {editingMaintenance ? 'Salvar Alterações' : 'Adicionar Manutenção'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Maintenances List */}
      <div className="space-y-3">
        {maintenances && maintenances.length === 0 ? (
          <div className="text-center py-8 text-gray-400">
            Nenhuma manutenção registrada para este veículo.
          </div>
        ) : (
          maintenances?.map((maintenance) => (
            <div key={maintenance.id} className="glass-card p-4">
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-3">
                  <div className="p-2 bg-white/5 rounded-lg">
                    <Wrench size={16} className="text-indigo-400" />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium">{maintenance.service_type}</p>
                    <p className="text-sm text-gray-400 mb-1">
                      {format(parseISO(maintenance.date), "dd 'de' MMMM 'de' yyyy", { locale: ptBR })}
                      {maintenance.km && ` • ${maintenance.km.toLocaleString()} km`}
                    </p>
                    {maintenance.description && (
                      <p className="text-sm text-gray-300">{maintenance.description}</p>
                    )}
                    {maintenance.location && (
                      <p className="text-xs text-gray-500 flex items-center gap-1 mt-1">
                        <MapPin size={12} /> {maintenance.location}
                      </p>
                    )}
                    {maintenance.invoice_url && (
                      <a 
                        href={maintenance.invoice_url} 
                        target="_blank" 
                        rel="noopener noreferrer" 
                        className="text-xs text-blue-400 hover:underline flex items-center gap-1 mt-1"
                      >
                        <FileText size={12} /> Ver Nota Fiscal
                      </a>
                    )}
                  </div>
                </div>

                <div className="flex flex-col items-end gap-2">
                  {maintenance.cost && (
                    <span className="text-lg font-bold text-green-400">
                      R$ {maintenance.cost.toFixed(2)}
                    </span>
                  )}
                  
                  <div className="flex gap-1">
                    <button
                      onClick={() => handleEdit(maintenance)}
                      className="p-1 hover:bg-white/10 rounded transition-colors"
                      title="Editar"
                    >
                      <Edit size={14} className="text-gray-400" />
                    </button>
                    
                    <button
                      onClick={() => setShowDeleteConfirm(maintenance.id)}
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

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-md bg-surface border border-border rounded-2xl p-6">
            <h3 className="text-lg font-bold mb-4 text-red-400">Confirmar Exclusão</h3>
            
            <p className="text-gray-300 mb-6">
              Tem certeza que deseja excluir esta manutenção? Esta ação não pode ser desfeita.
            </p>
            
            <div className="flex gap-3">
              <button
                onClick={() => setShowDeleteConfirm(null)}
                className="flex-1 py-2 text-gray-400 hover:bg-white/5 rounded-lg"
              >
                Cancelar
              </button>
              <button
                onClick={() => {
                  const maintenanceToDelete = maintenances?.find(m => m.id === showDeleteConfirm)
                  handleDelete(showDeleteConfirm, maintenanceToDelete?.invoice_url || null)
                }}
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