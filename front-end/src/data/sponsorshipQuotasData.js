// Dados das Cotas de Apadrinhamento (Ração, Vacinas, Castração e Campanhas)

export const SPONSORSHIP_CATEGORIES = [
  { id: 'todas', label: 'Todas as cotas' },
  { id: 'racao', label: 'Ração e nutrição' },
  { id: 'vacinas', label: 'Vacinas e remédios' },
  { id: 'campanhas', label: 'Castração e resgate' },
]

export const QUOTA_TITLE_SUGGESTIONS = [
  {
    title: 'Saco de Ração Super Premium 15kg',
    categoryKey: 'racao',
    categoryLabel: 'Ração e nutrição',
    defaultValue: '135',
    defaultImpact: 'Alimenta 4 cães acolhidos em lar temporário por 15 dias',
  },
  {
    title: 'Kit Vacina V10/V5 + Vermífugo',
    categoryKey: 'vacinas',
    categoryLabel: 'Vacinas e remédios',
    defaultValue: '65',
    defaultImpact: 'Imuniza 1 animal recém-resgatado para ir seguro à feira',
  },
  {
    title: 'Cota Mutirão de Castração',
    categoryKey: 'campanhas',
    categoryLabel: 'Castração e resgate',
    defaultValue: '150',
    defaultImpact: 'Custeia a cirurgia de esterilização de 1 cão ou gato resgatado',
  },
  {
    title: 'Exame FIV/FeLV ou Leishmaniose',
    categoryKey: 'vacinas',
    categoryLabel: 'Vacinas e remédios',
    defaultValue: '55',
    defaultImpact: 'Garante o diagnóstico e o Selo Sanitário de 1 pet resgatado',
  },
  {
    title: 'Combo Felinos (Ração + Sachês + Areia)',
    categoryKey: 'racao',
    categoryLabel: 'Ração e nutrição',
    defaultValue: '85',
    defaultImpact: 'Mantém 3 gatinhos resgatados alimentados e limpos por 20 dias',
  },
]

export const SPONSORSHIP_FREQUENCY_OPTIONS = [
  {
    id: 'pontual',
    label: 'Cota única (pontual)',
    helper: 'Contribuição única via Pix para a campanha atual',
  },
  {
    id: 'mensal',
    label: 'Padrinho mensal',
    helper: 'Lembrete mensal pelo WhatsApp para renovar o apoio',
  },
]

export const INITIAL_SPONSORSHIP_QUOTAS = [
  {
    id: 'cota-racao-15kg',
    categoryKey: 'racao',
    categoryLabel: 'Ração e nutrição',
    title: 'Saco de Ração Super Premium 15kg',
    impactSummary: 'Alimenta 4 cães acolhidos em lar temporário por 15 dias',
    description:
      'Garante nutrição completa de alta absorção para cães adultos e filhotes em recuperação nutricional nos lares temporários.',
    quotaValue: 135.0,
    totalQuotas: 20,
    sponsoredQuotas: 14,
    txidPrefix: 'COTARACAO15',
    sponsors: [
      {
        id: 'sp-1',
        name: 'Fernanda Oliveira',
        quantity: 2,
        frequency: 'Padrinho mensal',
        date: 'Hoje, 15:20',
      },
      {
        id: 'sp-2',
        name: 'Marcos Vinícius',
        quantity: 1,
        frequency: 'Cota única',
        date: 'Ontem',
      },
    ],
  },
  {
    id: 'cota-vacina-kit',
    categoryKey: 'vacinas',
    categoryLabel: 'Vacinas e remédios',
    title: 'Kit Imunização (Vacina V10/V5 + Vermífugo + Antipulgas)',
    impactSummary: 'Imuniza 1 animal recém-resgatado para ir seguro à feira',
    description:
      'Cobre 1 dose de vacina polivalente importada, protocolo completo de vermifugação e proteção contra pulgas e carrapatos.',
    quotaValue: 65.0,
    totalQuotas: 30,
    sponsoredQuotas: 22,
    txidPrefix: 'COTAVACINA',
    sponsors: [
      {
        id: 'sp-3',
        name: 'Camila Andrade',
        quantity: 2,
        frequency: 'Padrinho mensal',
        date: 'Hoje, 10:15',
      },
    ],
  },
  {
    id: 'cota-castracao',
    categoryKey: 'campanhas',
    categoryLabel: 'Castração e resgate',
    title: 'Cota Mutirão de Castração + Medicação Pós-Cirúrgica',
    impactSummary: 'Custeia a cirurgia de esterilização de 1 cão ou gato resgatado',
    description:
      'Inclui procedimento cirúrgico em clínica parceira, anestesia segura, antibiótico, anti-inflamatório e roupinha pós-cirúrgica.',
    quotaValue: 150.0,
    totalQuotas: 15,
    sponsoredQuotas: 9,
    txidPrefix: 'COTACASTRACAO',
    sponsors: [
      {
        id: 'sp-4',
        name: 'Dr. Henrique Prado',
        quantity: 3,
        frequency: 'Padrinho mensal',
        date: 'Há 2 dias',
      },
    ],
  },
  {
    id: 'cota-felinos-sache',
    categoryKey: 'racao',
    categoryLabel: 'Ração e nutrição',
    title: 'Combo Felinos (Ração Castrados + 20 Sachês + Areia)',
    impactSummary: 'Mantém 3 gatinhos resgatados alimentados e limpos por 20 dias',
    description:
      'Essencial para a hidratação renal dos felinos acolhidos e manutenção higiênica das baias e lares temporários.',
    quotaValue: 85.0,
    totalQuotas: 16,
    sponsoredQuotas: 11,
    txidPrefix: 'COTAFELINOS',
    sponsors: [
      {
        id: 'sp-5',
        name: 'Larissa Gomes',
        quantity: 1,
        frequency: 'Cota única',
        date: 'Há 3 dias',
      },
    ],
  },
  {
    id: 'cota-exames-fiv-leish',
    categoryKey: 'vacinas',
    categoryLabel: 'Vacinas e remédios',
    title: 'Testagem Rápida FIV/FeLV ou Leishmaniose + Hemograma',
    impactSummary: 'Garante o diagnóstico e o Selo Sanitário de 1 pet resgatado',
    description:
      'Exame laboratorial obrigatório antes de encaminhar qualquer animal para convívio com outros pets ou adoção responsável.',
    quotaValue: 55.0,
    totalQuotas: 25,
    sponsoredQuotas: 19,
    txidPrefix: 'COTAEXAMES',
    sponsors: [],
  },
]
