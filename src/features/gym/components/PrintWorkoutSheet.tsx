import type { WorkoutPlan, GymExercise } from '../../../services/gymService'
import { formatDateSafe, getTodayDateString } from '../../../utils/dateUtils'

interface PrintWorkoutSheetProps {
  plan: WorkoutPlan & { gym_exercises?: GymExercise[] }
}

export function PrintWorkoutSheet({ plan }: PrintWorkoutSheetProps) {
  const exercises = plan.gym_exercises || []

  return (
    <div className="print-only p-8 text-black bg-white space-y-6">
      {/* Header Impresso */}
      <div className="border-b-2 border-black pb-4 flex justify-between items-end">
        <div>
          <span className="text-xs uppercase tracking-widest font-bold text-gray-600 block">
            LifeOS • Ficha de Treino & Musculação
          </span>
          <h1 className="text-2xl font-black text-black">{plan.nome}</h1>
          <p className="text-xs text-gray-600">
            {plan.dia_semana ? `Dia: ${plan.dia_semana}` : 'Rotina Personalizada'}
            {plan.descricao ? ` • ${plan.descricao}` : ''}
          </p>
        </div>
        <div className="text-right text-xs text-gray-500">
          <span>Data de Emissão: {formatDateSafe(getTodayDateString(), 'dd/MM/yyyy')}</span>
        </div>
      </div>

      {/* Tabela de Exercícios com Checkbox de Séries para Anotação Física */}
      <table className="w-full border-collapse border border-gray-300 text-xs">
        <thead>
          <tr className="bg-gray-100 border-b border-gray-300 text-gray-700">
            <th className="p-2.5 text-left border-r border-gray-300 w-8">#</th>
            <th className="p-2.5 text-left border-r border-gray-300">Exercício</th>
            <th className="p-2.5 text-left border-r border-gray-300">Grupo Muscular</th>
            <th className="p-2.5 text-center border-r border-gray-300 w-16">Séries</th>
            <th className="p-2.5 text-center border-r border-gray-300 w-20">Reps</th>
            <th className="p-2.5 text-center border-r border-gray-300 w-20">Carga Alvo</th>
            <th className="p-2.5 text-center border-r border-gray-300 w-20">Descanso</th>
            <th className="p-2.5 text-center w-48">Registro de Séries (Feito / Carga)</th>
          </tr>
        </thead>
        <tbody>
          {exercises.map((ex, idx) => (
            <tr key={ex.id || idx} className="border-b border-gray-200">
              <td className="p-2.5 font-bold border-r border-gray-200 text-center">{idx + 1}</td>
              <td className="p-2.5 font-bold border-r border-gray-200 text-black">
                {ex.nome}
                {ex.observacoes && <span className="block text-[10px] text-gray-500 font-normal italic">{ex.observacoes}</span>}
              </td>
              <td className="p-2.5 border-r border-gray-200 text-gray-600">{ex.grupo_muscular}</td>
              <td className="p-2.5 border-r border-gray-200 text-center font-semibold">{ex.series || 4}</td>
              <td className="p-2.5 border-r border-gray-200 text-center">{ex.repeticoes || '10-12'}</td>
              <td className="p-2.5 border-r border-gray-200 text-center font-semibold">{ex.carga_padrao ? `${ex.carga_padrao} kg` : '-'}</td>
              <td className="p-2.5 border-r border-gray-200 text-center">{ex.descanso_segundos || 60}s</td>
              <td className="p-2 text-center">
                <div className="flex justify-center gap-1.5">
                  {Array.from({ length: ex.series || 4 }).map((_, sIdx) => (
                    <div key={sIdx} className="w-8 h-8 border border-gray-400 rounded flex flex-col items-center justify-center text-[9px] text-gray-400">
                      <span>S{sIdx + 1}</span>
                      <span className="text-[7px]">___kg</span>
                    </div>
                  ))}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Espaço para Anotações do Atleta */}
      <div className="border border-gray-300 p-4 rounded bg-gray-50 text-xs space-y-2">
        <span className="font-bold text-gray-700 block">Anotações do Treino / Ajustes de Carga:</span>
        <div className="h-16 border-b border-dashed border-gray-300" />
      </div>
    </div>
  )
}
