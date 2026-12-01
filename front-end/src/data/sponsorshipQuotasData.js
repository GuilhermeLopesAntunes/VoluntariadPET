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
