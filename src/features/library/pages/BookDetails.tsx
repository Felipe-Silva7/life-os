import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  CheckCircle,
  Clock,
  Edit2,
  Plus,
  Star,
  Trash2,
  TrendingUp,
  Award
} from 'lucide-react'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { formatDateSafe } from '../../../utils/dateUtils'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { libraryService, type Book } from '../../../services/libraryService'
import { ReadingSessionModal } from '../components/ReadingSessionModal'
import { QuotesManager } from '../components/QuotesManager'
import { BookEditModal } from '../components/BookEditModal'

export function BookDetails() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const [isSessionModalOpen, setIsSessionModalOpen] = useState(false)
  const [isEditModalOpen, setIsEditModalOpen] = useState(false)

  const { data: book, isLoading } = useQuery({
    queryKey: ['book', id],
    queryFn: () => libraryService.getBookById(id || ''),
    enabled: !!id
  })

  const deleteBookMutation = useMutation({
    mutationFn: (bookId: string) => libraryService.deleteBook(bookId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['books'] })
      navigate('/library')
    }
  })

  if (isLoading) {
    return <div className="p-8 text-center text-xs text-gray-500">Carregando detalhes do livro...</div>
  }

  if (!book) {
    return (
      <div className="p-8 text-center space-y-3">
        <p className="text-gray-400">Livro não encontrado.</p>
        <button onClick={() => navigate('/library')} className="text-primary text-sm hover:underline">
          Voltar para Biblioteca
        </button>
      </div>
    )
  }

  const handleDelete = async () => {
    if (confirm(`Tem certeza que deseja excluir "${book.titulo}" da sua biblioteca?`)) {
      await deleteBookMutation.mutateAsync(book.id)
    }
  }

  const progressPercent = (book.total_pages && book.current_page)
    ? Math.min(100, Math.round((book.current_page / book.total_pages) * 100))
    : 0

  // Cálculo de velocidade de leitura (páginas por sessão)
  const sessions = book.reading_sessions || []
  const totalPagesReadInSessions = sessions.reduce((acc, s) => acc + (s.paginas_lidas || 0), 0)
  const avgPagesPerSession = sessions.length > 0 ? Math.round(totalPagesReadInSessions / sessions.length) : 0
  const pagesLeft = (book.total_pages || 0) - (book.current_page || 0)
  const daysToFinish = (avgPagesPerSession > 0 && pagesLeft > 0) ? Math.ceil(pagesLeft / avgPagesPerSession) : null

  return (
    <div className="space-y-6 pb-24">
      {/* Header */}
      <header className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/library')}
            className="w-10 h-10 rounded-full bg-surface border border-border flex items-center justify-center hover:bg-surface/80 text-gray-300 transition-colors"
          >
            <ArrowLeft size={18} />
          </button>
          <div>
            <h1 className="text-lg font-bold text-white truncate max-w-[200px] sm:max-w-md">{book.titulo}</h1>
            <p className="text-xs text-gray-400">{book.autor || 'Autor não informado'}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsEditModalOpen(true)}
            className="p-2 bg-surface hover:bg-surface/80 border border-border rounded-xl text-gray-300 hover:text-white transition-colors"
            title="Editar livro"
          >
            <Edit2 size={16} />
          </button>
          <button
            onClick={handleDelete}
            className="p-2 bg-surface hover:bg-surface/80 border border-border rounded-xl text-gray-300 hover:text-rose-400 transition-colors"
            title="Excluir livro"
          >
            <Trash2 size={16} />
          </button>
        </div>
      </header>

      {/* Book Hero Card */}
      <div className="glass-card p-5 rounded-3xl flex flex-col sm:flex-row gap-5 items-center sm:items-start">
        {/* Capa */}
        <div className="w-28 h-40 bg-surface rounded-2xl overflow-hidden shrink-0 border border-border shadow-xl">
          {book.capa_url ? (
            <img src={book.capa_url} alt={book.titulo} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center text-gray-600 gap-1 bg-background/50">
              <BookOpen size={32} />
              <span className="text-[10px]">Sem Capa</span>
            </div>
          )}
        </div>

        {/* Informações & Progresso */}
        <div className="flex-1 min-w-0 space-y-3 w-full">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-primary/20 text-primary font-bold uppercase">
                {book.status?.replace('_', ' ') || 'fila'}
              </span>
              {book.formato && (
                <span className="text-[11px] px-2 py-0.5 rounded-md bg-white/5 text-gray-400 uppercase font-medium">
                  {book.formato}
                </span>
              )}
            </div>
            <h2 className="text-xl font-bold text-white mt-1">{book.titulo}</h2>
            <p className="text-sm text-gray-400">{book.autor}</p>
          </div>

          {/* Barra de Progresso */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-semibold">
              <span className="text-gray-400">Progresso</span>
              <span className="text-primary font-bold">{progressPercent}%</span>
            </div>
            <div className="w-full bg-surface h-2.5 rounded-full overflow-hidden border border-border/50">
              <div
                className="h-full bg-primary transition-all duration-300 shadow-[0_0_12px_rgba(99,102,241,0.5)]"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
            <div className="flex justify-between text-[11px] text-gray-500">
              <span>{book.current_page || 0} páginas lidas</span>
              <span>Total: {book.total_pages || 0} páginas</span>
            </div>
          </div>

          {/* Botão Registrar Leitura */}
          {book.status === 'lendo' && (
            <button
              onClick={() => setIsSessionModalOpen(true)}
              className="w-full py-2.5 bg-primary hover:bg-primaryHover text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-lg shadow-primary/25 transition-colors"
            >
              <Plus size={15} /> Registrar Leitura de Hoje
            </button>
          )}
        </div>
      </div>

      {/* Estatísticas de Velocidade & Previsão */}
      {book.status === 'lendo' && (
        <div className="grid grid-cols-2 gap-3">
          <div className="glass-card p-4 rounded-2xl flex flex-col justify-between">
            <span className="text-[10px] text-gray-400 uppercase font-bold tracking-wider">Média por Sessão</span>
            <p className="text-lg font-bold text-white mt-1">{avgPagesPerSession} págs/dia</p>
          </div>
          <div className="glass-card p-4 rounded-2xl flex flex-col justify-between">
            <span className="text-[10px] text-gray-400 uppercase font-bold tracking-wider">Previsão de Conclusão</span>
            <p className="text-lg font-bold text-emerald-400 mt-1">
              {daysToFinish ? `~${daysToFinish} dias` : 'Calculando...'}
            </p>
          </div>
        </div>
      )}

      {/* Histórico de Sessões de Leitura */}
      <div className="space-y-3">
        <div className="flex justify-between items-center">
          <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
            <Clock size={16} className="text-primary" /> Diário de Leitura
          </h3>
          <span className="text-xs text-gray-400">{sessions.length} sessões</span>
        </div>

        <div className="space-y-2">
          {sessions.length === 0 ? (
            <div className="glass-card p-6 text-center text-xs text-gray-500 rounded-2xl">
              Nenhuma sessão de leitura registrada para este livro.
            </div>
          ) : (
            sessions.map(s => (
              <div key={s.id} className="glass-card p-3.5 rounded-2xl flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-white">
                    +{s.paginas_lidas} páginas (até a pág. {s.pagina_final})
                  </span>
                  <p className="text-[11px] text-gray-400">
                    {formatDateSafe(s.data, 'dd/MM/yyyy')} {s.duracao_minutos ? `• ${s.duracao_minutos} min` : ''}
                  </p>
                  {s.notas && <p className="text-[11px] text-gray-300 italic mt-1">"{s.notas}"</p>}
                </div>
                <div className="w-8 h-8 rounded-full bg-emerald-500/10 text-emerald-400 flex items-center justify-center font-bold text-xs">
                  ✓
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Citações do Livro */}
      <QuotesManager bookId={book.id} quotes={book.reading_quotes || []} />

      {/* Modais */}
      {isSessionModalOpen && (
        <ReadingSessionModal book={book} onClose={() => setIsSessionModalOpen(false)} />
      )}
      {isEditModalOpen && (
        <BookEditModal book={book} onClose={() => setIsEditModalOpen(false)} />
      )}
    </div>
  )
}
