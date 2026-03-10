import { useState } from 'react'
import type { Book } from '../../../services/libraryService'
import { Star, BookOpen, Clock, CheckCircle, Edit2 } from 'lucide-react'
import { clsx } from 'clsx'
import { BookEditModal } from './BookEditModal'

interface BookCardProps {
  book: Book
}

export function BookCard({ book }: BookCardProps) {
  const [isEditing, setIsEditing] = useState(false)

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
      case 'lendo': return <BookOpen size={16} className="text-primary" />
      case 'finalizado': return <CheckCircle size={16} className="text-success" />
      default: return <Clock size={16} className="text-gray-400" />
    }
  }

  return (
    <>
      <div 
        onClick={() => setIsEditing(true)}
        className="glass-card p-4 flex gap-4 relative group cursor-pointer hover:bg-surface/80 transition-colors"
      >
        <div className="w-16 h-24 bg-surface rounded-md shrink-0 overflow-hidden relative shadow-md">
          {book.capa_url ? (
            <img src={book.capa_url} alt={book.titulo} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gray-800 text-gray-600">
              <BookOpen size={24} />
            </div>
          )}
        </div>
        
        <div className="flex-1 min-w-0 flex flex-col justify-between py-1">
          <div>
            <h3 className="font-bold text-white leading-tight mb-1 truncate pr-6">{book.titulo}</h3>
            <p className="text-xs text-gray-400 mb-2 truncate">{book.autor}</p>
            {book.status === 'finalizado' && book.avaliacao && renderStars(book.avaliacao)}
          </div>

          <div className="flex justify-between items-end mt-2">
            <div className="flex items-center gap-2">
               {getStatusIcon(book.status || '')}
               <span className="text-xs capitalize text-gray-400">{book.status?.replace('_', ' ')}</span>
            </div>
            
            {book.status === 'lendo' && (
              <div className="flex items-center gap-2">
                <div className="w-16 h-1.5 bg-surface rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-primary" 
                    style={{ width: `${book.progresso_percentual || 0}%` }} 
                  />
                </div>
                <span className="text-xs font-mono text-primary">
                  {book.progresso_percentual}%
                </span>
              </div>
            )}
          </div>
        </div>

        <button className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity text-gray-400 hover:text-white">
          <Edit2 size={16} />
        </button>
      </div>

      {isEditing && (
        <BookEditModal book={book} onClose={() => setIsEditing(false)} />
      )}
    </>
  )
}
