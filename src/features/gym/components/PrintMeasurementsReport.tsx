import type { BodyMeasurement } from '../../../services/gymService'
import { formatDateSafe, getTodayDateString } from '../../../utils/dateUtils'

interface PrintMeasurementsReportProps {
  measurements: BodyMeasurement[]
}

export function PrintMeasurementsReport({ measurements }: PrintMeasurementsReportProps) {
  const sorted = [...measurements].sort((a, b) => b.data.localeCompare(a.data))
  const latest = sorted[0]
  const oldest = sorted[sorted.length - 1]
  const weightDiff = latest && oldest ? (latest.peso - oldest.peso).toFixed(1) : null

  return (
    <div className="print-only p-8 text-black bg-white space-y-6">
      {/* Header Impresso */}
      <div className="border-b-2 border-black pb-4 flex justify-between items-end">
        <div>
          <span className="text-xs uppercase tracking-widest font-bold text-gray-600 block">
            LifeOS • Relatório de Evolução Física & Antropometria
          </span>
          <h1 className="text-2xl font-black text-black">Histórico de Medidas & Peso</h1>
          <p className="text-xs text-gray-600">
            Acompanhamento de composição corporal e circunferências
          </p>
        </div>
        <div className="text-right text-xs text-gray-500">
          <span>Data de Emissão: {formatDateSafe(getTodayDateString(), 'dd/MM/yyyy')}</span>
        </div>
      </div>

      {/* Resumo de Destaques */}
      {latest && (
        <div className="grid grid-cols-3 gap-3 p-3 bg-gray-100 rounded border border-gray-300 text-xs">
          <div>
            <span className="text-gray-500 block">Peso Atual:</span>
            <span className="text-base font-black text-black">{latest.peso} kg</span>
          </div>
          <div>
            <span className="text-gray-500 block">Gordura Corporal Atual:</span>
            <span className="text-base font-black text-black">{latest.gordura_percentual ? `${latest.gordura_percentual}% BF` : 'Não informada'}</span>
          </div>
          <div>
            <span className="text-gray-500 block">Variação Total:</span>
            <span className="text-base font-black text-black">{weightDiff ? `${Number(weightDiff) > 0 ? '+' : ''}${weightDiff} kg` : '-'}</span>
          </div>
        </div>
      )}

      {/* Tabela de Medidas */}
      <table className="w-full border-collapse border border-gray-300 text-xs">
        <thead>
          <tr className="bg-gray-100 border-b border-gray-300 text-gray-700">
            <th className="p-2 text-left border-r border-gray-300">Data</th>
            <th className="p-2 text-center border-r border-gray-300">Peso</th>
            <th className="p-2 text-center border-r border-gray-300">% BF</th>
            <th className="p-2 text-center border-r border-gray-300">Braço D.</th>
            <th className="p-2 text-center border-r border-gray-300">Braço E.</th>
            <th className="p-2 text-center border-r border-gray-300">Tórax</th>
            <th className="p-2 text-center border-r border-gray-300">Cintura</th>
            <th className="p-2 text-center border-r border-gray-300">Coxa D.</th>
            <th className="p-2 text-center border-r border-gray-300">Coxa E.</th>
            <th className="p-2 text-left">Observações</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((m, idx) => (
            <tr key={m.id || idx} className="border-b border-gray-200">
              <td className="p-2 font-bold border-r border-gray-200">{formatDateSafe(m.data, 'dd/MM/yyyy')}</td>
              <td className="p-2 text-center font-bold border-r border-gray-200">{m.peso} kg</td>
              <td className="p-2 text-center border-r border-gray-200">{m.gordura_percentual ? `${m.gordura_percentual}%` : '-'}</td>
              <td className="p-2 text-center border-r border-gray-200">{m.braco_direito ? `${m.braco_direito} cm` : '-'}</td>
              <td className="p-2 text-center border-r border-gray-200">{m.braco_esquerdo ? `${m.braco_esquerdo} cm` : '-'}</td>
              <td className="p-2 text-center border-r border-gray-200">{m.peitoral ? `${m.peitoral} cm` : '-'}</td>
              <td className="p-2 text-center border-r border-gray-200">{m.cintura ? `${m.cintura} cm` : '-'}</td>
              <td className="p-2 text-center border-r border-gray-200">{m.coxa_direita ? `${m.coxa_direita} cm` : '-'}</td>
              <td className="p-2 text-center border-r border-gray-200">{m.coxa_esquerda ? `${m.coxa_esquerda} cm` : '-'}</td>
              <td className="p-2 text-gray-600 italic text-[11px]">{m.observacoes || '-'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
