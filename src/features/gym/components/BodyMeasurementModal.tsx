import React, { useState } from 'react'
import { X, Plus, Scale } from 'lucide-react'
import type { BodyMeasurementInsert } from '../../../services/gymService'
import { useAddBodyMeasurement } from '../hooks/useGym'
import { useAuth } from '../../../context/AuthContext'
import { getTodayDateString } from '../../../utils/dateUtils'

interface BodyMeasurementModalProps {
  onClose: () => void
}

export function BodyMeasurementModal({ onClose }: BodyMeasurementModalProps) {
  const { user } = useAuth()
  const addMeasurement = useAddBodyMeasurement()

  const [data, setData] = useState(getTodayDateString())
  const [peso, setPeso] = useState('')
  const [gorduraPercentual, setGorduraPercentual] = useState('')
  const [bracoDireito, setBracoDireito] = useState('')
  const [bracoEsquerdo, setBracoEsquerdo] = useState('')
  const [peitoral, setPeitoral] = useState('')
  const [cintura, setCintura] = useState('')
  const [coxaDireita, setCoxaDireita] = useState('')
  const [coxaEsquerda, setCoxaEsquerda] = useState('')
  const [observacoes, setObservacoes] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user || !peso) return

    const numPeso = Number(peso.replace(',', '.'))
    if (isNaN(numPeso) || numPeso <= 0) return

    const parseNum = (val: string) => (val ? Number(val.replace(',', '.')) : null)

    const newMeasurement: BodyMeasurementInsert = {
      user_id: user.id,
      data,
      peso: numPeso,
      gordura_percentual: parseNum(gorduraPercentual),
      braco_direito: parseNum(bracoDireito),
      braco_esquerdo: parseNum(bracoEsquerdo),
      peitoral: parseNum(peitoral),
      cintura: parseNum(cintura),
      coxa_direita: parseNum(coxaDireita),
      coxa_esquerda: parseNum(coxaEsquerda),
      observacoes: observacoes || null
    }

    await addMeasurement.mutateAsync(newMeasurement)
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-4 animate-in fade-in duration-150">
      <div className="w-full max-w-lg bg-surface border border-border rounded-2xl overflow-hidden shadow-2xl flex flex-col max-h-[90dvh]">
        {/* Header Fixo */}
        <div className="flex justify-between items-center p-4 border-b border-border bg-background/50 shrink-0">
          <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
            <Scale size={18} className="text-primary" /> Registrar Medidas & Peso
          </h2>
          <button 
            type="button" 
            onClick={onClose} 
            className="p-1.5 text-gray-400 hover:text-white hover:bg-white/10 rounded-full transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Formulário com Scroll Interno Seguro */}
        <form onSubmit={handleSubmit} id="measurement-form" className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Data e Peso */}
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
              <label className="block text-xs text-gray-400 mb-1">Peso Corporal (kg) *</label>
              <input
                type="number"
                step="0.1"
                value={peso}
                onChange={e => setPeso(e.target.value)}
                className="w-full bg-background border border-border rounded-xl p-2.5 text-sm font-bold text-white focus:border-primary outline-none"
                placeholder="Ex: 78.5"
                required
                autoFocus
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-gray-400 mb-1">% de Gordura (BF Estimado)</label>
            <input
              type="number"
              step="0.1"
              value={gorduraPercentual}
              onChange={e => setGorduraPercentual(e.target.value)}
              className="w-full bg-background border border-border rounded-xl p-2.5 text-sm text-white focus:border-primary outline-none"
              placeholder="Ex: 14.5"
            />
          </div>

          {/* Medidas de Membros */}
          <div className="pt-1">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider block mb-2">
              Circunferências (cm)
            </span>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] text-gray-500 mb-1">Braço Direito</label>
                <input
                  type="number"
                  step="0.1"
                  value={bracoDireito}
                  onChange={e => setBracoDireito(e.target.value)}
                  className="w-full bg-background border border-border rounded-xl p-2 text-xs text-white outline-none focus:border-primary"
                  placeholder="cm"
                />
              </div>
              <div>
                <label className="block text-[11px] text-gray-500 mb-1">Braço Esquerdo</label>
                <input
                  type="number"
                  step="0.1"
                  value={bracoEsquerdo}
                  onChange={e => setBracoEsquerdo(e.target.value)}
                  className="w-full bg-background border border-border rounded-xl p-2 text-xs text-white outline-none focus:border-primary"
                  placeholder="cm"
                />
              </div>
              <div>
                <label className="block text-[11px] text-gray-500 mb-1">Tórax / Peitoral</label>
                <input
                  type="number"
                  step="0.1"
                  value={peitoral}
                  onChange={e => setPeitoral(e.target.value)}
                  className="w-full bg-background border border-border rounded-xl p-2 text-xs text-white outline-none focus:border-primary"
                  placeholder="cm"
                />
              </div>
              <div>
                <label className="block text-[11px] text-gray-500 mb-1">Cintura</label>
                <input
                  type="number"
                  step="0.1"
                  value={cintura}
                  onChange={e => setCintura(e.target.value)}
                  className="w-full bg-background border border-border rounded-xl p-2 text-xs text-white outline-none focus:border-primary"
                  placeholder="cm"
                />
              </div>
              <div>
                <label className="block text-[11px] text-gray-500 mb-1">Coxa Direita</label>
                <input
                  type="number"
                  step="0.1"
                  value={coxaDireita}
                  onChange={e => setCoxaDireita(e.target.value)}
                  className="w-full bg-background border border-border rounded-xl p-2 text-xs text-white outline-none focus:border-primary"
                  placeholder="cm"
                />
              </div>
              <div>
                <label className="block text-[11px] text-gray-500 mb-1">Coxa Esquerda</label>
                <input
                  type="number"
                  step="0.1"
                  value={coxaEsquerda}
                  onChange={e => setCoxaEsquerda(e.target.value)}
                  className="w-full bg-background border border-border rounded-xl p-2 text-xs text-white outline-none focus:border-primary"
                  placeholder="cm"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs text-gray-400 mb-1">Notas / Avaliação</label>
            <textarea
              value={observacoes}
              onChange={e => setObservacoes(e.target.value)}
              rows={2}
              className="w-full bg-background border border-border rounded-xl p-2.5 text-xs text-white focus:border-primary outline-none resize-none"
              placeholder="Sensação de volume, retenção, cutting/bulking..."
            />
          </div>
        </form>

        {/* Rodapé Fixo com Botões (Nunca Corta no Mobile) */}
        <div className="p-4 border-t border-border bg-background/50 shrink-0 flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-3 text-gray-400 hover:bg-white/5 rounded-xl text-xs sm:text-sm font-medium transition-colors border border-border/50"
          >
            Cancelar
          </button>
          <button
            type="submit"
            form="measurement-form"
            disabled={addMeasurement.isPending || !peso}
            className="flex-1 py-3 bg-primary text-white rounded-xl text-xs sm:text-sm font-bold hover:bg-primaryHover transition-colors flex items-center justify-center gap-1.5 shadow-lg shadow-primary/25 disabled:opacity-50"
          >
            <Plus size={16} /> Salvar Medidas
          </button>
        </div>
      </div>
    </div>
  )
}
