import type { MUSCLES } from '../shared/entities.ts'

export interface CatalogExercise { id: string; name: string; muscle: (typeof MUSCLES)[number]; target: string; equipment: string; image: string; gif: string; steps: string[] }

/** Ilustrações do projeto aberto hasaneyldrm/exercises-dataset. São as únicas imagens do app que vêm da internet. */
export const MEDIA = 'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/'

export const CATALOG: CatalogExercise[] = [
  {
    id: '0025',
    name: 'Supino Reto com Barra',
    muscle: 'Peito',
    target: 'Peitoral Maior',
    equipment: 'Barra',
    image: 'images/0025-EIeI8Vf.jpg',
    gif: 'videos/0025-EIeI8Vf.gif',
    steps: [
      'Deite-se no banco reto com os pés firmes no chão e escápulas aduzidas.',
      'Segure a barra com uma pegada um pouco mais larga que os ombros.',
      'Desça a barra de forma controlada até tocar suavemente o meio do peitoral.',
      'Empurre estendendo os braços com força sem hiperestender os cotovelos no topo.'
    ]
  },
  {
    id: '0047',
    name: 'Supino Inclinado com Barra',
    muscle: 'Peito',
    target: 'Peitoral Superior (Clavicular)',
    equipment: 'Barra',
    image: 'images/0047-3TZduzM.jpg',
    gif: 'videos/0047-3TZduzM.gif',
    steps: [
      'Ajuste o banco em uma inclinação entre 30 e 45 graus.',
      'Segure a barra com pegada pronada na largura dos ombros.',
      'Desça a barra até a linha superior do peito com os cotovelos a 45 graus.',
      'Empurre estendendo os braços e contraindo o peitoral superior no topo.'
    ]
  },
  {
    id: '0153',
    name: 'Crucifixo no Crossover (Polia)',
    muscle: 'Peito',
    target: 'Peitoral (Isolamento)',
    equipment: 'Cabos & Polia',
    image: 'images/0153-OQ1otBN.jpg',
    gif: 'videos/0153-OQ1otBN.gif',
    steps: [
      'Posicione as polias na altura dos ombros ou mais altas.',
      'Dê um passo à frente com o tronco levemente inclinado.',
      'Junte os pegadores em arco à frente do peito, apertando o peitoral por 1 segundo.',
      'Retorne lentamente mantendo os cotovelos levemente semiflexionados.'
    ]
  },
  {
    id: '3287',
    name: 'Paralelas com Foco em Peito',
    muscle: 'Peito',
    target: 'Peitoral Inferior',
    equipment: 'Peso do Corpo',
    image: 'images/3287-LkoAWAE.jpg',
    gif: 'videos/3287-LkoAWAE.gif',
    steps: [
      'Segure nas barras paralelas e incline o tronco para a frente a 30 graus.',
      'Flexione os cotovelos até os braços formarem 90 graus.',
      'Empurre para cima com foco na contração do peitoral inferior.'
    ]
  },
  {
    id: '0032',
    name: 'Levantamento Terra com Barra',
    muscle: 'Costas',
    target: 'Dorsais, Lombar e Glúteos',
    equipment: 'Barra',
    image: 'images/0032-p0Fj0dZ.jpg',
    gif: 'videos/0032-p0Fj0dZ.gif',
    steps: [
      'Fique em pé com os pés na largura do quadril e a barra sobre o meio dos pés.',
      'Flexione quadris e joelhos com coluna alinhada e peito estufado.',
      'Suba puxando a barra rente às canelas até ficar ereto.',
      'Desça empurrando o quadril para trás com total controle postural.'
    ]
  },
  {
    id: '2330',
    name: 'Puxada Frontal na Polia Alta',
    muscle: 'Costas',
    target: 'Grande Dorsal (Asas)',
    equipment: 'Máquinas & Cabos',
    image: 'images/2330-LEprlgG.jpg',
    gif: 'videos/2330-LEprlgG.gif',
    steps: [
      'Sente-se com as coxas firmes sob o apoio da máquina.',
      'Segure a barra com pegada aberta pronada.',
      'Puxe a barra em direção à clavícula puxando os cotovelos para baixo e para trás.',
      'Suba lentamente sentindo o alongamento completo das dorsais.'
    ]
  },
  {
    id: '0027',
    name: 'Remada Curvada com Barra',
    muscle: 'Costas',
    target: 'Dorsal Médio e Romboides',
    equipment: 'Barra',
    image: 'images/0027-vYg7k2v.jpg',
    gif: 'videos/0027-vYg7k2v.gif',
    steps: [
      'Incline o tronco a 45 graus mantendo a coluna 100% reta.',
      'Puxe a barra em direção ao umbigo aproximando as escápulas.',
      'Segure a contração por 1 segundo e desça com controle.'
    ]
  },
  {
    id: '0180',
    name: 'Remada Baixa Sentada (Triângulo)',
    muscle: 'Costas',
    target: 'Grande Dorsal e Meio das Costas',
    equipment: 'Máquinas & Cabos',
    image: 'images/0180-hvV79Si.jpg',
    gif: 'videos/0180-hvV79Si.gif',
    steps: [
      'Sente-se com os pés apoiados e joelhos ligeiramente destravados.',
      'Puxe o pegador em direção ao abdômen mantendo o peito aberto.',
      'Aperte as costas no ponto final e retorne alongando.'
    ]
  },
  {
    id: '1456',
    name: 'Desenvolvimento Militar com Barra',
    muscle: 'Ombros',
    target: 'Deltoide Anterior e Lateral',
    equipment: 'Barra',
    image: 'images/1456-wdRZISl.jpg',
    gif: 'videos/1456-wdRZISl.gif',
    steps: [
      'Fique em pé com abdômen e glúteos contraídos para proteger a lombar.',
      'Segure a barra na altura dos ombros e empurre verticalmente acima da cabeça.',
      'Estenda os braços bloqueando a postura e desça até a altura do queixo.'
    ]
  },
  {
    id: '0178',
    name: 'Elevação Lateral na Polia / Halteres',
    muscle: 'Ombros',
    target: 'Deltoide Lateral (Ombro 3D)',
    equipment: 'Cabos & Polia',
    image: 'images/0178-goJ6ezq.jpg',
    gif: 'videos/0178-goJ6ezq.gif',
    steps: [
      'Segure o cabo ou halteres ao lado do corpo com cotovelos levemente flexionados.',
      'Eleve o braço lateralmente até a linha dos ombros.',
      'Desça lentamente em 2 segundos sem balançar o corpo.'
    ]
  },
  {
    id: '0285',
    name: 'Rosca Alternada com Halteres',
    muscle: 'Bíceps',
    target: 'Bíceps Braquial',
    equipment: 'Halteres',
    image: 'images/0285-BU15nH4.jpg',
    gif: 'videos/0285-BU15nH4.gif',
    steps: [
      'Segure um par de halteres com os braços estendidos ao lado do corpo.',
      'Flexione um braço girando a palma para cima até a altura do ombro.',
      'Contraia o bíceps no topo por 1 segundo e desça com controle.',
      'Alterne para o outro braço e repita o movimento.'
    ]
  },
  {
    id: '0023',
    name: 'Rosca Direta com Barra',
    muscle: 'Bíceps',
    target: 'Bíceps Braquial',
    equipment: 'Barra',
    image: 'images/0023-Yza7XrQ.jpg',
    gif: 'videos/0023-Yza7XrQ.gif',
    steps: [
      'Fique em pé ereto com os cotovelos colados às costelas.',
      'Flexione os braços levantando a barra sem projetar os cotovelos para frente.',
      'Aperte o bíceps no topo e desça controlando o peso.'
    ]
  },
  {
    id: '0201',
    name: 'Tríceps na Polia Alta com Barra / Corda',
    muscle: 'Tríceps',
    target: 'Tríceps (Cabeça Lateral)',
    equipment: 'Máquinas & Cabos',
    image: 'images/0201-3ZflifB.jpg',
    gif: 'videos/0201-3ZflifB.gif',
    steps: [
      'Posicione os cotovelos firmes e fixos ao lado do corpo.',
      'Empurre o pegador para baixo estendendo totalmente os braços.',
      'Contraia o tríceps por 1 segundo antes de retornar a 90 graus.'
    ]
  },
  {
    id: '0060',
    name: 'Tríceps Testa (Skull Crusher)',
    muscle: 'Tríceps',
    target: 'Tríceps (Cabeça Longa)',
    equipment: 'Barra',
    image: 'images/0060-h8LFzo9.jpg',
    gif: 'videos/0060-h8LFzo9.gif',
    steps: [
      'Deite-se no banco reto segurando a barra com os braços verticais.',
      'Flexione apenas os cotovelos levando a barra em direção à testa.',
      'Empurre estendendo os cotovelos sem abrir os braços para fora.'
    ]
  },
  {
    id: '1004',
    name: 'Agachamento Livre com Barra',
    muscle: 'Quadríceps',
    target: 'Quadríceps e Glúteos',
    equipment: 'Barra',
    image: 'images/1004-TUZLh71.jpg',
    gif: 'videos/1004-TUZLh71.gif',
    steps: [
      'Apoie a barra sobre os trapézios com os pés na largura dos ombros.',
      'Desça o quadril para trás e joelhos para fora até quebrar a linha de 90 graus.',
      'Empurre o chão com os calcanhares para retornar à posição inicial.'
    ]
  },
  {
    id: '2287',
    name: 'Leg Press 45 Graus',
    muscle: 'Quadríceps',
    target: 'Quadríceps e Glúteo Maior',
    equipment: 'Máquinas & Cabos',
    image: 'images/2287-V07qpXy.jpg',
    gif: 'videos/2287-V07qpXy.gif',
    steps: [
      'Apoie as costas firmemente no encosto e posicione os pés na plataforma.',
      'Destrave o aparelho e desça a plataforma de forma profunda com controle.',
      'Empurre a plataforma sem travar (hiperestender) os joelhos no topo.'
    ]
  },
  {
    id: '0085',
    name: 'Stiff / RDL com Barra ou Halteres',
    muscle: 'Posterior',
    target: 'Posterior de Coxa e Glúteos',
    equipment: 'Barra',
    image: 'images/0085-wQ2c4XD.jpg',
    gif: 'videos/0085-wQ2c4XD.gif',
    steps: [
      'Fique em pé com joelhos semiflexionados.',
      'Empurre o quadril para trás como se fosse fechar uma porta com o glúteo.',
      'Desça a barra rente às pernas até sentir o alongamento do posterior de coxa.',
      'Suba contraindo glúteos e estendendo os quadris.'
    ]
  },
  {
    id: '0585',
    name: 'Cadeira Extensora',
    muscle: 'Quadríceps',
    target: 'Quadríceps (Reto Femoral)',
    equipment: 'Máquinas & Cabos',
    image: 'images/0585-my33uHU.jpg',
    gif: 'videos/0585-my33uHU.gif',
    steps: [
      'Ajuste o rolo acolchoado logo acima dos tornozelos.',
      'Estenda os joelhos até a contração máxima no topo e segure 1 segundo.',
      'Retorne de forma controlada resistindo à descida.'
    ]
  },
  {
    id: '0999',
    name: 'Panturrilha / Gêmeos em Pé',
    muscle: 'Panturrilha',
    target: 'Gastrocnêmio e Sóleo',
    equipment: 'Máquinas & Cabos',
    image: 'images/0999-9JprnPh.jpg',
    gif: 'videos/0999-9JprnPh.gif',
    steps: [
      'Apoie a ponta dos pés no degrau da máquina com calcanhares livres.',
      'Desça o calcanhar ao máximo para alongar a panturrilha.',
      'Empurre na ponta dos pés até a contração total e segure 1 segundo no topo.'
    ]
  },
  {
    id: '0472',
    name: 'Elevação de Pernas na Barra Fixa',
    muscle: 'Abdômen',
    target: 'Abdômen Infra e Core',
    equipment: 'Peso do Corpo',
    image: 'images/0472-I3tsCnC.jpg',
    gif: 'videos/0472-I3tsCnC.gif',
    steps: [
      'Pendure-se na barra fixa com os braços estendidos.',
      'Eleve as pernas retas ou joelhos flexionados até a altura do abdômen.',
      'Evite balançar o corpo e desça com controle na força abdominal.'
    ]
  },
  {
    id: '3544',
    name: 'Prancha Isométrica no Solo',
    muscle: 'Abdômen',
    target: 'Transverso do Abdômen e Core Profundo',
    equipment: 'Peso do Corpo',
    image: 'images/3544-5VXmnV5.jpg',
    gif: 'videos/3544-5VXmnV5.gif',
    steps: [
      'Apoie antebraços e pontas dos pés no chão.',
      'Mantenha o corpo em linha reta da cabeça aos calcanhares.',
      'Contraia abdômen e glúteos fortemente sem deixar a pelve cair.'
    ]
  }
]
