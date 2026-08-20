import { useState, type FormEvent } from 'react'
import { X, Save, Star, BookOpen, Clock, CheckCircle, Trash2 } from 'lucide-react'
import { useUpdateBook } from '../hooks/useLibrary'
import { useImageDelete } from '../../../hooks/useImageUpload'
import { ImageUpload } from '../../../components/ImageUpload'
import type { Book } from '../../../services/libraryService'
import { clsx } from 'clsx'

interface BookEditModalProps {
  book: Book
  onClose: () => void
}

export function BookEditModal({ book, onClose }: BookEditModalProps) {
  const updateBook = useUpdateBook()
  const { deleteImage } = useImageDelete()

  const [titulo, setTitulo] = useState(book.titulo)
  const [autor, setAutor] = useState(book.autor || '')
  const [status, setStatus] = useState<'lendo' | 'fila_espera' | 'finalizado' | 'desejos'>(book.status || 'fila_espera')
  const [totalPages, setTotalPages] = useState(book.total_pages?.toString() || '')
  const [currentPage, setCurrentPage] = useState(book.current_page?.toString() || '')
  const [startDate, setStartDate] = useState(book.start_date || '')
  const [endDate, setEndDate] = useState(book.end_date || '')
  const [categories, setCategories] = useState<string[]>(book.categories || [])
  const [newCategory, setNewCategory] = useState('')
  const [notes, setNotes] = useState(JSON.stringify(book.notes || {}, null, 2))
  const [avaliacao, setAvaliacao] = useState(book.avaliacao || 0)
  const [capaUrl, setCapaUrl] = useState(book.capa_url || '')
  const [capaPath, setCapaPath] = useState(book.capa_url || '')
  const [uploadError, setUploadError] = useState('')

  const handleImageUploadSuccess = (result: { url: string; path: string }) => {
    setCapaUrl(result.url)
    setCapaPath(result.path)
    setUploadError('')
  }

  const handleImageUploadError = (error: string) => {
    setUploadError(error)
  }

  const handleDeleteImage = async () => {
    if (capaPath && capaPath.startsWith('uploads/')) {
      await deleteImage(capaPath)
    }
    setCapaUrl('')
    setCapaPath('')
  }

  const handleAddCategory = () => {
    if (newCategory.trim() && !categories.includes(newCategory.trim())) {
      setCategories([...categories, newCategory.trim()])
      setNewCategory('')
    }
  }

  const handleRemoveCategory = (categoryToRemove: string) => {
    setCategories(categories.filter(category => category !== categoryToRemove))
  }

  const handleSave = async (e: FormEvent) => {
    e.preventDefault()

    const totalPagesNum = totalPages ? Number(totalPages) : null
    const currentPageNum = currentPage ? Number(currentPage) : null

    updateBook.mutate({
      id: book.id,
      updates: {
        titulo,
        autor,
        status,
        total_pages: totalPagesNum,
        current_page: currentPageNum,
        start_date: startDate || null,
        end_date: endDate || null,
        categories: categories.length > 0 ? categories : null,
        notes: notes ? JSON.parse(notes) : null,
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
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <label className="block text-xs text-gray-400">Capa do Livro</label>
              {capaUrl && (
                <button
                  type="button"
                  onClick={handleDeleteImage}
                  className="flex items-center gap-1 px-3 py-1 text-xs text-red-400 bg-red-500/10 rounded-lg hover:bg-red-500/20 transition-colors"
                >
                  <Trash2 size={12} />
                  Remover
                </button>
              )}
            </div>

            {capaUrl ? (
              <div className="flex flex-col items-center gap-4">
                <div className="w-20 h-28 bg-background border-2 border-border rounded-lg flex items-center justify-center overflow-hidden">
                  <img src={capaUrl} alt="Preview" className="w-full h-full object-cover" />
                </div>
                <p className="text-xs text-gray-400 text-center">
                  Capa carregada com sucesso
                </p>
              </div>
            ) : (
              <ImageUpload
                onUploadSuccess={handleImageUploadSuccess}
                onUploadError={handleImageUploadError}
                folder="book_covers"
                compress={true}
                maxWidth={400}
                maxHeight={560}
                quality={0.8}
              />
            )}

            {uploadError && (
              <div className="p-3 bg-red-500/10 text-red-400 text-sm rounded-lg">
                {uploadError}
              </div>
            )}
          </div>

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

          <div className="space-y-3 pt-2">
            <label className="block text-xs text-gray-400">Status</label>
            <div className="grid grid-cols-4 gap-2">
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
              <button
                type="button"
                onClick={() => setStatus('desejos')}
                className={clsx(
                  "py-2 rounded-lg text-xs font-medium flex flex-col items-center gap-1 border transition-all",
                  status === 'desejos'
                    ? "bg-indigo-500/20 border-indigo-500 text-indigo-400"
                    : "bg-background border-border text-gray-400 hover:bg-surface"
                )}
              >
                <Star size={16} /> Desejos
              </button>
            </div>
          </div>

          {(status === 'lendo' || status === 'finalizado') && (
            <div className="grid grid-cols-2 gap-4 animate-in fade-in slide-in-from-top-2">
              <div>
                <label className="block text-xs text-gray-400 mb-1">Total de Páginas</label>
                <input
                  type="number"
                  value={totalPages} onChange={e => setTotalPages(e.target.value)}
                  className="w-full bg-background border border-border rounded-xl p-2 text-white text-sm outline-none focus:border-primary"
                  placeholder="Ex: 300"
                />
              </div>
              {status === 'lendo' && (
                <div>
                  <label className="block text-xs text-gray-400 mb-1">Página Atual</label>
                  <input
                    type="number"
                    value={currentPage} onChange={e => setCurrentPage(e.target.value)}
                    className="w-full bg-background border border-border rounded-xl p-2 text-white text-sm outline-none focus:border-primary"
                    placeholder="Ex: 150"
                  />
                </div>
              )}
            </div>
          )}

          {(status === 'lendo' || status === 'finalizado') && (
            <div className="grid grid-cols-2 gap-4 animate-in fade-in slide-in-from-top-2">
              <div>
                <label className="block text-xs text-gray-400 mb-1">Data de Início</label>
                <input
                  type="date"
                  value={startDate} onChange={e => setStartDate(e.target.value)}
                  className="w-full bg-background border border-border rounded-xl p-2 text-white text-sm outline-none focus:border-primary"
                />
              </div>
              {status === 'finalizado' && (
                <div>
                  <label className="block text-xs text-gray-400 mb-1">Data de Término</label>
                  <input
                    type="date"
                    value={endDate} onChange={e => setEndDate(e.target.value)}
                    className="w-full bg-background border border-border rounded-xl p-2 text-white text-sm outline-none focus:border-primary"
                  />
                </div>
              )}
            </div>
          )}

          <div>
            <label className="block text-xs text-gray-400 mb-1">Categorias</label>
            <div className="flex flex-wrap gap-2 mb-2">
              {categories.map((cat, index) => (
                <span key={index} className="flex items-center gap-1 bg-surface border border-border rounded-full px-3 py-1 text-xs text-white">
                  {cat}
                  <button type="button" onClick={() => handleRemoveCategory(cat)} className="text-gray-400 hover:text-white">
                    <X size={12} />
                  </button>
                </span>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={newCategory} onChange={e => setNewCategory(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), handleAddCategory())}
                className="flex-1 bg-background border border-border rounded-xl p-2 text-white text-sm outline-none focus:border-primary"
                placeholder="Adicionar categoria"
              />
              <button type="button" onClick={handleAddCategory} className="px-3 py-1 bg-primary text-white rounded-xl text-sm">
                Adicionar
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs text-gray-400 mb-1">Notas (JSON)</label>
            <textarea
              value={notes} onChange={e => setNotes(e.target.value)}
              className="w-full bg-background border border-border rounded-xl p-2 text-white text-sm outline-none focus:border-primary font-mono"
              rows={5}
              placeholder='{ "capitulo1": "resumo", "pagina10": "ideia" }'
            />
          </div>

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