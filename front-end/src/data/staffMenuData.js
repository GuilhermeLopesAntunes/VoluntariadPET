export const INITIAL_STAFF_PROFILE = {
  id: 'staff-admin',
  name: 'Coordenação VoluntariadPET',
  roles: 'Administrador · Coordenação Geral',
  photo: null,
  ddi: '+55',
  phone: '(38) 99754-6258',
}

export const POST_ADOPTION_ALERTS_COUNT = 3

export const OPERATIONS_ITEMS = [
  {
    id: 'lares-temporarios',
    iconName: 'home',
    title: 'Lares temporários',
    description: 'Vagas, acolhimentos e acompanhamento',
    modalDetails:
      'Gerencie voluntários disponíveis para lar temporário, animais acolhidos atualmente e entregas de ração e medicamentos.',
  },
  {
    id: 'cadastrar-animal',
    iconName: 'paw',
    title: 'Cadastrar animal resgatado',
    description: 'Novo resgate, fotos e selo sanitário',
    modalDetails:
      'Registre um novo animal resgatado com fotos, histórico veterinário, vacinas, castração e status para adoção.',
  },
  {
    id: 'feiras-qrcode',
    iconName: 'qrcode',
    title: 'Feiras e totens QR Code',
    description: 'Presença na feira e placas com QR Code',
    modalDetails:
      'Defina quais animais estão na feira hoje, tenda de localização e gere totens com QR Code para ficha pública de adoção.',
  },
  {
    id: 'alertas-pos-adocao',
    iconName: 'alert',
    title: 'Alertas pós-adoção',
    description: 'Acompanhamentos pendentes de atenção',
    alertCount: POST_ADOPTION_ALERTS_COUNT,
    isAlert: true,
    modalDetails:
      'Há acompanhamentos pós-adoção sinalizados que precisam de contato com os adotantes ou retorno veterinário.',
  },
]

export const FINANCIAL_ITEMS = [
  {
    id: 'lancar-despesa',
    iconName: 'receipt',
    title: 'Lançar despesa',
    description: 'Registrar notas fiscais e comprovantes',
    modalDetails:
      'Cadastre despesas veterinárias, ração, medicamentos e anexos de cupons fiscais que alimentam a prestação de contas.',
  },
  {
    id: 'cotas-apadrinhamento',
    iconName: 'gift',
    title: 'Cotas de apadrinhamento',
    description: 'Ração, vacinas e campanhas ativas',
    modalDetails:
      'Crie e acompanhe cotas de apadrinhamento recorrentes ou pontuais, metas atingidas e padrinhos ativos.',
  },
  {
    id: 'despesas-telegram',
    iconName: 'send',
    title: 'Despesas pelo Telegram',
    description: 'Envio rápido de cupons via bot',
    modalDetails:
      'Vincule sua conta ao bot do Telegram da ONG para enviar fotos de cupons fiscais e lançar despesas direto do celular.',
  },
]

export const PUBLIC_ITEMS = [
  {
    id: 'painel-transparencia',
    iconName: 'eye',
    title: 'Painel da transparência',
    description: 'Saldo, cupons e prestação de contas',
    modalDetails:
      'Acesse a visualização pública de receitas, despesas e comprovantes exatamente como apoiadores e adotantes enxergam.',
  },
]
