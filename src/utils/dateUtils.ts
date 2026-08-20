import { format, parseISO } from 'date-fns'
import { ptBR } from 'date-fns/locale'

/**
 * Formata com segurança strings de data (ex: '2026-08-20') evitando o recuo de 1 dia pelo fuso horário UTC.
 */
export function formatDateSafe(
  dateStr?: string | null,
  formatPattern: string = 'dd/MM/yyyy'
): string {
  if (!dateStr) return ''
  try {
    const safeStr = dateStr.includes('T') ? dateStr : `${dateStr}T00:00:00`
    return format(new Date(safeStr), formatPattern, { locale: ptBR })
  } catch {
    return dateStr
  }
}

/**
 * Retorna a data de hoje no formato YYYY-MM-DD em horário local (evita bug de virar o dia antes da meia-noite local)
 */
export function getTodayDateString(): string {
  const d = new Date()
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}
