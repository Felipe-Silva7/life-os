import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { Book } from '../../../services/libraryService'
import { Star, BookOpen, Clock, CheckCircle, Edit2, ListPlus, Plus, ChevronRight } from 'lucide-react'
import { clsx } from 'clsx'
import { BookEditModal } from './BookEditModal'
import { ReadingSessionModal } from './ReadingSessionModal'
import { useMoveBookToReading } from '../hooks/useLibrary'

interface BookCardProps {
  book: Book
}

export function BookCard({ book }: BookCardProps) {
  const navigate = useNavigate()
  const [isEditing, setIsEditing] = useState(false)
  const [isSessionModalOpen, setIsSessionModalOpen] = useState(false)
  const [showMoveToReadingConfirm, setShowMoveToReadingConfirm] = useState(false)
  const moveBookToReading = useMoveBookToReading()

  const handleMoveToReading = async () => {
    await moveBookToReading.mutateAsync(book.id)
    setShowMoveToReadingConfirm(false)
  }

  const renderStars = (rating: number) => {
    return (
      <div className="flex gap-0.5">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star 
            key={star} 
            size={12} 
            className={clsx(star <= rating ? "text-yellow-400 fill-yellow-400" : "text-gray-600")} 
          />
        ))}
      </div>
    )
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'lendo': return <BookOpen size={15} className="text-primary" />
      case 'finalizado': return <CheckCircle size={15} className="text-emerald-400" />
      case 'desejos': return <ListPlus size={15} className="text-indigo-400" />
      default: return <Clock size={15} className="text-gray-400" />
    }
  }

  const progressPercentual = (book.total_pages && book.current_page) 
    ? Math.min(100, Math.round((book.current_page / book.total_pages) * 100)) 
    : 0

  return (
    <>
      <div 
        onClick={() => navigate(`/library/book/${book.id}`)}
        className="glass-card p-4 flex gap-4 relative group cursor-pointer hover:border-primary/50 transition-all rounded-2xl"
      >
        <div className="w-16 h-24 bg-surface rounded-xl shrink-0 overflow-hidden relative shadow-md border border-border/50">
          {book.capa_url ? (
            <img src={book.capa_url} alt={book.titulo} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gray-800 text-gray-600">
              <BookOpen size={24} />
            </div>
          )}
        </div>
        
        <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5">
          <div>
            <h3 className="font-bold text-white text-sm leading-tight mb-1 truncate pr-6 group-hover:text-primary transition-colors">
              {book.titulo}
            </h3>
            <p className="text-xs text-gray-400 mb-1.5 truncate">{book.autor}</p>
            {book.status === 'finalizado' && book.avaliacao && renderStars(book.avaliacao)}
          </div>

          <div className="space-y-2">
            {book.status === 'lendo' && (
              <div className="space-y-1">
                <div className="flex justify-between items-center text-[10px]">
                  <span className="text-gray-400">{book.current_page || 0} / {book.total_pages || 0} págs</span>
                  <span className="font-mono text-primary font-bold">{progressPercentual}%</span>
                </div>
                <div className="w-full h-1.5 bg-surface rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-primary" 
                    style={{ width: `${progressPercentual}%` }} 
                  />
                </div>
              </div>
            )}

            <div className="flex justify-between items-center pt-1">
              <div className="flex items-center gap-1.5">
                {getStatusIcon(book.status || '')}
                <span className="text-[11px] capitalize text-gray-400">{book.status?.replace('_', ' ')}</span>
              </div>

              {book.status === 'lendo' && (
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    setIsSessionModalOpen(true)
                  }}
                  className="px-2 py-0.5 bg-primary/20 hover:bg-primary/30 text-primary text-[11px] font-semibold rounded-lg flex items-center gap-1 transition-colors"
                >
                  <Plus size={11} /> Ler
                </button>
              )}

              {book.status === 'desejos' && (
                <button
                  onClick={(e) => { e.stopPropagation(); setShowMoveToReadingConfirm(true) }}
                  className="flex items-center gap-1 px-2 py-1 bg-indigo-500/10 text-indigo-400 text-xs rounded-lg hover:bg-indigo-500/20 transition-colors"
                >
                  <BookOpen size={12} /> Ler
                </button>
              )}
            </div>
          </div>
        </div>

        <button 
          onClick={(e) => { e.stopPropagation(); setIsEditing(true) }}
          className="absolute top-3.5 right-3.5 opacity-0 group-hover:opacity-100 transition-opacity text-gray-400 hover:text-white"
        >
          <Edit2 size={14} />
        </button>
      </div>

      {isEditing && (
        <BookEditModal book={book} onClose={() => setIsEditing(false)} />
      )}

      {isSessionModalOpen && (
        <ReadingSessionModal book={book} onClose={() => setIsSessionModalOpen(false)} />
      )}

      {showMoveToReadingConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-md bg-surface border border-border rounded-2xl p-6">
            <h3 className="text-lg font-bold mb-4 text-indigo-400">Mover para Leitura</h3>
            
            <p className="text-gray-300 mb-6 text-sm">
              Deseja mover "{book.titulo}" para a sua lista de leitura atual?
            </p>
            
            <div className="flex gap-3">
              <button
                onClick={() => setShowMoveToReadingConfirm(false)}
                className="flex-1 py-2 text-gray-400 hover:bg-white/5 rounded-lg text-sm"
              >
                Cancelar
              </button>
              <button
                onClick={handleMoveToReading}
                className="flex-1 py-2 bg-indigo-500 text-white rounded-lg text-sm font-semibold hover:bg-indigo-600"
              >
                Mover
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
