import { useState, useEffect } from 'react'
import { Bell, Zap, Milk, Dumbbell, BookOpen, AlertCircle, X, ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useHealthHabits } from '../../health/hooks/useHealth'
import { useFixedExpenses } from '../../finance/hooks/useFinance'
import { notificationService } from '../../../services/notificationService'
import { getTodayDateString } from '../../../utils/dateUtils'

export function NotificationBanner() {
  const today = getTodayDateString()
  const currentDayOfMonth = new Date().getDate()
  const { data: habits } = useHealthHabits(today)
  const { data: fixedExpenses } = useFixedExpenses()
  
  const [hasNotifPermission, setHasNotifPermission] = useState(notificationService.hasPermission())
  const [dismissed, setDismissed] = useState(false)

  const pendingItems: { label: string; icon: any; color: string; path: string }[] = []

  if (habits && !habits.creatina) {
    pendingItems.push({ label: 'Tomar Creatina', icon: Zap, color: 'text-primary', path: '/health/creatina' })
  }
  if (habits && !habits.whey) {
    pendingItems.push({ label: 'Tomar Whey', icon: Milk, color: 'text-amber-400', path: '/health/whey' })
  }
  if (habits && !habits.treino) {
    pendingItems.push({ label: 'Treino de Hoje', icon: Dumbbell, color: 'text-emerald-400', path: '/gym' })
  }

  // Contas vencendo nos próximos 3 dias
  const billsNearDue = fixedExpenses?.filter(f => f.ativo && f.dia_vencimento >= currentDayOfMonth && f.dia_vencimento <= currentDayOfMonth + 3) || []

  const handleRequestNotifications = async () => {
    const granted = await notificationService.requestPermission()
    setHasNotifPermission(granted)
    if (granted) {
      notificationService.sendNotification('LifeOS Ativado', {
        body: 'Notificações e lembretes diários habilitados com sucesso!'
      })
    }
  }

  if (dismissed || (pendingItems.length === 0 && billsNearDue.length === 0 && hasNotifPermission)) {
    return null
  }

  return (
    <div className="bg-surface border border-border/80 rounded-2xl p-3.5 space-y-2.5 shadow-lg animate-in fade-in">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-amber-500/10 text-amber-400">
            <Bell size={15} />
          </div>
          <span className="text-xs font-bold text-white">Lembretes & Pendências de Hoje</span>
        </div>

        <div className="flex items-center gap-2">
          {!hasNotifPermission && (
            <button
              onClick={handleRequestNotifications}
              className="text-[10px] px-2 py-0.5 rounded-lg bg-primary/20 text-primary font-bold hover:bg-primary/30"
            >
              Ativar Notificações
            </button>
          )}
          <button onClick={() => setDismissed(true)} className="text-gray-500 hover:text-gray-300">
            <X size={14} />
          </button>
        </div>
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        {pendingItems.map((item, idx) => {
          const Icon = item.icon
          return (
            <Link
              key={idx}
              to={item.path}
              className="flex items-center gap-1.5 px-2.5 py-1 bg-background/80 hover:bg-background border border-border rounded-xl text-xs text-gray-300 transition-colors"
            >
              <Icon size={13} className={item.color} />
              <span>{item.label}</span>
              <ChevronRight size={11} className="text-gray-500" />
            </Link>
          )
        })}

        {billsNearDue.length > 0 && (
          <Link
            to="/finance"
            className="flex items-center gap-1.5 px-2.5 py-1 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 rounded-xl text-xs text-rose-400 font-medium transition-colors"
          >
            <AlertCircle size={13} />
            <span>{billsNearDue.length} conta(s) a vencer</span>
            <ChevronRight size={11} />
          </Link>
        )}
      </div>
    </div>
  )
}
