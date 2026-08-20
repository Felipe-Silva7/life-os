import React, { useState } from 'react'
import { X, Plus, BookOpen } from 'lucide-react'
import type { Book, ReadingSessionInsert } from '../../../services/libraryService'
import { useAuth } from '../../../context/AuthContext'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { libraryService } from '../../../services/libraryService'
import { getTodayDateString } from '../../../utils/dateUtils'

interface ReadingSessionModalProps {
  book: Book
  onClose: () => void
}

export function ReadingSessionModal({ book, onClose }: ReadingSessionModalProps) {
  const { user } = useAuth()
  const queryClient = useQueryClient()

  const [data, setData] = useState(getTodayDateString())
  const [paginaFinal, setPaginaFinal] = useState(String((book.current_page || 0) + 15))
  const [duracaoMinutos, setDuracaoMinutos] = useState('20')
  const [notas, setNotas] = useState('')

  const addSessionMutation = useMutation({
    mutationFn: (session: ReadingSessionInsert) => libraryService.addReadingSession(session),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['books'] })
      queryClient.invalidateQueries({ queryKey: ['book', book.id] })
      queryClient.invalidateQueries({ queryKey: ['reading-stats'] })
      queryClient.invalidateQueries({ queryKey: ['health-habits'] })
      onClose()
    }
  })

  const currentPage = book.current_page || 0
  const finalPageNum = Number(paginaFinal) || currentPage
  const paginasLidas = Math.max(1, finalPageNum - currentPage)

  const handleQuickAdd = (pagesToAdd: number) => {
    setPaginaFinal(String(currentPage + pagesToAdd))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return

    const newSession: ReadingSessionInsert = {
      book_id: book.id,
      user_id: user.id,
      data,
      paginas_lidas: paginasLidas,
      pagina_inicial: currentPage,
      pagina_final: finalPageNum,
      duracao_minutos: Number(duracaoMinutos) || null,
      notas: notas || null
    }

    await addSessionMutation.mutateAsync(newSession)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-150">
      <div className="w-full max-w-md bg-surface border border-border rounded-2xl overflow-hidden shadow-2xl">
        <div className="flex justify-between items-center p-4 border-b border-border bg-background/50">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400">
              <BookOpen size={18} />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Registrar Leitura</h2>
              <p className="text-xs text-gray-400 truncate max-w-[220px]">{book.titulo}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full transition-colors">
            <X size={18} className="text-gray-400" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          <div className="bg-background/60 p-3 rounded-xl border border-border flex justify-between items-center text-xs">
            <span className="text-gray-400">Página atual do livro:</span>
            <span className="font-bold text-white">
              {currentPage} {book.total_pages ? `de ${book.total_pages}` : 'páginas'}
            </span>
          </div>

          {/* Atalhos Rápidos */}
          <div>
            <span className="text-xs text-gray-400 block mb-1.5">Avanço rápido:</span>
            <div className="grid grid-cols-4 gap-2">
              {[10, 15, 20, 30].map(n => (
                <button
                  key={n}
                  type="button"
                  onClick={() => handleQuickAdd(n)}
                  className="py-1.5 bg-surface hover:bg-white/5 border border-border rounded-lg text-xs font-semibold text-gray-300 transition-colors"
                >
                  +{n} págs
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-gray-400 mb-1">Leu até a página:</label>
              <input
                type="number"
                value={paginaFinal}
                onChange={e => setPaginaFinal(e.target.value)}
                min={currentPage + 1}
                max={book.total_pages || 9999}
                className="w-full bg-background border border-border rounded-xl p-2.5 text-sm font-bold text-emerald-400 focus:border-primary outline-none"
                required
                autoFocus
              />
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1">Tempo lendo (minutos):</label>
              <input
                type="number"
                value={duracaoMinutos}
                onChange={e => setDuracaoMinutos(e.target.value)}
                className="w-full bg-background border border-border rounded-xl p-2.5 text-sm font-bold text-white focus:border-primary outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-gray-400 mb-1">Data da Sessão</label>
            <input
              type="date"
              value={data}
              onChange={e => setData(e.target.value)}
              className="w-full bg-background border border-border rounded-xl p-2.5 text-xs text-white focus:border-primary outline-none"
              required
            />
          </div>

          <div>
            <label className="block text-xs text-gray-400 mb-1">Notas / Ideias desta sessão (Opcional)</label>
            <textarea
              value={notas}
              onChange={e => setNotas(e.target.value)}
              rows={2}
              className="w-full bg-background border border-border rounded-xl p-2.5 text-xs text-white focus:border-primary outline-none resize-none"
              placeholder="O que chamou sua atenção hoje..."
            />
          </div>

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
              disabled={addSessionMutation.isPending}
              className="flex-1 py-3 bg-primary text-white rounded-xl text-sm font-semibold hover:bg-primaryHover transition-colors flex items-center justify-center gap-2 shadow-lg shadow-primary/25"
            >
              <Plus size={16} /> Salvar Leitura ({paginasLidas} págs)
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
