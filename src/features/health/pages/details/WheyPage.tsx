import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Milk, CheckCircle2, X } from 'lucide-react'
import { subDays, isSameDay } from 'date-fns'
import { useHealthHabits, useUpdateHabit, useHealthHistory } from '../../hooks/useHealth'
import { useAuth } from '../../../../context/AuthContext'
import { getTodayDateString, formatDateSafe } from '../../../../utils/dateUtils'
import { clsx } from 'clsx'

export function WheyPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const today = getTodayDateString()
  
  const { data: habits, isLoading } = useHealthHabits(today)
  const { data: history } = useHealthHistory()
  const updateHabit = useUpdateHabit()

  const handleToggle = async () => {
    if (!user) return

    const current = habits || { user_id: user.id, data: today }
    
    updateHabit.mutate({
      ...current,
      user_id: user.id,
      data: today,
      whey: !current.whey
    })
  }

  // Generate calendar days (last 14 days)
  const calendarDays = Array.from({ length: 14 }).map((_, i) => {
    const d = subDays(new Date(), 13 - i)
    const year = d.getFullYear()
    const month = String(d.getMonth() + 1).padStart(2, '0')
    const day = String(d.getDate()).padStart(2, '0')
    const dateStr = `${year}-${month}-${day}`
    const dayRecord = history?.find(h => h.data === dateStr)
    const isCompleted = !!dayRecord?.whey
    const isToday = isSameDay(d, new Date())
    const isMissed = dateStr < today && !isCompleted

    return {
      date: d,
      dateStr,
      isCompleted,
      isToday,
      isMissed
    }
  })

  if (isLoading) return <div className="p-4 text-white text-xs">Carregando...</div>

  return (
    <div className="space-y-6 pb-24 text-white">
      <header className="flex items-center gap-4">
        <button 
          onClick={() => navigate(-1)}
          className="w-10 h-10 rounded-full bg-surface border border-border flex items-center justify-center hover:bg-surface/80"
        >
          <ArrowLeft size={20} />
        </button>
        <div>
          <h1 className="text-xl font-bold">Whey Protein</h1>
          <p className="text-sm text-gray-400">Meta diária de ingestão de proteínas</p>
        </div>
      </header>

      {/* Big Toggle Button */}
      <div className="flex justify-center py-8">
        <button
          onClick={handleToggle}
          className={clsx(
            "relative w-40 h-40 rounded-full flex flex-col items-center justify-center transition-all duration-300 shadow-2xl",
            habits?.whey 
              ? "bg-amber-500 text-white shadow-[0_0_50px_rgba(245,158,11,0.4)] scale-105" 
              : "bg-surface border-2 border-dashed border-gray-600 text-gray-500 hover:border-amber-500/50 hover:text-amber-500/50"
          )}
        >
          <Milk size={48} className={clsx("mb-2 transition-transform", habits?.whey && "scale-110")} />
          <span className="font-bold text-lg">{habits?.whey ? 'BATIDO' : 'TOMAR'}</span>
        </button>
      </div>

      {/* Calendar Grid */}
      <section className="glass-card p-6">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider text-center flex-1">
            Ofensiva de Proteína (Últimas 2 semanas)
          </h2>
        </div>

        {/* Legenda */}
        <div className="flex items-center justify-center gap-4 text-[11px] text-gray-400 mb-6 pb-3 border-b border-border/50">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block" />
            <span>Batido</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500 inline-block" />
            <span>Não Tomado</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full border border-amber-500 border-dashed inline-block" />
            <span>Hoje (Pendente)</span>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-y-7 gap-x-2">
          {calendarDays.map((day, i) => (
            <div key={i} className="flex flex-col items-center gap-2">
               <span className="text-[10px] text-gray-500 uppercase font-medium">
                  {formatDateSafe(day.dateStr, 'EEE').slice(0, 3)}
               </span>
               <div className={clsx(
                 "w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all relative",
                 day.isCompleted 
                   ? "bg-amber-500 border-amber-500 text-white shadow-lg shadow-amber-500/30" 
                   : day.isMissed
                     ? "bg-rose-500/20 border-rose-500/60 text-rose-400 shadow-md shadow-rose-500/10"
                     : day.isToday 
                       ? "border-amber-500 text-amber-500 border-dashed animate-pulse bg-amber-500/10"
                       : "border-border text-gray-700 bg-surface/30"
               )}>
                 {day.isCompleted && <CheckCircle2 size={20} />}
                 {day.isMissed && <X size={18} className="text-rose-400 stroke-[2.5]" />}
                 {day.isToday && !day.isCompleted && <div className="w-2.5 h-2.5 rounded-full bg-amber-500" />}
                 
                 {/* Date Number below */}
                 <span className={clsx(
                   "absolute -bottom-5 text-[10px] font-medium",
                   day.isCompleted ? "text-amber-500" : day.isMissed ? "text-rose-400" : day.isToday ? "text-amber-500 font-bold" : "text-gray-600"
                 )}>
                   {formatDateSafe(day.dateStr, 'd')}
                 </span>
               </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
