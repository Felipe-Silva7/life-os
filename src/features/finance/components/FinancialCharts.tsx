import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  Legend
} from 'recharts'
import { useFinanceCategories } from '../hooks/useFinanceCategories'
import type { MonthlyFinancialSummary } from '../../../services/financeService'

interface FinancialChartsProps {
  summary?: MonthlyFinancialSummary
  isLoading?: boolean
}

const COLORS = ['#6366f1', '#10b981', '#3b82f6', '#ec4899', '#f59e0b', '#8b5cf6', '#14b8a6', '#06b6d4', '#f43f5e', '#a1a1aa']

export function FinancialCharts({ summary, isLoading }: FinancialChartsProps) {
  const { getCategory } = useFinanceCategories()

  if (isLoading || !summary) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-pulse">
        <div className="h-64 bg-surface rounded-2xl border border-border" />
        <div className="h-64 bg-surface rounded-2xl border border-border" />
      </div>
    )
  }

  const { categoriasDespesa, fluxoMensal } = summary

  const pieData = categoriasDespesa.map(c => {
    const categoryInfo = getCategory(c.categoria)
    return {
      name: categoryInfo.label.split('(')[0].trim(),
      value: c.total
    }
  })

  const formatCurrency = (value: number) => {
    return `R$ ${value.toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {/* Gráfico 1: Fluxo de Caixa Mensal (Entradas vs Saídas) */}
      <div className="glass-card p-4 flex flex-col justify-between">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-semibold text-white text-sm">Fluxo de Caixa Semestral</h3>
            <p className="text-xs text-gray-400">Comparativo de entradas e saídas</p>
          </div>
        </div>
        
        <div className="h-60 w-full">
          {fluxoMensal.length === 0 ? (
            <div className="h-full flex items-center justify-center text-xs text-gray-500">
              Sem dados suficientes para o histórico.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={fluxoMensal} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <XAxis dataKey="mes" stroke="#71717a" fontSize={11} tickLine={false} />
                <YAxis stroke="#71717a" fontSize={11} tickFormatter={formatCurrency} tickLine={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#18181b', borderColor: '#27272a', borderRadius: '12px', color: '#fff', fontSize: '12px' }}
                  formatter={(value: any) => [`R$ ${Number(value).toFixed(2)}`, '']}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                <Bar dataKey="receitas" name="Entradas" fill="#10b981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="despesas" name="Saídas" fill="#f43f5e" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Gráfico 2: Despesas por Categoria (Donut Chart) */}
      <div className="glass-card p-4 flex flex-col justify-between">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-semibold text-white text-sm">Distribuição por Categoria</h3>
            <p className="text-xs text-gray-400">Para onde foi o dinheiro este mês</p>
          </div>
        </div>

        <div className="h-60 w-full flex items-center justify-center">
          {pieData.length === 0 ? (
            <div className="text-xs text-gray-500">Nenhuma despesa no período.</div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={80}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {pieData.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ backgroundColor: '#18181b', borderColor: '#27272a', borderRadius: '12px', color: '#fff', fontSize: '12px' }}
                  formatter={(value: any) => [`R$ ${Number(value).toFixed(2)}`, '']}
                />
                <Legend
                  layout="horizontal"
                  verticalAlign="bottom"
                  align="center"
                  wrapperStyle={{ fontSize: '10px', maxHeight: '50px', overflowY: 'auto' }}
                />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  )
}
