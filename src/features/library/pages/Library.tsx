import { useState, type FormEvent } from 'react'
import {
  Plus,
  BookOpen,
  CheckCircle,
  Clock,
  Star,
  X,
  Trash2
} from 'lucide-react'
import { clsx } from 'clsx'
import { useBooks, useAddBook } from '../hooks/useLibrary'
import { useAuth } from '../../../context/AuthContext'
import { BookCard } from '../components/BookCard'
import { ReadingGoalCard } from '../components/ReadingGoalCard'
import { ImageUpload } from '../../../components/ImageUpload'
import { getTodayDateString } from '../../../utils/dateUtils'
import type { BookStatus } from '../../../services/libraryService'

export function Library() {
  const { user } = useAuth()
  const [activeTab, setActiveTab] = useState<BookStatus>('lendo')
  const [isAdding, setIsAdding] = useState(false)
  const { data: books, isLoading } = useBooks(activeTab)
  const addBook = useAddBook()

  // Form states
  const [titulo, setTitulo] = useState('')
  const [autor, setAutor] = useState('')
  const [totalPages, setTotalPages] = useState('')
  const [currentPage, setCurrentPage] = useState('')
  const [status, setStatus] = useState<BookStatus>('lendo')
  const [formato, setFormato] = useState<'fisico' | 'kindle' | 'audiobook' | 'pdf'>('fisico')
  const [startDate, setStartDate] = useState(getTodayDateString())
  const [endDate, setEndDate] = useState('')
  const [categories, setCategories] = useState<string[]>([])
  const [newCategory, setNewCategory] = useState('')
  const [avaliacao, setAvaliacao] = useState(0)
  const [capaUrl, setCapaUrl] = useState('')
  const [uploadError, setUploadError] = useState('')

  const handleImageUploadSuccess = (result: { url: string; path: string }) => {
    setCapaUrl(result.url)
    setUploadError('')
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

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault()
    if (!user) return

    const totalPagesNum = totalPages ? Number(totalPages) : null
    const currentPageNum = currentPage ? Number(currentPage) : 0

    addBook.mutate({
      user_id: user.id,
      titulo,
      autor,
      status,
      formato,
      total_pages: totalPagesNum,
      current_page: currentPageNum,
      start_date: startDate || null,
      end_date: endDate || null,
      categories: categories.length > 0 ? categories : null,
      avaliacao: avaliacao || null,
      capa_url: capaUrl || null
    }, {
      onSuccess: () => {
        setIsAdding(false)
        setTitulo('')
        setAutor('')
        setTotalPages('')
        setCurrentPage('')
        setCategories([])
        setNewCategory('')
        setAvaliacao(0)
        setCapaUrl('')
        setUploadError('')
      }
    })
  }

  return (
    <div className="space-y-6 pb-24 text-white">
      <header className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Reading OS</h1>
          <p className="text-sm text-gray-400">Biblioteca pessoal, metas e notas</p>
        </div>
        <button 
          onClick={() => setIsAdding(!isAdding)}
          className="w-10 h-10 rounded-full bg-primary text-white flex items-center justify-center hover:bg-primaryHover transition-colors shadow-lg shadow-primary/25"
        >
          <Plus size={22} />
        </button>
      </header>

      {/* Meta e Estatísticas de Leitura */}
      <ReadingGoalCard />

      {/* Tabs */}
      <div className="flex p-1 bg-surface rounded-xl border border-border">
        <button 
          onClick={() => setActiveTab('lendo')}
          className={clsx(
            "flex-1 py-2 text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 transition-all",
            activeTab === 'lendo' ? "bg-primary text-white shadow-md" : "text-gray-400 hover:text-white"
          )}
        >
          <BookOpen size={14} /> Lendo
        </button>
        <button 
          onClick={() => setActiveTab('fila_espera')}
          className={clsx(
            "flex-1 py-2 text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 transition-all",
            activeTab === 'fila_espera' ? "bg-primary text-white shadow-md" : "text-gray-400 hover:text-white"
          )}
        >
          <Clock size={14} /> Quero Ler
        </button>
        <button 
          onClick={() => setActiveTab('finalizado')}
          className={clsx(
            "flex-1 py-2 text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 transition-all",
            activeTab === 'finalizado' ? "bg-primary text-white shadow-md" : "text-gray-400 hover:text-white"
          )}
        >
          <CheckCircle size={14} /> Lidos
        </button>
        <button 
          onClick={() => setActiveTab('desejos')}
          className={clsx(
            "flex-1 py-2 text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 transition-all",
            activeTab === 'desejos' ? "bg-primary text-white shadow-md" : "text-gray-400 hover:text-white"
          )}
        >
          <Star size={14} /> Desejos
        </button>
      </div>

      {/* Add Form Modal/Card */}
      {isAdding && (
        <div className="glass-card p-5 rounded-2xl animate-in fade-in slide-in-from-top-4 space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-base font-bold text-white">Adicionar Novo Livro</h2>
            <button onClick={() => setIsAdding(false)} className="text-gray-400 hover:text-white">
              <X size={18} />
            </button>
          </div>

          <form onSubmit={handleAdd} className="space-y-4">
            {/* Upload de Capa */}
            <div className="space-y-2">
              <label className="block text-xs text-gray-400">Capa do Livro</label>
              {capaUrl ? (
                <div className="flex items-center gap-4">
                  <div className="w-16 h-24 bg-background border border-border rounded-xl overflow-hidden shadow-md">
                    <img src={capaUrl} alt="Preview" className="w-full h-full object-cover" />
                  </div>
                  <button
                    type="button"
                    onClick={() => setCapaUrl('')}
                    className="flex items-center gap-1 px-3 py-1.5 text-xs text-rose-400 bg-rose-500/10 rounded-xl hover:bg-rose-500/20"
                  >
                    <Trash2 size={13} /> Remover Capa
                  </button>
                </div>
              ) : (
                <ImageUpload
                  onUploadSuccess={handleImageUploadSuccess}
                  onUploadError={err => setUploadError(err)}
                  folder="book_covers"
                  compress={true}
                  maxWidth={400}
                  maxHeight={560}
                  quality={0.8}
                />
              )}
            </div>

            <div>
              <label className="block text-xs text-gray-400 mb-1">Título do Livro</label>
              <input 
                value={titulo} onChange={e => setTitulo(e.target.value)}
                className="w-full bg-background border border-border rounded-xl p-2.5 text-white text-sm focus:border-primary outline-none"
                placeholder="Ex: Hábitos Atômicos" required
              />
            </div>

            <div>
              <label className="block text-xs text-gray-400 mb-1">Autor</label>
              <input 
                value={autor} onChange={e => setAutor(e.target.value)}
                className="w-full bg-background border border-border rounded-xl p-2.5 text-white text-sm focus:border-primary outline-none"
                placeholder="Ex: James Clear"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-gray-400 mb-1">Status</label>
                <select
                  value={status}
                  onChange={e => setStatus(e.target.value as any)}
                  className="w-full bg-background border border-border rounded-xl p-2.5 text-xs text-white focus:border-primary outline-none"
                >
                  <option value="lendo">Lendo Atualmente</option>
                  <option value="fila_espera">Quero Ler (Fila)</option>
                  <option value="finalizado">Já Lido (Finalizado)</option>
                  <option value="desejos">Lista de Desejos</option>
                </select>
              </div>

              <div>
                <label className="block text-xs text-gray-400 mb-1">Formato</label>
                <select
                  value={formato}
                  onChange={e => setFormato(e.target.value as any)}
                  className="w-full bg-background border border-border rounded-xl p-2.5 text-xs text-white focus:border-primary outline-none"
                >
                  <option value="fisico">Livro Físico</option>
                  <option value="kindle">Kindle / E-book</option>
                  <option value="audiobook">Audiobook</option>
                  <option value="pdf">PDF</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-gray-400 mb-1">Total de Páginas</label>
                <input 
                  type="number"
                  value={totalPages} onChange={e => setTotalPages(e.target.value)}
                  className="w-full bg-background border border-border rounded-xl p-2.5 text-white text-xs outline-none focus:border-primary"
                  placeholder="Ex: 320"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-400 mb-1">Página Atual</label>
                <input 
                  type="number"
                  value={currentPage} onChange={e => setCurrentPage(e.target.value)}
                  className="w-full bg-background border border-border rounded-xl p-2.5 text-white text-xs outline-none focus:border-primary"
                  placeholder="0"
                />
              </div>
            </div>

            <div className="pt-2 flex gap-3">
              <button 
                type="button" 
                onClick={() => setIsAdding(false)}
                className="flex-1 py-2.5 text-xs text-gray-400 hover:bg-white/5 rounded-xl font-medium transition-colors"
              >
                Cancelar
              </button>
              <button 
                type="submit"
                disabled={addBook.isPending}
                className="flex-1 py-2.5 bg-primary text-white rounded-xl text-xs font-semibold hover:bg-primaryHover transition-colors flex items-center justify-center gap-1.5 shadow-lg shadow-primary/25"
              >
                <Plus size={16} /> Salvar Livro
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Book List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {isLoading ? (
          <div className="col-span-full text-center py-8 text-xs text-gray-500">Carregando livros...</div>
        ) : books?.length === 0 ? (
          <p className="text-center text-gray-500 py-12 col-span-full text-xs">
            Nenhum livro nesta categoria. Adicione seu próximo título!
          </p>
        ) : (
          books?.map(book => (
            <BookCard key={book.id} book={book} />
          ))
        )}
      </div>
    </div>
  )
}
