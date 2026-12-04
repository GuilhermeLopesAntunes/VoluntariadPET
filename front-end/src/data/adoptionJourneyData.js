// Dados da Jornada Pós-Adoção (Dias 1 a 3, 4 a 7, 8 a 15), Dúvidas Frequentes e Pré-Socorro Automatizado + SOS

export const ONG_SUPPORT_WHATSAPP = '5538998142230'

export const ADOPTION_JOURNEY_PHASES = [
  {
    id: 'days-1-3',
    rangeBadge: 'Dias 1 a 3',
    title: 'Descompressão e Porto Seguro',
    subtitle:
      'O pet acabou de mudar de ambiente e pode estar assustado ou retraído. O foco agora é calma, silêncio e previsibilidade.',
    goldenRule:
      'Menos estímulo é mais segurança: deixe que ele venha até você no tempo dele.',
    checklist: [
      {
        id: 'd1-1',
        task: 'Prepare um cantinho seguro e silencioso',
        detail:
          'Deixe cama, água fresca, ração e tapete higiênico (ou caixa de areia longe da comida) em um único cômodo tranquilo.',
      },
      {
        id: 'd1-2',
        task: 'Evite visitas, festas e passeios na rua',
        detail:
          'Não dê banho perfumado nem leve para passear na rua nos primeiros 3 dias; o excesso de estímulos aumenta o risco de fuga por pânico.',
      },
      {
        id: 'd1-3',
        task: 'Mantenha a mesma ração que ele comia na ONG',
        detail:
          'É comum comer pouco nas primeiras 24h a 36h por estranhamento. Ofereça em horários calmos e sem pressionar.',
      },
      {
        id: 'd1-4',
        task: 'Use uma peça de roupa com o seu cheiro na caminha',
        detail:
          'Isso ajuda o pet a associar o seu cheiro a conforto e reduz o choro durante as primeiras noites.',
      },
    ],
  },
  {
    id: 'days-4-7',
    rangeBadge: 'Dias 4 a 7',
    title: 'Construção de Rotina e Confiança',
    subtitle:
      'A ansiedade inicial começa a baixar e a curiosidade aparece. É hora de criar horários fixos e ensinar onde fazer as necessidades.',
    goldenRule:
      'Nunca brigue por xixi errado: recompense com petisco e elogio sempre que ele acertar o local.',
    checklist: [
      {
        id: 'd4-1',
        task: 'Defina horários fixos para alimentação e descanso',
        detail:
          'Servir a ração sempre nos mesmos horários regula o intestino e facilita prever o momento do xixi e cocô.',
      },
      {
        id: 'd4-2',
        task: 'Reforce o acerto do tapete higiênico ou caixa de areia',
        detail:
          'Limpe acidentes com removedor enzimático (nunca use água sanitária ou amônia, pois o cheiro atrai o pet a urinar no mesmo ponto).',
      },
      {
        id: 'd4-3',
        task: 'Amplie o acesso aos outros cômodos gradualmente',
        detail:
          'Supervisione a exploração da casa mantendo janelas, portões e rotas de fuga sempre trancados.',
      },
      {
        id: 'd4-4',
        task: 'Introduza brinquedos de roer ou enriquecimento ambiental',
        detail:
          'Brinquedos recheados com ração úmida ou papelão para gatos gastam energia mental e evitam destruição de móveis.',
      },
    ],
  },
  {
    id: 'days-8-15',
    rangeBadge: 'Dias 8 a 15',
    title: 'Socialização, Vínculo e Vida Normal',
    subtitle:
      'Ele já reconhece a casa como lar e começa a mostrar a verdadeira personalidade. Momento ideal para passeios seguros e integração total.',
    goldenRule:
      'Passeios na rua somente com coleira peitoral bem ajustada, guia firme e plaquinha de identificação.',
    checklist: [
      {
        id: 'd8-1',
        task: 'Inicie passeios curtos em horários calmos (para cães vacinados)',
        detail:
          'Comece com voltas de 15 minutos no quarteirão usando peitoral anti-fuga para acostumar com barulhos da rua.',
      },
      {
        id: 'd8-2',
        task: 'Avance na apresentação com outros pets residentes',
        detail:
          'Após a troca de cheiros por baixo da porta na primeira semana, faça encontros curtos e supervisionados com recompensa positiva.',
      },
      {
        id: 'd8-3',
        task: 'Treine pequenas ausências para evitar ansiedade de separação',
        detail:
          'Saia por 10 a 20 minutos sem fazer despedidas dramáticas nem festas exageradas ao voltar, deixando um brinquedo recheado.',
      },
      {
        id: 'd8-4',
        task: 'Envie o check-in de 15 dias para a equipe da ONG',
        detail:
          'Compartilhe uma foto ou relato rápido e confira na carteirinha se há reforço de vacina ou vermífugo agendado.',
      },
    ],
  },
]

export const ADOPTION_FAQ_ITEMS = [
  {
    id: 'faq-1',
    question: 'É normal o pet não querer comer ou ficar escondido nos primeiros dias?',
    answer:
      'Sim, totalmente normal nas primeiras 24h a 48h! A mudança de cheiro, som e ambiente eleva o cortisol (hormônio do estresse). Deixe água e ração próximas ao esconderijo dele, evite forçar contato e ofereça um pouco de sachê ou ração amornada com água morna para estimular o olfato.',
  },
  {
    id: 'faq-2',
    question: 'Ele está chorando ou uivando à noite. O que eu faço?',
    answer:
      'Nos primeiros dias ele sente falta dos cheiros conhecidos. Coloque a caminha próxima ao seu quarto nas primeiras noites, deixe uma camiseta usada por você junto dele e uma garrafa pet com água morna enrolada em uma toalha. Evite levantar gritando ou fazendo festa no meio da madrugada.',
  },
  {
    id: 'faq-3',
    question: 'Ele está fazendo xixi e cocô no lugar errado. Como corrigir?',
    answer:
      'Nos primeiros 7 dias o pet ainda está mapeando o território. Reduza o espaço livre dele quando não puder supervisionar, leve-o ao tapete higiênico 15 minutos após comer ou acordar e faça festa com petisco assim que ele acertar. Nunca esfregue o focinho nem grite — isso só faz ele se esconder para urinar atrás do sofá.',
  },
  {
    id: 'faq-4',
    question: 'Quando posso dar o primeiro banho ou trocar a marca da ração?',
    answer:
      'Aguarde pelo menos 7 a 10 dias para o primeiro banho (o cheiro atual dá segurança a ele) e só faça a troca de ração de forma gradual ao longo de 7 dias (misturando 25%, 50%, 75% da nova com a antiga) para evitar diarreia e vômito.',
  },
  {
    id: 'faq-5',
    question: 'Tenho outro cão ou gato em casa e eles se estranharam. E agora?',
    answer:
      'Apresentações nunca devem ser feitas soltando os dois frente a frente no primeiro dia. Separe em cômodos diferentes por 3 a 5 dias, troque as mantinhas para acostumarem com o cheiro um do outro e alimente ambos próximos à porta fechada antes do contato visual supervisionado.',
  },
  {
    id: 'faq-6',
    question: 'A famosa "Regra 3-3-3" da adoção é verdadeira?',
    answer:
      'Sim! Na proteção animal, sabemos que o pet leva cerca de 3 dias para descomprimir do susto inicial, 3 semanas para aprender a rotina da sua casa e confiar em você, e 3 meses para se sentir 100% seguro e parte definitiva da família.',
  },
]

export const PRE_RETURN_CRISIS_GUIDES = [
  {
    id: 'crise-choro-noite',
    title: 'Choro intenso à noite ou ansiedade quando fica só',
    badge: 'Adaptação noturna',
    whyItHappens:
      'Nos primeiros 3 a 5 dias o pet estranha o silêncio e a ausência da matilha ou do abrigo. Não é birra — é medo de ter sido abandonado novamente.',
    immediateActions: [
      'Aproxime a caminha da porta do seu quarto (ou dentro do quarto) pelas próximas 3 noites e coloque uma camiseta usada com o seu cheiro.',
      'Faça 15 minutos de brincadeira calma ou ofereça algo para roer/lamber 30 minutos antes de apagar as luzes (lamber libera endorfina e dá sono).',
    ],
    expectedResult:
      'Em 90% dos casos o choro noturno diminui drasticamente já na 2ª ou 3ª noite aplicando essas duas medidas.',
  },
  {
    id: 'crise-xixi-errado',
    title: 'Xixi ou cocô fora do lugar (tapete ou caixa de areia)',
    badge: 'Higiene e rotina',
    whyItHappens:
      'Quando o pet ganha acesso à casa inteira de uma vez, ele não sabe qual canto é o banheiro oficial e acaba voltando onde sente o próprio cheiro.',
    immediateActions: [
      'Delimine um espaço menor nos primeiros dias e pingue algumas gotas do próprio xixi dele no tapete novo (ou coloque 2 caixas de areia abertas e longe da comida, para gatos).',
      'Limpe os locais errados com vinagre branco ou limpador enzimático (nunca use água sanitária/cloro) e recompense com petisco no exato segundo em que ele acertar.',
    ],
    expectedResult:
      'Com espaço delimitado e limpeza sem cloro, a maioria dos cães e gatos acerta o local em 3 a 5 dias.',
  },
  {
    id: 'crise-conflito-pets',
    title: 'Rosnados, medo ou briga com outro animal da casa',
    badge: 'Convivência entre pets',
    whyItHappens:
      'O animal residente sente que seu território foi invadido quando a aproximação acontece rápido demais ou com disputa por comida, brinquedo ou colo.',
    immediateActions: [
      'Volte um passo hoje mesmo: separe os dois em ambientes diferentes com porta fechada por 48h para zerar a tensão.',
      'Troque as caminhas entre eles para misturar os cheiros e sirva petiscos deliciosos dos dois lados da porta fechada para criarem associação positiva.',
    ],
    expectedResult:
      'Separar imediatamente e reintroduzir pelo olfato resolve quase todos os estranhamentos da primeira semana.',
  },
  {
    id: 'crise-destruicao-agitacao',
    title: 'Muita agitação, mordiscadas ou destruição de objetos',
    badge: 'Gasto de energia',
    whyItHappens:
      'Cães jovens e filhotes exploram o mundo com a boca e acumulam energia quando passam muitas horas sem desafio mental.',
    immediateActions: [
      'Substitua o pote de comida comum por garrafa pet com furos, brinquedo recheado congelado ou ração espalhada para ele "caçar" pelo faro (20 min de faro cansam mais que 40 min de corrida).',
      'Quando ele morder sua mão ou móvel, diga um "ai" firme, pare de interagir por 10 segundos e entregue imediatamente um mordedor permitido.',
    ],
    expectedResult:
      'O enriquecimento alimentar reduz a agitação em poucas horas por estimular o cérebro do animal.',
  },
  {
    id: 'crise-recusa-comida-saude',
    title: 'Não quer comer, está muito apático, com vômito ou diarreia',
    badge: 'Saúde e apetite',
    whyItHappens:
      'Falta de apetite leve no 1º dia é comum pelo estresse, mas apatia forte, vômito ou diarreia exigem orientação veterinária da nossa equipe.',
    immediateActions: [
      'Amornee levemente a ração com um pouquinho de água morna ou misture 1 colher de sachê/frango cozido sem tempero em local silencioso.',
      'Se houver vômito repetido, diarreia com sangue ou prostração, não tente medicar por conta própria: acione nosso SOS abaixo para avaliação veterinária parceira.',
    ],
    expectedResult:
      'Nossa equipe veterinária orienta o manejo imediato ou agenda retorno sem deixar você desamparado.',
  },
]

export function buildPreReturnSosWhatsAppUrl({
  petName,
  adoptionDay,
  crisisTitle,
  tutorNote,
  ongName = 'VoluntariadPET',
}) {
  const cleanPet = (petName ?? '').trim() || 'meu pet adotado'
  const cleanDay = String(adoptionDay ?? '').trim() || 'primeiros dias'
  const cleanCrisis = (crisisTitle ?? '').trim() || 'Adaptação pós-adoção'
  const cleanNote = (tutorNote ?? '').trim()
  const cleanOng = String(ongName ?? '').trim() || 'VoluntariadPET'
  const supportDigits = String(ONG_SUPPORT_WHATSAPP ?? '').replace(/\D/g, '')

  const lines = [
    `🚨 *SOS PRÉ-DEVOLUÇÃO · ${cleanOng}*`,
    `Olá, equipe! Preciso de ajuda urgente na adaptação de *${cleanPet}* (Dia ${cleanDay} da adoção).`,
    `• *Situação principal:* ${cleanCrisis}`,
    `• Já consultei o pré-socorro automatizado no app, mas ainda preciso de apoio humano da equipe.`,
  ]

  if (cleanNote) {
    lines.push(`• *Relato:* ${cleanNote}`)
  }

  return supportDigits
    ? `https://wa.me/${supportDigits}?text=${encodeURIComponent(lines.join('\n'))}`
    : `https://wa.me/?text=${encodeURIComponent(lines.join('\n'))}`
}

export const PET_CHECKIN_MILESTONES = [
  { id: 'day-3', day: 3, label: 'Dia 3', subtitle: 'Primeiros dias' },
  { id: 'day-7', day: 7, label: 'Dia 7', subtitle: '1ª semana' },
  { id: 'day-15', day: 15, label: 'Dia 15', subtitle: 'Quinzena' },
  { id: 'day-30', day: 30, label: 'Dia 30', subtitle: '1º mês' },
]

export const PET_CHECKIN_STATUS_OPTIONS = [
  {
    id: 'adaptado',
    label: 'Super adaptado e feliz',
    badge: 'Tudo ótimo',
    isPositive: true,
    defaultNote:
      'Comendo bem, dormindo tranquilo e já acostumado com a rotina da casa!',
  },
  {
    id: 'adaptando',
    label: 'Em adaptação normal (melhorando a cada dia)',
    badge: 'Evoluindo bem',
    isPositive: true,
    defaultNote:
      'Ainda aprendendo alguns horários e cantinhos da casa, mas já demonstra confiança e carinho.',
  },
  {
    id: 'atencao',
    label: 'Preciso de orientação da equipe (dificuldade na adaptação)',
    badge: 'Pede orientação',
    isPositive: false,
    defaultNote:
      'Estou com dificuldade na rotina de adaptação e gostaria de uma orientação da equipe de pós-adoção.',
  },
]

export const PET_CHECKIN_HIGHLIGHTS = [
  'Comendo e bebendo água bem',
  'Fazendo necessidades no local certo',
  'Dormindo tranquilo à noite',
  'Brincando e interagindo com a família',
  'Convivendo bem com outros pets',
  'Vacinas e vermífugo em dia',
]

