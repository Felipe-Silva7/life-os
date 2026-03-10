import { useState, type FormEvent } from 'react'
import { X, Save, Star, BookOpen, Clock, CheckCircle, Image as ImageIcon } from 'lucide-react'
import { useUpdateBook } from '../hooks/useLibrary'
import type { Book } from '../../../services/libraryService'
import { clsx } from 'clsx'

interface BookEditModalProps {
  book: Book
  onClose: () => void
}

export function BookEditModal({ book, onClose }: BookEditModalProps) {
  const updateBook = useUpdateBook()
  
  const [titulo, setTitulo] = useState(book.titulo)
  const [autor, setAutor] = useState(book.autor || '')
  const [status, setStatus] = useState<'lendo' | 'fila_espera' | 'finalizado'>(book.status || 'fila_espera')
  const [progresso, setProgresso] = useState(book.progresso_percentual?.toString() || '0')
  const [avaliacao, setAvaliacao] = useState(book.avaliacao || 0)
  const [capaUrl, setCapaUrl] = useState(book.capa_url || '')

  const handleSave = async (e: FormEvent) => {
    e.preventDefault()
    
    updateBook.mutate({
      id: book.id,
      updates: {
        titulo,
        autor,
        status,
        progresso_percentual: Number(progresso),
        avaliacao,
        capa_url: capaUrl
      }
    }, {
      onSuccess: () => {
        onClose()
      }
    })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="w-full max-w-md bg-surface border border-border rounded-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <div className="flex justify-between items-center p-4 border-b border-border bg-background/50">
          <h2 className="text-lg font-bold text-white">Editar Livro</h2>
          <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full transition-colors">
            <X size={20} className="text-gray-400" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-4 space-y-4 max-h-[80vh] overflow-y-auto">
          {/* Cover Preview */}
          <div className="flex gap-4">
            <div className="w-20 h-28 bg-background border-2 border-dashed border-gray-700 rounded-lg flex items-center justify-center overflow-hidden shrink-0">
              {capaUrl ? (
                <img src={capaUrl} alt="Preview" className="w-full h-full object-cover" />
              ) : (
                <ImageIcon size={24} className="text-gray-600" />
              )}
            </div>
            <div className="flex-1 space-y-3">
               <div>
                <label className="block text-xs text-gray-400 mb-1">Título</label>
                <input 
                  value={titulo} onChange={e => setTitulo(e.target.value)}
                  className="w-full bg-background border border-border rounded-xl p-2 text-white text-sm outline-none focus:border-primary"
                  required
                />
              </div>
              <div>
                <label className="block text-xs text-gray-400 mb-1">Autor</label>
                <input 
                  value={autor} onChange={e => setAutor(e.target.value)}
                  className="w-full bg-background border border-border rounded-xl p-2 text-white text-sm outline-none focus:border-primary"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs text-gray-400 mb-1">URL da Capa</label>
            <input 
              value={capaUrl} onChange={e => setCapaUrl(e.target.value)}
              className="w-full bg-background border border-border rounded-xl p-2 text-white text-sm outline-none focus:border-primary"
              placeholder="https://..."
            />
          </div>

          <div className="space-y-3 pt-2">
            <label className="block text-xs text-gray-400">Status</label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setStatus('fila_espera')}
                className={clsx(
                  "py-2 rounded-lg text-xs font-medium flex flex-col items-center gap-1 border transition-all",
                  status === 'fila_espera' 
                    ? "bg-primary/20 border-primary text-primary" 
                    : "bg-background border-border text-gray-400 hover:bg-surface"
                )}
              >
                <Clock size={16} /> Fila
              </button>
              <button
                type="button"
                onClick={() => setStatus('lendo')}
                className={clsx(
                  "py-2 rounded-lg text-xs font-medium flex flex-col items-center gap-1 border transition-all",
                  status === 'lendo' 
                    ? "bg-primary/20 border-primary text-primary" 
                    : "bg-background border-border text-gray-400 hover:bg-surface"
                )}
              >
                <BookOpen size={16} /> Lendo
              </button>
              <button
                type="button"
                onClick={() => setStatus('finalizado')}
                className={clsx(
                  "py-2 rounded-lg text-xs font-medium flex flex-col items-center gap-1 border transition-all",
                  status === 'finalizado' 
                    ? "bg-success/20 border-success text-success" 
                    : "bg-background border-border text-gray-400 hover:bg-surface"
                )}
              >
                <CheckCircle size={16} /> Lido
              </button>
            </div>
          </div>

          {status === 'lendo' && (
            <div className="animate-in fade-in slide-in-from-top-2">
              <label className="block text-xs text-gray-400 mb-1 flex justify-between">
                <span>Progresso</span>
                <span>{progresso}%</span>
              </label>
              <input 
                type="range" min="0" max="100"
                value={progresso} onChange={e => setProgresso(e.target.value)}
                className="w-full accent-primary h-2 bg-surface rounded-lg appearance-none cursor-pointer"
              />
            </div>
          )}

          {status === 'finalizado' && (
             <div className="animate-in fade-in slide-in-from-top-2">
               <label className="block text-xs text-gray-400 mb-2">Avaliação</label>
               <div className="flex justify-center gap-2">
                 {[1, 2, 3, 4, 5].map((star) => (
                   <button
                     key={star}
                     type="button"
                     onClick={() => setAvaliacao(star)}
                     className="p-1 hover:scale-110 transition-transform"
                   >
                     <Star 
                       size={24} 
                       className={clsx(star <= avaliacao ? "text-yellow-400 fill-yellow-400" : "text-gray-600")} 
                     />
                   </button>
                 ))}
               </div>
             </div>
          )}

          <div className="pt-4 flex gap-3">
            <button 
              type="button" 
              onClick={onClose}
              className="flex-1 py-3 text-gray-400 hover:bg-white/5 rounded-xl font-medium transition-colors"
            >
              Cancelar
            </button>
            <button 
              type="submit"
              className="flex-1 py-3 bg-primary text-white rounded-xl font-medium hover:bg-primaryHover transition-colors flex items-center justify-center gap-2 shadow-lg shadow-primary/25"
            >
              <Save size={18} />
              Salvar
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
