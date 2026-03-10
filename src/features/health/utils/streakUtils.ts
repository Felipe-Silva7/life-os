import type { HealthHabit } from '../../../services/healthService'

export function calculateStreak(history: HealthHabit[]) {
  if (!history || history.length === 0) return 0

  const today = new Date().toISOString().split('T')[0]
  
  // Ordena por data decrescente
  const sorted = [...history].sort((a, b) => new Date(b.data).getTime() - new Date(a.data).getTime())
  
  // Verifica se hoje foi completado (opcional para streak atual, mas geralmente streak conta se ontem foi feito e hoje ainda pode ser)
  // Vamos contar dias consecutivos onde TODOS os hábitos foram true.
  // Ou pelo menos UM hábito? O prompt diz "Boolean para cada hábito".
  // Vamos considerar streak se pelo menos UM hábito foi feito? Ou todos?
  // Geralmente "Hábito" é singular. Mas aqui são 3.
  // Vou considerar streak se TODOS os 3 forem true (creatina, treino, pedal).
  // Ou melhor, streak individual? O prompt diz "Current Streak, Best Streak" genérico.
  // Vou assumir streak global de "Dia Produtivo" (qualquer hábito feito ou todos? Vou assumir todos para ser hard core bio-hacking).
  
  // Melhor: Streak se (creatina AND treino). Pedal é opcional?
  // Vou contar se pelo menos 1 hábito foi feito no dia para manter a motivação.
  
  let currentStreak = 0
  
  // Verifica se hoje tem registro
  const todayRecord = sorted.find(h => h.data === today)
  if (todayRecord && (todayRecord.creatina || todayRecord.treino || todayRecord.pedal)) {
    currentStreak++
  } else {
    // Se não tem hoje, verifica ontem
    // Se hoje não fez nada, streak ainda pode ser válido se ontem fez?
    // Sim, streak só quebra se passar o dia todo sem fazer.
    // Mas se estou vendo agora e não fiz, streak é X (de ontem).
  }

  // Lógica simplificada: Percorrer dias para trás a partir de ontem (ou hoje se feito).
  // Vou iterar dia a dia para trás.
  
  for (let i = 0; i < 365; i++) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    const dateStr = d.toISOString().split('T')[0]
    
    if (i === 0) {
      // Hoje: se feito, conta. Se não, ignora e continua (streak não quebrou ainda se for hoje).
      const record = sorted.find(h => h.data === dateStr)
      if (record && (record.creatina || record.treino || record.pedal)) {
        // Fez hoje
        if (currentStreak === 0) currentStreak = 1
      }
      continue
    }
    
    const record = sorted.find(h => h.data === dateStr)
    if (record && (record.creatina || record.treino || record.pedal)) {
      if (i === 1 && currentStreak === 0) currentStreak = 1 // Começou ontem e hoje nada ainda
      else currentStreak++
    } else {
      // Quebrou streak (exceto se for hoje e não fez nada, mas já tratei no continue do i=0)
      // Se i=1 (ontem) e não fez, streak é 0.
      if (i === 1 && currentStreak === 0) return 0
      break
    }
  }

  return currentStreak
}
