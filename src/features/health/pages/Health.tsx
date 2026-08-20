import { useNavigate } from 'react-router-dom'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import {
  Activity,
  Zap,
  Bike,
  Flame,
  ArrowRight,
  Milk,
  Droplets,
  BookOpen,
  Dumbbell
} from 'lucide-react'
import { useHealthHabits, useHealthHistory } from '../hooks/useHealth'
import { calculateStreak } from '../utils/streakUtils'
import { getTodayDateString } from '../../../utils/dateUtils'
import { clsx } from 'clsx'

export function Health() {
  const today = getTodayDateString()
  const { data: habits, isLoading } = useHealthHabits(today)
  const { data: history } = useHealthHistory()
  const navigate = useNavigate()

  const streak = calculateStreak(history || [])
  
  if (isLoading) return <div className="p-4 text-xs text-gray-500">Carregando...</div>

  const modules = [
    {
      id: 'creatina',
      name: 'Creatina',
      desc: '3g a 5g diárias',
      icon: Zap,
      color: 'text-primary',
      bg: 'bg-primary/10',
      border: 'border-primary/30',
      status: habits?.creatina,
      path: '/health/creatina'
    },
    {
      id: 'whey',
      name: 'Whey Protein',
      desc: 'Meta proteica diária',
      icon: Milk,
      color: 'text-amber-400',
      bg: 'bg-amber-500/10',
      border: 'border-amber-500/30',
      status: habits?.whey,
      path: '/health/whey'
    },
    {
      id: 'treino',
      name: 'Treino de Academia',
      desc: 'Fichas, séries e cargas',
      icon: Dumbbell,
      color: 'text-emerald-400',
      bg: 'bg-emerald-500/10',
      border: 'border-emerald-500/30',
      status: habits?.treino,
      path: '/gym'
    },
    {
      id: 'agua',
      name: 'Hidratação & Água',
      desc: habits?.agua_litros ? `${habits.agua_litros} L / 3.0 L` : '0.0 L / 3.0 L',
      icon: Droplets,
      color: 'text-blue-400',
      bg: 'bg-blue-500/10',
      border: 'border-blue-500/30',
      status: (habits?.agua_litros || 0) >= 2.5,
      path: '/health/agua'
    },
    {
      id: 'pedal',
      name: 'Pedal / Ciclismo',
      desc: 'Atividade cardiovascular',
      icon: Bike,
      color: 'text-cyan-400',
      bg: 'bg-cyan-500/10',
      border: 'border-cyan-500/30',
      status: habits?.pedal,
      path: '/health/pedal'
    },
    {
      id: 'leitura',
      name: 'Leitura Diária',
      desc: 'Livros e aprendizado contínuo',
      icon: BookOpen,
      color: 'text-yellow-400',
      bg: 'bg-yellow-500/10',
      border: 'border-yellow-500/30',
      status: habits?.leitura_feita,
      path: '/library'
    }
  ]

  const completedCount = modules.filter(m => m.status).length
  const completionPercent = Math.round((completedCount / modules.length) * 100)

  return (
    <div className="space-y-6 pb-24">
      <header className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Bio-hacking & Hábitos</h1>
          <p className="text-sm text-gray-400 capitalize">
            {format(new Date(), "EEEE, d 'de' MMMM", { locale: ptBR })}
          </p>
        </div>
        <div className="flex flex-col items-center">
          <div className="flex items-center gap-1 text-orange-500">
            <Flame size={22} fill="currentColor" />
            <span className="text-2xl font-black">{streak}</span>
          </div>
          <span className="text-[10px] text-gray-500 uppercase tracking-widest font-bold">Dias Streak</span>
        </div>
      </header>

      {/* Daily Habits Progress Bar */}
      <div className="glass-card p-4 rounded-2xl space-y-2">
        <div className="flex justify-between text-xs font-semibold">
          <span className="text-gray-300">Hábitos Cumpridos Hoje</span>
          <span className="text-emerald-400 font-bold">{completedCount} de {modules.length} ({completionPercent}%)</span>
        </div>
        <div className="w-full bg-surface h-2 rounded-full overflow-hidden border border-border/40">
          <div
            className="h-full bg-emerald-500 transition-all duration-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]"
            style={{ width: `${completionPercent}%` }}
          />
        </div>
      </div>

      {/* Habits Modules List */}
      <section className="space-y-3">
        {modules.map((module) => (
          <button 
            key={module.id}
            onClick={() => navigate(module.path)}
            className={clsx(
              "w-full p-4 rounded-2xl flex items-center justify-between transition-all group",
              "glass-card hover:bg-surface/80 border",
              module.status ? module.border : "border-border"
            )}
          >
            <div className="flex items-center gap-3.5">
              <div className={clsx("p-3 rounded-2xl transition-colors", module.bg, module.color)}>
                <module.icon size={22} />
              </div>
              <div className="text-left">
                <h3 className="font-bold text-sm text-white">{module.name}</h3>
                <p className="text-xs text-gray-400">{module.desc}</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className={clsx(
                "text-xs font-semibold px-2.5 py-1 rounded-xl",
                module.status ? "bg-emerald-500/10 text-emerald-400" : "bg-white/5 text-gray-500"
              )}>
                {module.status ? 'Concluído' : 'Pendente'}
              </span>
              <ArrowRight size={16} className="text-gray-600 group-hover:text-white transition-colors" />
            </div>
          </button>
        ))}
      </section>
    </div>
  )
}
