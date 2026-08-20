/**
 * Serviço de Integração com o Dataset de Exercícios Fitness (hasaneyldrm/exercises-dataset)
 * Fornece banco de dados de exercícios com busca, filtros por grupo muscular, equipamentos e instruções passo a passo.
 */

export interface ExerciseDatasetItem {
  id: string
  name: string
  name_pt: string
  category: string
  body_part: string
  equipment: string
  equipment_pt: string
  target_muscle: string
  target_muscle_pt: string
  secondary_muscles: string[]
  instruction_steps_pt: string[]
  instruction_steps_en?: string[]
}

export const MUSCLE_GROUPS_FILTER = [
  { id: 'todos', label: 'Todos os Músculos', icon: '⚡' },
  { id: 'peito', label: 'Peito', match: ['chest', 'peitoral', 'pectorals'], icon: '🛡️' },
  { id: 'costas', label: 'Costas', match: ['back', 'lats', 'upper back', 'traps'], icon: '🦅' },
  { id: 'ombros', label: 'Ombros / Deltoides', match: ['shoulders', 'delts'], icon: '🔥' },
  { id: 'biceps', label: 'Bíceps', match: ['biceps', 'arms', 'upper arms'], icon: '💪' },
  { id: 'triceps', label: 'Tríceps', match: ['triceps'], icon: '🎯' },
  { id: 'pernas', label: 'Pernas & Quadríceps', match: ['upper legs', 'quads', 'quadriceps', 'glutes', 'hamstrings', 'legs'], icon: '🦵' },
  { id: 'panturrilha', label: 'Panturrilhas', match: ['calves', 'lower legs'], icon: '🦶' },
  { id: 'abdomen', label: 'Abdômen & Core', match: ['waist', 'abs', 'core'], icon: '🍫' },
  { id: 'cardio', label: 'Cardio', match: ['cardio'], icon: '❤️' }
]

export const EQUIPMENT_FILTER = [
  { id: 'todos', label: 'Todos Equipamentos' },
  { id: 'halteres', label: 'Halteres (Dumbbell)' },
  { id: 'barra', label: 'Barra (Barbell)' },
  { id: 'maquina', label: 'Máquinas & Cabos' },
  { id: 'corpo', label: 'Peso do Corpo' },
  { id: 'elastico', label: 'Elásticos / Bandas' },
  { id: 'kettlebell', label: 'Kettlebell' }
]

// Dataset curado de alta performance com os exercícios mais populares do repositório hasaneyldrm/exercises-dataset
export const EXERCISES_DATABASE: ExerciseDatasetItem[] = [
  // PEITO (CHEST)
  {
    id: 'ex_001',
    name: 'Barbell Bench Press',
    name_pt: 'Supino Reto com Barra',
    category: 'chest',
    body_part: 'chest',
    equipment: 'barbell',
    equipment_pt: 'Barra',
    target_muscle: 'pectorals',
    target_muscle_pt: 'Peitoral Maior',
    secondary_muscles: ['triceps', 'anterior deltoids'],
    instruction_steps_pt: [
      'Deite-se no banco reto com os pés firmes no chão.',
      'Segure a barra com uma pegada ligeiramente mais larga que a largura dos ombros.',
      'Desça a barra de forma controlada até tocar a linha média do peito.',
      'Empurre a barra estendendo os braços sem hiperestender os cotovelos no topo.'
    ]
  },
  {
    id: 'ex_002',
    name: 'Incline Dumbbell Press',
    name_pt: 'Supino Inclinado com Halteres',
    category: 'chest',
    body_part: 'chest',
    equipment: 'dumbbell',
    equipment_pt: 'Halteres',
    target_muscle: 'upper pectorals',
    target_muscle_pt: 'Peitoral Superior (Clavicular)',
    secondary_muscles: ['anterior deltoids', 'triceps'],
    instruction_steps_pt: [
      'Ajuste o banco para uma inclinação entre 30 e 45 graus.',
      'Segure os halteres na altura do peito com as palmas voltadas para a frente.',
      'Empurre os halteres para cima até os braços ficarem estendidos.',
      'Desça controladamente sentindo o alongamento do peitoral superior.'
    ]
  },
  {
    id: 'ex_003',
    name: 'Cable Fly Crossover',
    name_pt: 'Crucifixo no Crossover (Cabos)',
    category: 'chest',
    body_part: 'chest',
    equipment: 'cable',
    equipment_pt: 'Cabos',
    target_muscle: 'pectorals',
    target_muscle_pt: 'Peitoral (Isolamento)',
    secondary_muscles: ['anterior deltoids'],
    instruction_steps_pt: [
      'Posicione as polias na altura média ou alta.',
      'Dê um passo à frente com o tronco levemente inclinado.',
      'Junte as mãos em arco à frente do peito, contraindo a musculatura no ponto máximo.',
      'Retorne lentamente mantendo os cotovelos levemente flexionados.'
    ]
  },
  {
    id: 'ex_004',
    name: 'Dips for Chest',
    name_pt: 'Paralelas com Foco em Peito',
    category: 'chest',
    body_part: 'chest',
    equipment: 'body weight',
    equipment_pt: 'Peso do Corpo',
    target_muscle: 'lower pectorals',
    target_muscle_pt: 'Peitoral Inferior',
    secondary_muscles: ['triceps', 'shoulders'],
    instruction_steps_pt: [
      'Segure nas barras paralelas e incline o tronco para a frente cerca de 30 graus.',
      'Flexione os cotovelos até que os braços formem um ângulo de 90 graus.',
      'Empurre para cima focando na contração do peitoral inferior.'
    ]
  },

  // COSTAS (BACK)
  {
    id: 'ex_005',
    name: 'Barbell Deadlift',
    name_pt: 'Levantamento Terra com Barra',
    category: 'back',
    body_part: 'back',
    equipment: 'barbell',
    equipment_pt: 'Barra',
    target_muscle: 'erector spinae',
    target_muscle_pt: 'Dorsais, Lombar e Cadeia Posterior',
    secondary_muscles: ['glutes', 'hamstrings', 'traps'],
    instruction_steps_pt: [
      'Fique em pé com os pés na largura do quadril e a barra sobre a metade dos pés.',
      'Flexione os joelhos e quadris mantendo a coluna neutra e firme.',
      'Segure a barra e levante-a estendendo quadris e joelhos simultaneamente.',
      'Finalize em pé ereto com os ombros encaixados e desça com controle.'
    ]
  },
  {
    id: 'ex_006',
    name: 'Lat Pulldown',
    name_pt: 'Puxada Frontal na Polia Alta',
    category: 'back',
    body_part: 'back',
    equipment: 'cable',
    equipment_pt: 'Máquinas & Cabos',
    target_muscle: 'latissimus dorsi',
    target_muscle_pt: 'Grande Dorsal (Asas)',
    secondary_muscles: ['biceps', 'rhomboids'],
    instruction_steps_pt: [
      'Sente-se no aparelho com as coxas firmes sob as almofadas.',
      'Segure a barra com uma pegada aberta pronada.',
      'Puxe a barra em direção à parte superior do peito puxando os cotovelos para baixo e para trás.',
      'Retorne estendendo totalmente os braços controlando o peso.'
    ]
  },
  {
    id: 'ex_007',
    name: 'Bent-Over Barbell Row',
    name_pt: 'Remada Curvada com Barra',
    category: 'back',
    body_part: 'back',
    equipment: 'barbell',
    equipment_pt: 'Barra',
    target_muscle: 'rhomboids',
    target_muscle_pt: 'Dorsal Médio e Romboides',
    secondary_muscles: ['biceps', 'posterior deltoids', 'traps'],
    instruction_steps_pt: [
      'Incline o tronco à frente a cerca de 45 graus com as costas retas.',
      'Puxe a barra em direção ao umbigo aproximando as escápulas.',
      'Segure 1 segundo no topo e abaixe lentamente.'
    ]
  },
  {
    id: 'ex_008',
    name: 'Seated Cable Row',
    name_pt: 'Remada Baixa Sentada no Triângulo',
    category: 'back',
    body_part: 'back',
    equipment: 'cable',
    equipment_pt: 'Máquinas & Cabos',
    target_muscle: 'latissimus dorsi',
    target_muscle_pt: 'Grande Dorsal e Meio das Costas',
    secondary_muscles: ['biceps', 'brachialis'],
    instruction_steps_pt: [
      'Sente-se com os pés apoiados e joelhos levemente destravados.',
      'Puxe o pegador em direção ao abdômen mantendo o tronco ereto.',
      'Aperte as escápulas no final do movimento e retorne alongando a dorsal.'
    ]
  },

  // OMBROS (SHOULDERS)
  {
    id: 'ex_009',
    name: 'Overhead Barbell Military Press',
    name_pt: 'Desenvolvimento Militar com Barra',
    category: 'shoulders',
    body_part: 'shoulders',
    equipment: 'barbell',
    equipment_pt: 'Barra',
    target_muscle: 'anterior deltoids',
    target_muscle_pt: 'Deltoide Anterior e Lateral',
    secondary_muscles: ['triceps', 'traps', 'core'],
    instruction_steps_pt: [
      'Fique em pé ou sentado com o abdômen contraído.',
      'Segure a barra na altura da clavícula e empurre verticalmente acima da cabeça.',
      'Estenda os braços bloqueando a postura e desça até o queixo/peito com controle.'
    ]
  },
  {
    id: 'ex_010',
    name: 'Dumbbell Lateral Raise',
    name_pt: 'Elevação Lateral com Halteres',
    category: 'shoulders',
    body_part: 'shoulders',
    equipment: 'dumbbell',
    equipment_pt: 'Halteres',
    target_muscle: 'lateral deltoids',
    target_muscle_pt: 'Deltoide Lateral (Ombro 3D)',
    secondary_muscles: ['traps'],
    instruction_steps_pt: [
      'Segure os halteres ao lado do corpo com os cotovelos levemente flexionados.',
      'Eleve os braços para os lados até a altura dos ombros.',
      'Evite balançar o tronco e desça em 2 segundos controlando a gravidade.'
    ]
  },
  {
    id: 'ex_011',
    name: 'Face Pull with Rope',
    name_pt: 'Face Pull na Polia com Corda',
    category: 'shoulders',
    body_part: 'shoulders',
    equipment: 'cable',
    equipment_pt: 'Máquinas & Cabos',
    target_muscle: 'rear deltoids',
    target_muscle_pt: 'Deltoide Posterior e Manguito Rotador',
    secondary_muscles: ['rhomboids', 'traps'],
    instruction_steps_pt: [
      'Ajuste a polia na altura dos olhos com a corda.',
      'Puxe a corda em direção aos olhos separando as mãos e rotacionando os punhos para trás.',
      'Excelente exercício para postura e saúde articular dos ombros.'
    ]
  },

  // BRAÇOS (BÍCEPS & TRÍCEPS)
  {
    id: 'ex_012',
    name: 'Barbell Biceps Curl',
    name_pt: 'Rosca Direta com Barra W / Reta',
    category: 'biceps',
    body_part: 'upper arms',
    equipment: 'barbell',
    equipment_pt: 'Barra',
    target_muscle: 'biceps brachii',
    target_muscle_pt: 'Bíceps Braquial',
    secondary_muscles: ['brachialis', 'forearms'],
    instruction_steps_pt: [
      'Fique em pé com os cotovelos colados às laterais do tronco.',
      'Flexione os braços levantando a barra sem movimentar os cotovelos para a frente.',
      'Contraia o bíceps no topo e desça controladamente.'
    ]
  },
  {
    id: 'ex_013',
    name: 'Dumbbell Incline Biceps Curl',
    name_pt: 'Rosca no Banco Inclinado com Halteres',
    category: 'biceps',
    body_part: 'upper arms',
    equipment: 'dumbbell',
    equipment_pt: 'Halteres',
    target_muscle: 'long head biceps',
    target_muscle_pt: 'Cabeça Longa do Bíceps (Pico)',
    secondary_muscles: ['brachialis'],
    instruction_steps_pt: [
      'Sente-se em um banco inclinado a 45-60 graus.',
      'Deixe os braços caírem perpendicularmente ao chão para alongar a cabeça longa.',
      'Flexione os halteres supinando os punhos no topo.'
    ]
  },
  {
    id: 'ex_014',
    name: 'Triceps Rope Pushdown',
    name_pt: 'Tríceps Corda na Polia Alta',
    category: 'triceps',
    body_part: 'upper arms',
    equipment: 'cable',
    equipment_pt: 'Máquinas & Cabos',
    target_muscle: 'triceps brachii',
    target_muscle_pt: 'Tríceps (Cabeça Lateral)',
    secondary_muscles: ['forearms'],
    instruction_steps_pt: [
      'Segure a corda na polia alta com cotovelos colados às costelas.',
      'Empurre a corda para baixo abrindo as pontas no final do movimento.',
      'Sinta a contração máxima do tríceps antes de subir até 90 graus.'
    ]
  },
  {
    id: 'ex_015',
    name: 'Skull Crusher (Triceps Testa)',
    name_pt: 'Tríceps Testa com Barra W ou Halteres',
    category: 'triceps',
    body_part: 'upper arms',
    equipment: 'barbell',
    equipment_pt: 'Barra',
    target_muscle: 'triceps long head',
    target_muscle_pt: 'Tríceps (Cabeça Longa)',
    secondary_muscles: ['triceps lateral head'],
    instruction_steps_pt: [
      'Deite-se no banco reto segurando a barra com os braços estendidos.',
      'Flexione apenas os cotovelos descendo a barra em direção à testa/topo da cabeça.',
      'Empurre estendendo os cotovelos sem abrir os braços para fora.'
    ]
  },

  // PERNAS (LEGS & GLUTES)
  {
    id: 'ex_016',
    name: 'Barbell Back Squat',
    name_pt: 'Agachamento Livre com Barra',
    category: 'pernas',
    body_part: 'upper legs',
    equipment: 'barbell',
    equipment_pt: 'Barra',
    target_muscle: 'quadriceps',
    target_muscle_pt: 'Quadríceps e Glúteos',
    secondary_muscles: ['hamstrings', 'adductors', 'calves', 'core'],
    instruction_steps_pt: [
      'Apoie a barra sobre os trapézios com os pés um pouco mais largos que os ombros.',
      'Desça empurrando o quadril para trás e joelhos para fora até quebrar o paralelo de 90 graus.',
      'Empurre o chão com os calcanhares para retornar à posição inicial.'
    ]
  },
  {
    id: 'ex_017',
    name: 'Leg Press 45',
    name_pt: 'Leg Press 45 Graus',
    category: 'pernas',
    body_part: 'upper legs',
    equipment: 'machine',
    equipment_pt: 'Máquinas & Cabos',
    target_muscle: 'quadriceps',
    target_muscle_pt: 'Quadríceps e Glúteo Maior',
    secondary_muscles: ['hamstrings', 'calves'],
    instruction_steps_pt: [
      'Posicione as costas bem apoiadas e pés na largura dos ombros na plataforma.',
      'Destrave o aparelho e desça a plataforma de forma profunda sem descolar a lombar do encosto.',
      'Empurre sem travar os joelhos no topo do movimento.'
    ]
  },
  {
    id: 'ex_018',
    name: 'Romanian Deadlift (Stiff)',
    name_pt: 'Stiff / RDL com Halteres ou Barra',
    category: 'pernas',
    body_part: 'upper legs',
    equipment: 'dumbbell',
    equipment_pt: 'Halteres',
    target_muscle: 'hamstrings',
    target_muscle_pt: 'Posterior de Coxa (Isquiotibiais) e Glúteos',
    secondary_muscles: ['lower back', 'glutes'],
    instruction_steps_pt: [
      'Fique em pé com os joelhos semiflexionados (não bloqueados).',
      'Empurre o quadril para trás como se fosse fechar uma porta com o glúteo.',
      'Desça os pesos rentes à perna até sentir o alongamento máximo do posterior.',
      'Suba contraindo os glúteos e estendendo o quadril.'
    ]
  },
  {
    id: 'ex_019',
    name: 'Leg Extension',
    name_pt: 'Cadeira Extensora',
    category: 'pernas',
    body_part: 'upper legs',
    equipment: 'machine',
    equipment_pt: 'Máquinas & Cabos',
    target_muscle: 'quadriceps',
    target_muscle_pt: 'Quadríceps (Reto Femoral)',
    secondary_muscles: [],
    instruction_steps_pt: [
      'Ajuste o encosto de modo que o joelho fique alinhado com o eixo da máquina.',
      'Estenda os joelhos até a contração completa no topo e segure 1 segundo.',
      'Desça lentamente controlando o retorno.'
    ]
  },
  {
    id: 'ex_020',
    name: 'Seated or Standing Calf Raise',
    name_pt: 'Gêmeos / Panturrilha em Pé ou Sentado',
    category: 'panturrilha',
    body_part: 'lower legs',
    equipment: 'machine',
    equipment_pt: 'Máquinas & Cabos',
    target_muscle: 'gastrocnemius',
    target_muscle_pt: 'Gastrocnêmio e Sóleo',
    secondary_muscles: [],
    instruction_steps_pt: [
      'Apoie a ponta dos pés na borda da plataforma.',
      'Desça o calcanhar o máximo possível para alongar a panturrilha.',
      'Empurre com a ponta dos pés até a extensão máxima e contraia por 1 segundo.'
    ]
  },

  // ABDÔMEN & CORE (ABS)
  {
    id: 'ex_021',
    name: 'Hanging Leg Raise',
    name_pt: 'Elevação de Pernas na Barra Fixa',
    category: 'abdomen',
    body_part: 'waist',
    equipment: 'body weight',
    equipment_pt: 'Peso do Corpo',
    target_muscle: 'rectus abdominis',
    target_muscle_pt: 'Abdômen Infra e Core',
    secondary_muscles: ['hip flexors'],
    instruction_steps_pt: [
      'Segure-se na barra fixa com os braços estendidos.',
      'Eleve as pernas retas ou joelhos flexionados até a altura da cintura ou peito.',
      'Evite o balanço do corpo e desça com controle total.'
    ]
  },
  {
    id: 'ex_022',
    name: 'Cable Crunch (Abdominal na Polia)',
    name_pt: 'Abdominal Crunch na Polia com Corda',
    category: 'abdomen',
    body_part: 'waist',
    equipment: 'cable',
    equipment_pt: 'Máquinas & Cabos',
    target_muscle: 'rectus abdominis',
    target_muscle_pt: 'Abdômen Supra e Médio',
    secondary_muscles: ['obliques'],
    instruction_steps_pt: [
      'Ajoelhe-se em frente à polia alta segurando a corda ao lado das têmporas.',
      'Curte o tronco levando os cotovelos em direção aos joelhos.',
      'Mantenha o quadril fixo e sinta a contração abdominal direta.'
    ]
  },
  {
    id: 'ex_023',
    name: 'Plank',
    name_pt: 'Prancha Isométrica no Solo',
    category: 'abdomen',
    body_part: 'waist',
    equipment: 'body weight',
    equipment_pt: 'Peso do Corpo',
    target_muscle: 'transverse abdominis',
    target_muscle_pt: 'Transverso do Abdômen e Core Profundo',
    secondary_muscles: ['glutes', 'shoulders'],
    instruction_steps_pt: [
      'Apoie os antebraços e pontas dos pés no chão.',
      'Mantenha o corpo em linha reta da cabeça aos calcanhares sem deixar o quadril cair.',
      'Mantenha o abdômen e glúteos firmemente contraídos durante o tempo determinado.'
    ]
  }
]

export const exerciseDatasetService = {
  getExercises(search = '', muscleGroup = 'todos', equipment = 'todos'): ExerciseDatasetItem[] {
    let list = [...EXERCISES_DATABASE]

    if (muscleGroup && muscleGroup !== 'todos') {
      const filterConfig = MUSCLE_GROUPS_FILTER.find(m => m.id === muscleGroup)
      if (filterConfig && filterConfig.match) {
        list = list.filter(item => {
          const itemText = `${item.category} ${item.body_part} ${item.target_muscle} ${item.target_muscle_pt}`.toLowerCase()
          return filterConfig.match.some(m => itemText.includes(m))
        })
      }
    }

    if (equipment && equipment !== 'todos') {
      if (equipment === 'halteres') list = list.filter(i => i.equipment.includes('dumbbell') || i.equipment_pt.includes('Halter'))
      else if (equipment === 'barra') list = list.filter(i => i.equipment.includes('barbell') || i.equipment_pt.includes('Barra'))
      else if (equipment === 'maquina') list = list.filter(i => i.equipment.includes('cable') || i.equipment.includes('machine') || i.equipment_pt.includes('Máquina'))
      else if (equipment === 'corpo') list = list.filter(i => i.equipment.includes('body weight') || i.equipment_pt.includes('Corpo'))
    }

    if (search.trim()) {
      const q = search.toLowerCase()
      list = list.filter(i =>
        i.name.toLowerCase().includes(q) ||
        i.name_pt.toLowerCase().includes(q) ||
        i.target_muscle_pt.toLowerCase().includes(q) ||
        i.equipment_pt.toLowerCase().includes(q)
      )
    }

    return list
  },

  getExerciseById(id: string): ExerciseDatasetItem | undefined {
    return EXERCISES_DATABASE.find(e => e.id === id)
  }
}
