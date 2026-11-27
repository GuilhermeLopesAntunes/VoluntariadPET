export const SOS_ALERTS = [
  {
    id: 'sos-1',
    petName: 'Bento',
    petInfo: 'Cachorro · Porte médio',
    adoptionDay: 5,
    tutorName: 'Lucas Andrade',
    phoneDisplay: '(38) 99814-2230',
    whatsappNumber: '5538998142230',
    reason:
      'Choro intenso à noite e recusando ração há 24h. Tutor relata insegurança com a adaptação no apartamento.',
    reportedAt: 'Há 25 min',
  },
  {
    id: 'sos-2',
    petName: 'Amora',
    petInfo: 'Gata · 1 ano',
    adoptionDay: 11,
    tutorName: 'Patrícia Mendes',
    phoneDisplay: '(38) 99105-6789',
    whatsappNumber: '5538991056789',
    reason:
      'Conflito com outro gato residente da casa. Tutora pediu orientação urgente sobre isolamento e adaptação.',
    reportedAt: 'Há 2 horas',
  },
  {
    id: 'sos-3',
    petName: 'Toby',
    petInfo: 'Cachorro · Filhote',
    adoptionDay: 3,
    tutorName: 'Renato Silveira',
    phoneDisplay: '(38) 99742-1198',
    whatsappNumber: '5538997421198',
    reason:
      'Apresentou vômito após troca de ração e tutor tem dúvida sobre retorno com o veterinário parceiro.',
    reportedAt: 'Hoje, 08:40',
  },
]

export const RECENT_ADOPTION_CHECKS = [
  {
    id: 'check-1',
    petName: 'Mel',
    tutorName: 'Camila Ferreira',
    adoptionDay: 7,
    note: 'Super adaptada! Já aprendeu o local do tapete higiênico e brinca o dia todo.',
    sentAt: 'Hoje, 14:15',
  },
  {
    id: 'check-2',
    petName: 'Simba',
    tutorName: 'Eduardo Martins',
    adoptionDay: 15,
    note: 'Comendo bem, vacina em dia e dormindo tranquilo no sofá com a família.',
    sentAt: 'Ontem, 19:30',
  },
  {
    id: 'check-3',
    petName: 'Nina',
    tutorName: 'Beatriz Gomes',
    adoptionDay: 30,
    note: 'Primeiro mês concluído com sucesso! Cicatrização da castração 100% recuperada.',
    sentAt: 'Há 2 dias',
  },
  {
    id: 'check-4',
    petName: 'Zeca',
    tutorName: 'Gabriel Rocha',
    adoptionDay: 45,
    note: 'Passeando todos os dias na praça e muito dócil com as crianças.',
    sentAt: 'Há 3 dias',
  },
]

export function buildSupportTutorWhatsAppUrl(alert) {
  const message = `Olá, ${alert.tutorName}! Aqui é da equipe de pós-adoção do VoluntariadPET. Recebemos seu alerta sobre ${alert.petName} (Dia ${alert.adoptionDay} da adoção) e estamos aqui para acolher e ajudar vocês.`
  return `https://wa.me/${alert.whatsappNumber}?text=${encodeURIComponent(message)}`
}
