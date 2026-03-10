import { useState, type FormEvent } from 'react'
import { Plus, BookOpen, Clock, CheckCircle } from 'lucide-react'
import { clsx } from 'clsx'
import { useBooks, useAddBook } from '../hooks/useLibrary'
import { BookCard } from '../components/BookCard'

export function Library() {
  type BookStatus = 'lendo' | 'fila_espera' | 'finalizado'
  const { data: books, isLoading } = useBooks()
  const addBook = useAddBook()
  
  const [activeTab, setActiveTab] = useState<BookStatus>('lendo')
  const [isAdding, setIsAdding] = useState(false)
  
  // Form State
  const [titulo, setTitulo] = useState('')
  const [autor, setAutor] = useState('')
  const [status, setStatus] = useState<BookStatus>('lendo')
  const [progresso, setProgresso] = useState('')

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault()
    const { data: { user } } = await import('../../../lib/supabaseClient').then(m => m.supabase.auth.getUser())
    if (!user) return

    addBook.mutate({
      user_id: user.id,
      titulo,
      autor,
      status,
      progresso_percentual: Number(progresso) || 0
    }, {
      onSuccess: () => {
        setIsAdding(false)
        setTitulo('')
        setAutor('')
        setProgresso('')
      }
    })
  }

  const filteredBooks = books?.filter(book => book.status === activeTab) || []

  if (isLoading) return <div className="p-4">Carregando...</div>

  return (
    <div className="space-y-6 pb-24">
      <header className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Biblioteca</h1>
        <button 
          onClick={() => setIsAdding(!isAdding)}
          className="w-10 h-10 rounded-full bg-primary text-white flex items-center justify-center hover:bg-primaryHover transition-colors"
        >
          <Plus size={24} />
        </button>
      </header>

      {/* Tabs */}
      <div className="flex p-1 bg-surface rounded-xl">
        <button 
          onClick={() => setActiveTab('lendo')}
          className={clsx(
            "flex-1 py-2 text-xs font-medium rounded-lg flex items-center justify-center gap-2 transition-all",
            activeTab === 'lendo' ? "bg-primary text-white shadow-lg" : "text-gray-400 hover:text-white"
          )}
        >
          <BookOpen size={14} /> Lendo
        </button>
        <button 
          onClick={() => setActiveTab('fila_espera')}
          className={clsx(
            "flex-1 py-2 text-xs font-medium rounded-lg flex items-center justify-center gap-2 transition-all",
            activeTab === 'fila_espera' ? "bg-primary text-white shadow-lg" : "text-gray-400 hover:text-white"
          )}
        >
          <Clock size={14} /> Fila
        </button>
        <button 
          onClick={() => setActiveTab('finalizado')}
          className={clsx(
            "flex-1 py-2 text-xs font-medium rounded-lg flex items-center justify-center gap-2 transition-all",
            activeTab === 'finalizado' ? "bg-primary text-white shadow-lg" : "text-gray-400 hover:text-white"
          )}
        >
          <CheckCircle size={14} /> Lidos
        </button>
      </div>

      {/* Add Form */}
      {isAdding && (
        <div className="glass-card p-4 animate-in fade-in slide-in-from-top-4">
          <h2 className="text-lg font-semibold mb-4">Novo Livro</h2>
          <form onSubmit={handleAdd} className="space-y-4">
            <div>
              <label className="block text-xs text-gray-400 mb-1">Título</label>
              <input 
                value={titulo} onChange={e => setTitulo(e.target.value)}
                className="w-full bg-background border border-border rounded-xl p-3 text-white focus:border-primary outline-none"
                placeholder="Nome do livro" required
              />
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1">Autor</label>
              <input 
                value={autor} onChange={e => setAutor(e.target.value)}
                className="w-full bg-background border border-border rounded-xl p-3 text-white focus:border-primary outline-none"
                placeholder="Nome do autor"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-gray-400 mb-1">Status</label>
                <select 
                  value={status} onChange={e => setStatus(e.target.value as BookStatus)}
                  className="w-full bg-background border border-border rounded-xl p-3 text-white focus:border-primary outline-none"
                >
                  <option value="lendo">Lendo</option>
                  <option value="fila_espera">Fila</option>
                  <option value="finalizado">Lido</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-gray-400 mb-1">Progresso (%)</label>
                <input 
                  type="number" min="0" max="100"
                  value={progresso} onChange={e => setProgresso(e.target.value)}
                  className="w-full bg-background border border-border rounded-xl p-3 text-white focus:border-primary outline-none"
                  placeholder="0"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button 
                type="button" 
                onClick={() => setIsAdding(false)}
                className="px-4 py-2 text-sm text-gray-400 hover:text-white"
              >
                Cancelar
              </button>
              <button 
                type="submit"
                className="px-6 py-2 bg-primary rounded-xl text-white font-medium hover:bg-primaryHover"
              >
                Salvar
              </button>
            </div>
          </form>
        </div>
      )}

      {/* List */}
      <div className="space-y-3">
        {filteredBooks.map(book => (
          <BookCard key={book.id} book={book} />
        ))}
        {filteredBooks.length === 0 && !isAdding && (
          <div className="text-center py-12">
            <BookOpen size={48} className="mx-auto text-gray-700 mb-4" />
            <p className="text-gray-500">Nenhum livro nesta lista.</p>
          </div>
        )}
      </div>
    </div>
  )
}
