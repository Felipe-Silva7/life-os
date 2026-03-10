import { useNavigate } from 'react-router-dom'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { Activity, Zap, Bike, Flame, ArrowRight } from 'lucide-react'
import { useHealthHabits, useHealthHistory } from '../hooks/useHealth'
import { calculateStreak } from '../utils/streakUtils'
import { clsx } from 'clsx'

export function Health() {
  const today = new Date().toISOString().split('T')[0]
  const { data: habits, isLoading } = useHealthHabits(today)
  const { data: history } = useHealthHistory()
  const navigate = useNavigate()

  const streak = calculateStreak(history || [])
  
  if (isLoading) return <div className="p-4">Carregando...</div>

  const modules = [
    {
      id: 'creatina',
      name: 'Creatina',
      icon: Zap,
      color: 'text-primary',
      bg: 'bg-primary/10',
      border: 'border-primary/20',
      status: habits?.creatina,
      path: '/health/creatina'
    },
    {
      id: 'treino',
      name: 'Treino',
      icon: Activity,
      color: 'text-success',
      bg: 'bg-success/10',
      border: 'border-success/20',
      status: habits?.treino,
      path: '/health/treino'
    },
    {
      id: 'pedal',
      name: 'Pedal',
      icon: Bike,
      color: 'text-blue-500',
      bg: 'bg-blue-500/10',
      border: 'border-blue-500/20',
      status: habits?.pedal,
      path: '/health/pedal'
    }
  ]

  return (
    <div className="space-y-6 pb-24">
      <header className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold">Bio-hacking</h1>
          <p className="text-sm text-gray-400 capitalize">
            {format(new Date(), "EEEE, d 'de' MMMM", { locale: ptBR })}
          </p>
        </div>
        <div className="flex flex-col items-center">
          <div className="flex items-center gap-1 text-orange-500">
            <Flame size={20} fill="currentColor" />
            <span className="text-xl font-bold">{streak}</span>
          </div>
          <span className="text-[10px] text-gray-500 uppercase tracking-wider">Streak</span>
        </div>
      </header>

      {/* Habits Modules List */}
      <section className="space-y-4">
        {modules.map((module) => (
          <button 
            key={module.id}
            onClick={() => navigate(module.path)}
            className={clsx(
              "w-full p-4 rounded-xl flex items-center justify-between transition-all group",
              "glass-card hover:bg-surface/80 border",
              module.status ? module.border : "border-border"
            )}
          >
            <div className="flex items-center gap-4">
              <div className={clsx("p-3 rounded-xl transition-colors", module.bg, module.color)}>
                <module.icon size={24} />
              </div>
              <div className="text-left">
                <h3 className="font-bold text-lg text-white">{module.name}</h3>
                <p className={clsx("text-xs font-medium", module.status ? module.color : "text-gray-500")}>
                  {module.status ? 'Concluído hoje' : 'Pendente'}
                </p>
              </div>
            </div>
            <ArrowRight size={20} className="text-gray-600 group-hover:text-white transition-colors" />
          </button>
        ))}
      </section>
    </div>
  )
}
