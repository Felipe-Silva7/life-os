import { BookOpen, Award, CheckCircle, TrendingUp } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { libraryService } from '../../../services/libraryService'

export function ReadingGoalCard() {
  const { data: stats, isLoading } = useQuery({
    queryKey: ['reading-stats'],
    queryFn: () => libraryService.getReadingStats()
  })

  if (isLoading || !stats) {
    return <div className="h-24 bg-surface rounded-2xl animate-pulse border border-border" />
  }

  const { totalLivrosLidos, totalLivrosLendo, totalPaginasLidas, mediaAvaliacao, diasComLeitura } = stats
  const metaAnual = 12
  const progressoMeta = Math.min(100, Math.round((totalLivrosLidos / metaAnual) * 100))

  return (
    <div className="glass-card p-4 rounded-2xl space-y-3">
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-amber-500/10 text-amber-400">
            <Award size={16} />
          </div>
          <div>
            <h3 className="text-xs font-bold text-white">Meta de Leitura do Ano</h3>
            <p className="text-[11px] text-gray-400">
              {totalLivrosLidos} de {metaAnual} livros lidos ({progressoMeta}%)
            </p>
          </div>
        </div>
        <span className="text-xs font-bold text-amber-400">{progressoMeta}%</span>
      </div>

      {/* Progress Bar */}
      <div className="w-full bg-surface h-2 rounded-full overflow-hidden border border-border/40">
        <div
          className="h-full bg-amber-400 transition-all duration-300 shadow-[0_0_10px_rgba(251,191,36,0.4)]"
          style={{ width: `${progressoMeta}%` }}
        />
      </div>

      {/* Quick Stats Grid */}
      <div className="grid grid-cols-3 gap-2 pt-1 text-center">
        <div className="bg-background/50 p-2 rounded-xl">
          <span className="text-[9px] text-gray-500 uppercase font-medium">Lendo Agora</span>
          <p className="text-xs font-bold text-white">{totalLivrosLendo}</p>
        </div>
        <div className="bg-background/50 p-2 rounded-xl">
          <span className="text-[9px] text-gray-500 uppercase font-medium">Páginas Lidas</span>
          <p className="text-xs font-bold text-emerald-400">{totalPaginasLidas.toLocaleString('pt-BR')}</p>
        </div>
        <div className="bg-background/50 p-2 rounded-xl">
          <span className="text-[9px] text-gray-500 uppercase font-medium">Média Avaliação</span>
          <p className="text-xs font-bold text-amber-400">{mediaAvaliacao > 0 ? `★ ${mediaAvaliacao}` : '--'}</p>
        </div>
      </div>
    </div>
  )
}
