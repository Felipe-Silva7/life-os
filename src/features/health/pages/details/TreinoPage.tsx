import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Activity, CheckCircle2 } from 'lucide-react'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { useHealthHabits, useUpdateHabit, useHealthHistory } from '../../hooks/useHealth'
import { clsx } from 'clsx'

export function TreinoPage() {
  const navigate = useNavigate()
  const today = new Date().toISOString().split('T')[0]
  
  const { data: habits, isLoading } = useHealthHabits(today)
  const { data: history } = useHealthHistory()
  const updateHabit = useUpdateHabit()

  const handleToggle = async () => {
    const { data: { user } } = await import('../../../../lib/supabaseClient').then(m => m.supabase.auth.getUser())
    if (!user) return

    const current = habits || { user_id: user.id, data: today, creatina: false, treino: false, pedal: false }
    
    updateHabit.mutate({
      ...current,
      user_id: user.id,
      data: today,
      treino: !current.treino
    })
  }

  if (isLoading) return <div className="p-4">Carregando...</div>

  // Filter only days where treino was done
  const treinoHistory = history?.filter(h => h.treino) || []

  return (
    <div className="space-y-6 pb-24">
      <header className="flex items-center gap-4">
        <button 
          onClick={() => navigate(-1)}
          className="w-10 h-10 rounded-full bg-surface border border-border flex items-center justify-center hover:bg-surface/80"
        >
          <ArrowLeft size={20} />
        </button>
        <div>
          <h1 className="text-xl font-bold">Treino</h1>
          <p className="text-sm text-gray-400">Atividade física diária</p>
        </div>
      </header>

      {/* Toggle Button */}
      <div className="flex justify-center py-8">
        <button
          onClick={handleToggle}
          className={clsx(
            "relative w-40 h-40 rounded-full flex flex-col items-center justify-center transition-all duration-300 shadow-2xl",
            habits?.treino 
              ? "bg-success text-white shadow-[0_0_50px_rgba(16,185,129,0.4)] scale-105" 
              : "bg-surface border-2 border-dashed border-gray-600 text-gray-500 hover:border-success/50 hover:text-success/50"
          )}
        >
          <Activity size={48} className={clsx("mb-2 transition-transform", habits?.treino && "scale-110")} />
          <span className="font-bold text-lg">{habits?.treino ? 'FEITO' : 'FAZER'}</span>
        </button>
      </div>

      {/* History List */}
      <section className="space-y-4">
        <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">Histórico de Treinos</h2>
        {treinoHistory.length === 0 ? (
          <div className="text-center py-8 text-gray-500">Nenhum treino registrado.</div>
        ) : (
          treinoHistory.map(record => (
            <div key={record.id} className="glass-card p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-success/10 text-success rounded-lg">
                  <Activity size={20} />
                </div>
                <div>
                  <p className="font-medium text-white capitalize">
                    {format(new Date(record.data), "EEEE, d 'de' MMMM", { locale: ptBR })}
                  </p>
                </div>
              </div>
              <CheckCircle2 size={20} className="text-success" />
            </div>
          ))
        )}
      </section>
    </div>
  )
}
