import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip } from 'recharts'
import { formatDateSafe } from '../../../utils/dateUtils'
import { useExerciseProgress } from '../hooks/useGym'

interface ExerciseProgressChartProps {
  exerciseName: string
}

export function ExerciseProgressChart({ exerciseName }: ExerciseProgressChartProps) {
  const { data: logs, isLoading } = useExerciseProgress(exerciseName)

  if (isLoading) {
    return <div className="h-44 bg-surface rounded-2xl animate-pulse border border-border" />
  }

  // Agrupar logs por data pegando a carga máxima de cada treino
  const dataMap: Record<string, number> = {}

  logs?.forEach((log: any) => {
    const sessionDate = log.gym_workout_sessions?.data || log.created_at.split('T')[0]
    const carga = Number(log.carga_kg) || 0
    if (!dataMap[sessionDate] || carga > dataMap[sessionDate]) {
      dataMap[sessionDate] = carga
    }
  })

  const chartData = Object.entries(dataMap)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, carga]) => ({
      date: formatDateSafe(date, 'dd/MM'),
      carga
    }))

  if (chartData.length === 0) {
    return (
      <div className="glass-card p-4 text-center text-xs text-gray-500 rounded-2xl">
        Ainda não há registros de execução com carga para este exercício.
      </div>
    )
  }

  const maxWeight = Math.max(...chartData.map(d => d.carga))

  return (
    <div className="glass-card p-4 space-y-3 rounded-2xl">
      <div className="flex justify-between items-center">
        <div>
          <h4 className="text-xs font-semibold text-white">Evolução de Carga</h4>
          <p className="text-[11px] text-gray-400">Progresso histórico em kg</p>
        </div>
        <div className="text-right">
          <span className="text-[10px] text-gray-400 uppercase font-medium">Recorde Atual</span>
          <p className="text-sm font-bold text-emerald-400">{maxWeight} kg</p>
        </div>
      </div>

      <div className="h-40 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
            <XAxis dataKey="date" stroke="#71717a" fontSize={10} tickLine={false} />
            <YAxis stroke="#71717a" fontSize={10} tickLine={false} unit="kg" />
            <Tooltip
              contentStyle={{ backgroundColor: '#18181b', borderColor: '#27272a', borderRadius: '12px', color: '#fff', fontSize: '11px' }}
              formatter={(value: any) => [`${value} kg`, 'Carga Máxima']}
            />
            <Line
              type="monotone"
              dataKey="carga"
              stroke="#10b981"
              strokeWidth={3}
              dot={{ fill: '#10b981', r: 4 }}
              activeDot={{ r: 6 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
