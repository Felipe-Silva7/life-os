import { Link } from 'react-router-dom'
import { Car, Activity, Book, Wallet, ArrowRight } from 'lucide-react'
import { useTotalExpenses } from '../../vehicles/hooks/useVehicles'

export function Dashboard() {
  const { data: vehicleExpenses, isLoading } = useTotalExpenses()

  const getGreeting = () => {
    const hour = new Date().getHours()
    if (hour < 12) return 'Bom dia, chefe'
    if (hour < 18) return 'Boa tarde, chefe'
    return 'Boa noite, chefe'
  }

  const modules = [
    { name: 'Veículos', path: '/vehicles', icon: Car, color: 'text-blue-500', bg: 'bg-blue-500/10' },
    { name: 'Saúde', path: '/health', icon: Activity, color: 'text-green-500', bg: 'bg-green-500/10' },
    { name: 'Biblioteca', path: '/library', icon: Book, color: 'text-yellow-500', bg: 'bg-yellow-500/10' },
  ]

  return (
    <div className="space-y-6 pb-24">
      <header className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{getGreeting()}</h1>
          <p className="text-gray-400 text-sm">Visão geral do seu sistema</p>
        </div>
        <div className="h-10 w-10 rounded-full bg-surface border border-border flex items-center justify-center">
          <span className="text-xs font-bold">FS</span>
        </div>
      </header>

      {/* Financeiro Global */}
      <section className="glass-card p-6 relative overflow-hidden">
        <div className="absolute top-0 right-0 p-4 opacity-10">
          <Wallet size={100} />
        </div>
        <h2 className="text-sm font-medium text-gray-400 mb-1">Gastos Totais (Veículos)</h2>
        <div className="flex items-baseline gap-2">
          <span className="text-3xl font-bold text-white">
            {isLoading ? '...' : `R$ ${vehicleExpenses?.toLocaleString('pt-BR', { minimumFractionDigits: 2 }) || '0,00'}`}
          </span>
        </div>
        <div className="mt-4 flex gap-2">
          <span className="text-xs px-2 py-1 rounded-full bg-white/5 text-gray-300">Este mês</span>
        </div>
      </section>

      {/* Módulos */}
      <section className="grid grid-cols-2 gap-4">
        {modules.map((module) => (
          <Link 
            key={module.path} 
            to={module.path}
            className="glass-card p-4 hover:bg-surface/80 transition-colors group"
          >
            <div className={`w-10 h-10 rounded-xl ${module.bg} ${module.color} flex items-center justify-center mb-3`}>
              <module.icon size={20} />
            </div>
            <h3 className="font-semibold text-white">{module.name}</h3>
            <div className="flex items-center text-xs text-gray-400 mt-1 group-hover:text-primary transition-colors">
              <span>Acessar</span>
              <ArrowRight size={12} className="ml-1" />
            </div>
          </Link>
        ))}
      </section>

      {/* Resumo Rápido (Mock) */}
      <section className="space-y-3">
        <h3 className="text-lg font-semibold">Atividade Recente</h3>
        <div className="glass-card p-4 flex items-center gap-4">
          <div className="w-10 h-10 rounded-full bg-green-500/10 flex items-center justify-center text-green-500">
            <Activity size={20} />
          </div>
          <div>
            <p className="font-medium">Treino concluído</p>
            <p className="text-xs text-gray-400">Hoje, 08:30</p>
          </div>
        </div>
        <div className="glass-card p-4 flex items-center gap-4">
          <div className="w-10 h-10 rounded-full bg-blue-500/10 flex items-center justify-center text-blue-500">
            <Car size={20} />
          </div>
          <div>
            <p className="font-medium">Abastecimento Ford Ka</p>
            <p className="text-xs text-gray-400">Ontem, 18:45</p>
          </div>
        </div>
      </section>
    </div>
  )
}
