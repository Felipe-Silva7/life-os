/**
 * Serviço de Integração com o Dataset de Exercícios Fitness (hasaneyldrm/exercises-dataset)
 * Fornece banco de dados de exercícios com GIFs animados oficiais, thumbnails, busca, filtros e instruções passo a passo.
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
  image_url: string
  gif_url: string
}

export const MUSCLE_GROUPS_FILTER = [
  { id: 'todos', label: 'Todos os Músculos', icon: '⚡' },
  { id: 'peito', label: 'Peito', match: ['chest', 'peitoral', 'pectorals', 'peito'], icon: '🛡️' },
  { id: 'costas', label: 'Costas', match: ['back', 'lats', 'upper back', 'traps', 'costas'], icon: '🦅' },
  { id: 'ombros', label: 'Ombros / Deltoides', match: ['shoulders', 'delts', 'ombros'], icon: '🔥' },
  { id: 'biceps', label: 'Bíceps', match: ['biceps', 'arms', 'upper arms'], icon: '💪' },
  { id: 'triceps', label: 'Tríceps', match: ['triceps'], icon: '🎯' },
  { id: 'pernas', label: 'Pernas & Quadríceps', match: ['upper legs', 'quads', 'quadriceps', 'glutes', 'hamstrings', 'legs', 'pernas'], icon: '🦵' },
  { id: 'panturrilha', label: 'Panturrilhas', match: ['calves', 'lower legs', 'panturrilha'], icon: '🦶' },
  { id: 'abdomen', label: 'Abdômen & Core', match: ['waist', 'abs', 'core', 'abdomen'], icon: '🍫' },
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

const CDN_BASE = 'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/'

// Dataset oficial com GIFs animados e ilustrações biomecânicas do repositório hasaneyldrm/exercises-dataset
export const EXERCISES_DATABASE: ExerciseDatasetItem[] = [
  // PEITO (CHEST)
  {
    id: '0025',
    name: 'barbell bench press',
    name_pt: 'Supino Reto com Barra',
    category: 'peito',
    body_part: 'chest',
    equipment: 'barbell',
    equipment_pt: 'Barra',
    target_muscle: 'pectorals',
    target_muscle_pt: 'Peitoral Maior',
    secondary_muscles: ['triceps', 'anterior deltoids'],
    image_url: `${CDN_BASE}images/0025-EIeI8Vf.jpg`,
    gif_url: `${CDN_BASE}videos/0025-EIeI8Vf.gif`,
    instruction_steps_pt: [
      'Deite-se no banco reto com os pés firmes no chão e escápulas aduzidas.',
      'Segure a barra com uma pegada um pouco mais larga que os ombros.',
      'Desça a barra de forma controlada até tocar suavemente o meio do peitoral.',
      'Empurre estendendo os braços com força sem hiperestender os cotovelos no topo.'
    ]
  },
  {
    id: '0047',
    name: 'barbell incline bench press',
    name_pt: 'Supino Inclinado com Barra',
    category: 'peito',
    body_part: 'chest',
    equipment: 'barbell',
    equipment_pt: 'Barra',
    target_muscle: 'upper pectorals',
    target_muscle_pt: 'Peitoral Superior (Clavicular)',
    secondary_muscles: ['anterior deltoids', 'triceps'],
    image_url: `${CDN_BASE}images/0047-3TZduzM.jpg`,
    gif_url: `${CDN_BASE}videos/0047-3TZduzM.gif`,
    instruction_steps_pt: [
      'Ajuste o banco em uma inclinação entre 30 e 45 graus.',
      'Segure a barra com pegada pronada na largura dos ombros.',
      'Desça a barra até a linha superior do peito com os cotovelos a 45 graus.',
      'Empurre estendendo os braços e contraindo o peitoral superior no topo.'
    ]
  },
  {
    id: '0153',
    name: 'cable cross-over',
    name_pt: 'Crucifixo no Crossover (Polia)',
    category: 'peito',
    body_part: 'chest',
    equipment: 'cable',
    equipment_pt: 'Cabos & Polia',
    target_muscle: 'pectorals',
    target_muscle_pt: 'Peitoral (Isolamento)',
    secondary_muscles: ['anterior deltoids'],
    image_url: `${CDN_BASE}images/0153-OQ1otBN.jpg`,
    gif_url: `${CDN_BASE}videos/0153-OQ1otBN.gif`,
    instruction_steps_pt: [
      'Posicione as polias na altura dos ombros ou mais altas.',
      'Dê um passo à frente com o tronco levemente inclinado.',
      'Junte os pegadores em arco à frente do peito, apertando o peitoral por 1 segundo.',
      'Retorne lentamente mantendo os cotovelos levemente semiflexionados.'
    ]
  },
  {
    id: '3287',
    name: 'chest dips',
    name_pt: 'Paralelas com Foco em Peito',
    category: 'peito',
    body_part: 'chest',
    equipment: 'body weight',
    equipment_pt: 'Peso do Corpo',
    target_muscle: 'lower pectorals',
    target_muscle_pt: 'Peitoral Inferior',
    secondary_muscles: ['triceps', 'shoulders'],
    image_url: `${CDN_BASE}images/3287-LkoAWAE.jpg`,
    gif_url: `${CDN_BASE}videos/3287-LkoAWAE.gif`,
    instruction_steps_pt: [
      'Segure nas barras paralelas e incline o tronco para a frente a 30 graus.',
      'Flexione os cotovelos até os braços formarem 90 graus.',
      'Empurre para cima com foco na contração do peitoral inferior.'
    ]
  },

  // COSTAS (BACK)
  {
    id: '0032',
    name: 'barbell deadlift',
    name_pt: 'Levantamento Terra com Barra',
    category: 'costas',
    body_part: 'back',
    equipment: 'barbell',
    equipment_pt: 'Barra',
    target_muscle: 'erector spinae',
    target_muscle_pt: 'Dorsais, Lombar e Glúteos',
    secondary_muscles: ['glutes', 'hamstrings', 'traps'],
    image_url: `${CDN_BASE}images/0032-p0Fj0dZ.jpg`,
    gif_url: `${CDN_BASE}videos/0032-p0Fj0dZ.gif`,
    instruction_steps_pt: [
      'Fique em pé com os pés na largura do quadril e a barra sobre o meio dos pés.',
      'Flexione quadris e joelhos com coluna alinhada e peito estufado.',
      'Suba puxando a barra rente às canelas até ficar ereto.',
      'Desça empurrando o quadril para trás com total controle postural.'
    ]
  },
  {
    id: '2330',
    name: 'cable lat pulldown',
    name_pt: 'Puxada Frontal na Polia Alta',
    category: 'costas',
    body_part: 'back',
    equipment: 'cable',
    equipment_pt: 'Máquinas & Cabos',
    target_muscle: 'latissimus dorsi',
    target_muscle_pt: 'Grande Dorsal (Asas)',
    secondary_muscles: ['biceps', 'rhomboids'],
    image_url: `${CDN_BASE}images/2330-LEprlgG.jpg`,
    gif_url: `${CDN_BASE}videos/2330-LEprlgG.gif`,
    instruction_steps_pt: [
      'Sente-se com as coxas firmes sob o apoio da máquina.',
      'Segure a barra com pegada aberta pronada.',
      'Puxe a barra em direção à clavícula puxando os cotovelos para baixo e para trás.',
      'Suba lentamente sentindo o alongamento completo das dorsais.'
    ]
  },
  {
    id: '0027',
    name: 'barbell bent over row',
    name_pt: 'Remada Curvada com Barra',
    category: 'costas',
    body_part: 'back',
    equipment: 'barbell',
    equipment_pt: 'Barra',
    target_muscle: 'rhomboids',
    target_muscle_pt: 'Dorsal Médio e Romboides',
    secondary_muscles: ['biceps', 'posterior deltoids', 'traps'],
    image_url: `${CDN_BASE}images/0027-vYg7k2v.jpg`,
    gif_url: `${CDN_BASE}videos/0027-vYg7k2v.gif`,
    instruction_steps_pt: [
      'Incline o tronco a 45 graus mantendo a coluna 100% reta.',
      'Puxe a barra em direção ao umbigo aproximando as escápulas.',
      'Segure a contração por 1 segundo e desça com controle.'
    ]
  },
  {
    id: '0180',
    name: 'cable low seated row',
    name_pt: 'Remada Baixa Sentada (Triângulo)',
    category: 'costas',
    body_part: 'back',
    equipment: 'cable',
    equipment_pt: 'Máquinas & Cabos',
    target_muscle: 'latissimus dorsi',
    target_muscle_pt: 'Grande Dorsal e Meio das Costas',
    secondary_muscles: ['biceps', 'brachialis'],
    image_url: `${CDN_BASE}images/0180-hvV79Si.jpg`,
    gif_url: `${CDN_BASE}videos/0180-hvV79Si.gif`,
    instruction_steps_pt: [
      'Sente-se com os pés apoiados e joelhos ligeiramente destravados.',
      'Puxe o pegador em direção ao abdômen mantendo o peito aberto.',
      'Aperte as costas no ponto final e retorne alongando.'
    ]
  },

  // OMBROS (SHOULDERS)
  {
    id: '1456',
    name: 'barbell standing military press',
    name_pt: 'Desenvolvimento Militar com Barra',
    category: 'ombros',
    body_part: 'shoulders',
    equipment: 'barbell',
    equipment_pt: 'Barra',
    target_muscle: 'anterior deltoids',
    target_muscle_pt: 'Deltoide Anterior e Lateral',
    secondary_muscles: ['triceps', 'traps', 'core'],
    image_url: `${CDN_BASE}images/1456-wdRZISl.jpg`,
    gif_url: `${CDN_BASE}videos/1456-wdRZISl.gif`,
    instruction_steps_pt: [
      'Fique em pé com abdômen e glúteos contraídos para proteger a lombar.',
      'Segure a barra na altura dos ombros e empurre verticalmente acima da cabeça.',
      'Estenda os braços bloqueando a postura e desça até a altura do queixo.'
    ]
  },
  {
    id: '0178',
    name: 'cable lateral raise',
    name_pt: 'Elevação Lateral na Polia / Halteres',
    category: 'ombros',
    body_part: 'shoulders',
    equipment: 'cable',
    equipment_pt: 'Cabos & Polia',
    target_muscle: 'lateral deltoids',
    target_muscle_pt: 'Deltoide Lateral (Ombro 3D)',
    secondary_muscles: ['traps'],
    image_url: `${CDN_BASE}images/0178-goJ6ezq.jpg`,
    gif_url: `${CDN_BASE}videos/0178-goJ6ezq.gif`,
    instruction_steps_pt: [
      'Segure o cabo ou halteres ao lado do corpo com cotovelos levemente flexionados.',
      'Eleve o braço lateralmente até a linha dos ombros.',
      'Desça lentamente em 2 segundos sem balançar o corpo.'
    ]
  },

  // BÍCEPS & TRÍCEPS (ARMS)
  {
    id: '0285',
    name: 'dumbbell alternate biceps curl',
    name_pt: 'Rosca Alternada com Halteres',
    category: 'biceps',
    body_part: 'upper arms',
    equipment: 'dumbbell',
    equipment_pt: 'Halteres',
    target_muscle: 'biceps brachii',
    target_muscle_pt: 'Bíceps Braquial',
    secondary_muscles: ['brachialis', 'forearms'],
    image_url: `${CDN_BASE}images/0285-BU15nH4.jpg`,
    gif_url: `${CDN_BASE}videos/0285-BU15nH4.gif`,
    instruction_steps_pt: [
      'Segure um par de halteres com os braços estendidos ao lado do corpo.',
      'Flexione um braço girando a palma para cima até a altura do ombro.',
      'Contraia o bíceps no topo por 1 segundo e desça com controle.',
      'Alterne para o outro braço e repita o movimento.'
    ]
  },
  {
    id: '0023',
    name: 'barbell alternate biceps curl',
    name_pt: 'Rosca Direta com Barra',
    category: 'biceps',
    body_part: 'upper arms',
    equipment: 'barbell',
    equipment_pt: 'Barra',
    target_muscle: 'biceps brachii',
    target_muscle_pt: 'Bíceps Braquial',
    secondary_muscles: ['brachialis', 'forearms'],
    image_url: `${CDN_BASE}images/0023-Yza7XrQ.jpg`,
    gif_url: `${CDN_BASE}videos/0023-Yza7XrQ.gif`,
    instruction_steps_pt: [
      'Fique em pé ereto com os cotovelos colados às costelas.',
      'Flexione os braços levantando a barra sem projetar os cotovelos para frente.',
      'Aperte o bíceps no topo e desça controlando o peso.'
    ]
  },
  {
    id: '0201',
    name: 'cable pushdown',
    name_pt: 'Tríceps na Polia Alta com Barra / Corda',
    category: 'triceps',
    body_part: 'upper arms',
    equipment: 'cable',
    equipment_pt: 'Máquinas & Cabos',
    target_muscle: 'triceps brachii',
    target_muscle_pt: 'Tríceps (Cabeça Lateral)',
    secondary_muscles: ['forearms'],
    image_url: `${CDN_BASE}images/0201-3ZflifB.jpg`,
    gif_url: `${CDN_BASE}videos/0201-3ZflifB.gif`,
    instruction_steps_pt: [
      'Posicione os cotovelos firmes e fixos ao lado do corpo.',
      'Empurre o pegador para baixo estendendo totalmente os braços.',
      'Contraia o tríceps por 1 segundo antes de retornar a 90 graus.'
    ]
  },
  {
    id: '0060',
    name: 'barbell skull crusher',
    name_pt: 'Tríceps Testa (Skull Crusher)',
    category: 'triceps',
    body_part: 'upper arms',
    equipment: 'barbell',
    equipment_pt: 'Barra',
    target_muscle: 'triceps long head',
    target_muscle_pt: 'Tríceps (Cabeça Longa)',
    secondary_muscles: ['triceps lateral head'],
    image_url: `${CDN_BASE}images/0060-h8LFzo9.jpg`,
    gif_url: `${CDN_BASE}videos/0060-h8LFzo9.gif`,
    instruction_steps_pt: [
      'Deite-se no banco reto segurando a barra com os braços verticais.',
      'Flexione apenas os cotovelos levando a barra em direção à testa.',
      'Empurre estendendo os cotovelos sem abrir os braços para fora.'
    ]
  },

  // PERNAS (LEGS & GLUTES)
  {
    id: '1004',
    name: 'barbell full squat',
    name_pt: 'Agachamento Livre com Barra',
    category: 'pernas',
    body_part: 'upper legs',
    equipment: 'barbell',
    equipment_pt: 'Barra',
    target_muscle: 'quadriceps',
    target_muscle_pt: 'Quadríceps e Glúteos',
    secondary_muscles: ['hamstrings', 'adductors', 'calves', 'core'],
    image_url: `${CDN_BASE}images/1004-TUZLh71.jpg`,
    gif_url: `${CDN_BASE}videos/1004-TUZLh71.gif`,
    instruction_steps_pt: [
      'Apoie a barra sobre os trapézios com os pés na largura dos ombros.',
      'Desça o quadril para trás e joelhos para fora até quebrar a linha de 90 graus.',
      'Empurre o chão com os calcanhares para retornar à posição inicial.'
    ]
  },
  {
    id: '2287',
    name: 'leg press 45',
    name_pt: 'Leg Press 45 Graus',
    category: 'pernas',
    body_part: 'upper legs',
    equipment: 'machine',
    equipment_pt: 'Máquinas & Cabos',
    target_muscle: 'quadriceps',
    target_muscle_pt: 'Quadríceps e Glúteo Maior',
    secondary_muscles: ['hamstrings', 'calves'],
    image_url: `${CDN_BASE}images/2287-V07qpXy.jpg`,
    gif_url: `${CDN_BASE}videos/2287-V07qpXy.gif`,
    instruction_steps_pt: [
      'Apoie as costas firmemente no encosto e posicione os pés na plataforma.',
      'Destrave o aparelho e desça a plataforma de forma profunda com controle.',
      'Empurre a plataforma sem travar (hiperestender) os joelhos no topo.'
    ]
  },
  {
    id: '0085',
    name: 'barbell romanian deadlift',
    name_pt: 'Stiff / RDL com Barra ou Halteres',
    category: 'pernas',
    body_part: 'upper legs',
    equipment: 'barbell',
    equipment_pt: 'Barra',
    target_muscle: 'hamstrings',
    target_muscle_pt: 'Posterior de Coxa e Glúteos',
    secondary_muscles: ['lower back', 'glutes'],
    image_url: `${CDN_BASE}images/0085-wQ2c4XD.jpg`,
    gif_url: `${CDN_BASE}videos/0085-wQ2c4XD.gif`,
    instruction_steps_pt: [
      'Fique em pé com joelhos semiflexionados.',
      'Empurre o quadril para trás como se fosse fechar uma porta com o glúteo.',
      'Desça a barra rente às pernas até sentir o alongamento do posterior de coxa.',
      'Suba contraindo glúteos e estendendo os quadris.'
    ]
  },
  {
    id: '0585',
    name: 'lever leg extension',
    name_pt: 'Cadeira Extensora',
    category: 'pernas',
    body_part: 'upper legs',
    equipment: 'machine',
    equipment_pt: 'Máquinas & Cabos',
    target_muscle: 'quadriceps',
    target_muscle_pt: 'Quadríceps (Reto Femoral)',
    secondary_muscles: [],
    image_url: `${CDN_BASE}images/0585-my33uHU.jpg`,
    gif_url: `${CDN_BASE}videos/0585-my33uHU.gif`,
    instruction_steps_pt: [
      'Ajuste o rolo acolchoado logo acima dos tornozelos.',
      'Estenda os joelhos até a contração máxima no topo e segure 1 segundo.',
      'Retorne de forma controlada resistindo à descida.'
    ]
  },
  {
    id: '0999',
    name: 'standing calf raise',
    name_pt: 'Panturrilha / Gêmeos em Pé',
    category: 'panturrilha',
    body_part: 'lower legs',
    equipment: 'machine',
    equipment_pt: 'Máquinas & Cabos',
    target_muscle: 'gastrocnemius',
    target_muscle_pt: 'Gastrocnêmio e Sóleo',
    secondary_muscles: [],
    image_url: `${CDN_BASE}images/0999-9JprnPh.jpg`,
    gif_url: `${CDN_BASE}videos/0999-9JprnPh.gif`,
    instruction_steps_pt: [
      'Apoie a ponta dos pés no degrau da máquina com calcanhares livres.',
      'Desça o calcanhar ao máximo para alongar a panturrilha.',
      'Empurre na ponta dos pés até a contração total e segure 1 segundo no topo.'
    ]
  },

  // ABDÔMEN & CORE (ABS)
  {
    id: '0472',
    name: 'hanging leg raise',
    name_pt: 'Elevação de Pernas na Barra Fixa',
    category: 'abdomen',
    body_part: 'waist',
    equipment: 'body weight',
    equipment_pt: 'Peso do Corpo',
    target_muscle: 'rectus abdominis',
    target_muscle_pt: 'Abdômen Infra e Core',
    secondary_muscles: ['hip flexors'],
    image_url: `${CDN_BASE}images/0472-I3tsCnC.jpg`,
    gif_url: `${CDN_BASE}videos/0472-I3tsCnC.gif`,
    instruction_steps_pt: [
      'Pendure-se na barra fixa com os braços estendidos.',
      'Eleve as pernas retas ou joelhos flexionados até a altura do abdômen.',
      'Evite balançar o corpo e desça com controle na força abdominal.'
    ]
  },
  {
    id: '3544',
    name: 'plank',
    name_pt: 'Prancha Isométrica no Solo',
    category: 'abdomen',
    body_part: 'waist',
    equipment: 'body weight',
    equipment_pt: 'Peso do Corpo',
    target_muscle: 'transverse abdominis',
    target_muscle_pt: 'Transverso do Abdômen e Core Profundo',
    secondary_muscles: ['glutes', 'shoulders'],
    image_url: `${CDN_BASE}images/3544-5VXmnV5.jpg`,
    gif_url: `${CDN_BASE}videos/3544-5VXmnV5.gif`,
    instruction_steps_pt: [
      'Apoie antebraços e pontas dos pés no chão.',
      'Mantenha o corpo em linha reta da cabeça aos calcanhares.',
      'Contraia abdômen e glúteos fortemente sem deixar a pelve cair.'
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
  },

  findExerciseByName(name: string): ExerciseDatasetItem | undefined {
    if (!name) return undefined
    const q = name.toLowerCase().trim()
    return EXERCISES_DATABASE.find(e =>
      e.name_pt.toLowerCase().includes(q) ||
      q.includes(e.name_pt.toLowerCase()) ||
      e.name.toLowerCase().includes(q)
    )
  }
}
