import React, { useState } from 'react'
import { Plus, Quote, Trash2, Bookmark } from 'lucide-react'
import type { ReadingQuote, ReadingQuoteInsert } from '../../../services/libraryService'
import { useAuth } from '../../../context/AuthContext'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { libraryService } from '../../../services/libraryService'

interface QuotesManagerProps {
  bookId: string
  quotes: ReadingQuote[]
}

export function QuotesManager({ bookId, quotes }: QuotesManagerProps) {
  const { user } = useAuth()
  const queryClient = useQueryClient()

  const [isAdding, setIsAdding] = useState(false)
  const [texto, setTexto] = useState('')
  const [pagina, setPagina] = useState('')
  const [capitulo, setCapitulo] = useState('')

  const addQuoteMutation = useMutation({
    mutationFn: (quote: ReadingQuoteInsert) => libraryService.addQuote(quote),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['book', bookId] })
      setIsAdding(false)
      setTexto('')
      setPagina('')
      setCapitulo('')
    }
  })

  const deleteQuoteMutation = useMutation({
    mutationFn: (id: string) => libraryService.deleteQuote(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['book', bookId] })
    }
  })

  const handleAddQuote = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user || !texto) return

    await addQuoteMutation.mutateAsync({
      book_id: bookId,
      user_id: user.id,
      texto,
      pagina: pagina ? Number(pagina) : null,
      capitulo: capitulo || null,
      favorito: true
    })
  }

  const handleDelete = async (id: string) => {
    if (confirm('Deseja excluir esta citação?')) {
      await deleteQuoteMutation.mutateAsync(id)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div>
          <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
            <Quote size={16} className="text-amber-400" /> Citações & Destaques
          </h3>
          <p className="text-xs text-gray-400">{quotes?.length || 0} citações salvas</p>
        </div>
        <button
          onClick={() => setIsAdding(!isAdding)}
          className="px-3 py-1.5 bg-surface hover:bg-surface/80 border border-border text-gray-300 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors"
        >
          <Plus size={14} /> Nova Citação
        </button>
      </div>

      {isAdding && (
        <form onSubmit={handleAddQuote} className="glass-card p-4 rounded-2xl space-y-3 animate-in fade-in">
          <div>
            <label className="block text-xs text-gray-400 mb-1">Citação / Trecho do Livro</label>
            <textarea
              value={texto}
              onChange={e => setTexto(e.target.value)}
              rows={3}
              className="w-full bg-background border border-border rounded-xl p-2.5 text-xs text-white outline-none focus:border-primary resize-none"
              placeholder="Digite ou cole a frase marcante..."
              required
              autoFocus
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-gray-400 mb-1">Página (Opcional)</label>
              <input
                type="number"
                value={pagina}
                onChange={e => setPagina(e.target.value)}
                className="w-full bg-background border border-border rounded-xl p-2 text-xs text-white outline-none focus:border-primary"
                placeholder="Ex: 42"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1">Capítulo (Opcional)</label>
              <input
                value={capitulo}
                onChange={e => setCapitulo(e.target.value)}
                className="w-full bg-background border border-border rounded-xl p-2 text-xs text-white outline-none focus:border-primary"
                placeholder="Ex: Cap. 3"
              />
            </div>
          </div>

          <div className="flex gap-2 justify-end pt-1">
            <button
              type="button"
              onClick={() => setIsAdding(false)}
              className="px-3 py-1.5 text-xs text-gray-400 hover:text-white"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={addQuoteMutation.isPending}
              className="px-4 py-1.5 bg-primary text-white rounded-xl text-xs font-semibold hover:bg-primaryHover transition-colors shadow-md shadow-primary/25"
            >
              Salvar Citação
            </button>
          </div>
        </form>
      )}

      <div className="space-y-2.5">
        {quotes?.length === 0 ? (
          <p className="text-xs text-gray-500 py-3 text-center">Nenhuma citação salva para este livro.</p>
        ) : (
          quotes?.map(quote => (
            <div key={quote.id} className="glass-card p-3.5 rounded-2xl space-y-2 group">
              <p className="text-xs text-gray-200 italic font-serif leading-relaxed">
                "{quote.texto}"
              </p>
              <div className="flex justify-between items-center text-[10px] text-gray-400 pt-1 border-t border-border/40">
                <span>
                  {quote.pagina ? `Pág. ${quote.pagina}` : ''}{' '}
                  {quote.capitulo ? `• ${quote.capitulo}` : ''}
                </span>
                <button
                  onClick={() => handleDelete(quote.id)}
                  className="p-1 text-gray-500 hover:text-rose-400 opacity-80 group-hover:opacity-100 transition-opacity"
                  title="Excluir Citação"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
