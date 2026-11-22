import pipocaImg from '../assets/pets/pipoca.jpg'
import thorImg from '../assets/pets/thor.jpg'
import lunaImg from '../assets/pets/luna.jpg'

export const FOSTER_FILTERS = [
  { id: 'todos', label: 'Todos' },
  { id: 'com-vagas', label: 'Com vagas' },
  { id: 'especiais', label: 'Especiais' },
]

export const FOSTER_TAG_OPTIONS = [
  { label: 'Cachorros', special: false },
  { label: 'Gatos', special: false },
  { label: 'Porte pequeno', special: false },
  { label: 'Porte médio', special: false },
  { label: 'Porte grande', special: false },
  { label: 'Filhotes', special: false },
  { label: 'Idosos', special: false },
  { label: 'Pós-operatório', special: true },
  { label: 'Cuidados especiais', special: true },
  { label: 'FIV/FeLV', special: true },
]

export const ANIMAL_SPECIES_OPTIONS = ['Cachorro', 'Gato']

export const ANIMAL_SEX_OPTIONS = ['Fêmea', 'Macho']

export const ANIMAL_SIZE_OPTIONS = [
  'Porte pequeno',
  'Porte médio',
  'Porte grande',
]

export const ANIMAL_HEALTH_CHECKLIST_OPTIONS = [
  { id: 'castrado', label: 'Castrado(a)' },
  { id: 'vacina-polivalente', label: 'Vacina múltipla (V8/V10 ou V4/V5)' },
  { id: 'vacina-antirrabica', label: 'Vacina antirrábica' },
  { id: 'leishmaniose', label: 'Leishmaniose negativo' },
  { id: 'fiv-felv', label: 'FIV/FeLV negativo' },
  { id: 'vermifugado', label: 'Vermifugado(a)' },
  { id: 'antipulgas', label: 'Antipulgas e carrapatos' },
]

export const INITIAL_ANIMAL_FORM = {
  photo: null,
  name: '',
  species: 'Cachorro',
  sex: 'Fêmea',
  size: 'Porte médio',
  weight: '',
  story: '',
  healthChecklist: ['vermifugado'],
}

export const SUPPLY_SUGGESTIONS = [
  'Ração',
  'Vermífugo',
  'Antipulgas',
  'Tapete higiênico',
  'Medicamento',
  'Areia higiênica',
]

export const INITIAL_RESCUED_ANIMALS = [
  {
    id: 'pet-pipoca',
    photo: pipocaImg,
    name: 'Pipoca',
    species: 'Cachorro',
    sex: 'Fêmea',
    size: 'Porte médio',
    weight: '11,5 kg',
    story:
      'Resgatada próxima à praça central. Muito dócil, carinhosa com crianças e acostumada com ambientes internos.',
    healthChecklist: [
      'Castrado(a)',
      'Vacina múltipla (V8/V10 ou V4/V5)',
      'Leishmaniose negativo',
      'Vermifugado(a)',
    ],
  },
  {
    id: 'pet-thor',
    photo: thorImg,
    name: 'Thor',
    species: 'Gato',
    sex: 'Macho',
    size: 'Porte pequeno',
    weight: '3,8 kg',
    story:
      'Encontrado em uma caixa perto de um comércio. Calmo, usa caixa de areia perfeitamente e adora sachê.',
    healthChecklist: ['FIV/FeLV negativo', 'Vermifugado(a)', 'Antipulgas e carrapatos'],
  },
  {
    id: 'pet-luna',
    photo: lunaImg,
    name: 'Luna',
    species: 'Cachorro',
    sex: 'Fêmea',
    size: 'Porte pequeno',
    weight: '5,2 kg',
    story:
      'Filhote resgatada de abandono em lote vago. Brincalhona, sociável com outros cães e cheia de energia.',
    healthChecklist: ['Vacina múltipla (V8/V10 ou V4/V5)', 'Vermifugado(a)'],
  },
  {
    id: 'pet-caramelo',
    photo: null,
    name: 'Caramelo',
    species: 'Cachorro',
    sex: 'Macho',
    size: 'Porte médio',
    weight: '14,0 kg',
    story:
      'Resgatado no bairro Todos os Santos após chuva forte. Tranquilo, obediente e ótimo companheiro.',
    healthChecklist: [
      'Castrado(a)',
      'Leishmaniose negativo',
      'Vacina antirrábica',
      'Vermifugado(a)',
    ],
  },
  {
    id: 'pet-amora',
    photo: null,
    name: 'Amora',
    species: 'Gato',
    sex: 'Fêmea',
    size: 'Porte pequeno',
    weight: '2,9 kg',
    story:
      'Gatinha jovem resgatada de telhado. Muito mansa, ronrona no colo e convive bem com outros felinos.',
    healthChecklist: ['Castrado(a)', 'FIV/FeLV negativo', 'Vermifugado(a)'],
  },
]

export const FOSTER_HOMES = [
  {
    id: 'lar-marina',
    name: 'Lar da Marina Costa',
    neighborhood: 'Centro',
    occupied: 3,
    capacity: 5,
    isSpecial: false,
    tags: [
      { label: 'Cachorros', special: false },
      { label: 'Porte médio', special: false },
      { label: 'Dóceis', special: false },
    ],
    phoneDisplay: '(38) 99912-3456',
    whatsappNumber: '5538999123456',
    allocatedAnimals: [],
  },
  {
    id: 'lar-carlos-ana',
    name: 'Casa do Carlos e Ana',
    neighborhood: 'Todos os Santos',
    occupied: 1,
    capacity: 3,
    isSpecial: true,
    tags: [
      { label: 'Pós-operatório', special: true },
      { label: 'Gatos', special: false },
      { label: 'Filhotes', special: false },
    ],
    phoneDisplay: '(38) 99845-2109',
    whatsappNumber: '5538998452109',
    allocatedAnimals: [],
  },
  {
    id: 'lar-fernanda',
    name: 'Lar da Fernanda Lima',
    neighborhood: 'Ibituruna',
    occupied: 4,
    capacity: 4,
    isSpecial: false,
    tags: [
      { label: 'Cachorros', special: false },
      { label: 'Porte pequeno', special: false },
      { label: 'Idosos', special: false },
    ],
    phoneDisplay: '(38) 99123-7890',
    whatsappNumber: '5538991237890',
    allocatedAnimals: [],
  },
  {
    id: 'lar-rafael',
    name: 'Quintal do Rafael Souza',
    neighborhood: 'Melo',
    occupied: 2,
    capacity: 4,
    isSpecial: true,
    tags: [
      { label: 'Cuidados especiais', special: true },
      { label: 'FIV/FeLV', special: true },
      { label: 'Gatos', special: false },
    ],
    phoneDisplay: '(38) 99765-4321',
    whatsappNumber: '5538997654321',
    allocatedAnimals: [],
  },
  {
    id: 'lar-juliana',
    name: 'Lar da Juliana Rocha',
    neighborhood: 'Major Prates',
    occupied: 0,
    capacity: 2,
    isSpecial: false,
    tags: [
      { label: 'Cachorros', special: false },
      { label: 'Porte médio', special: false },
      { label: 'Porte grande', special: false },
    ],
    phoneDisplay: '(38) 99601-8844',
    whatsappNumber: '5538996018844',
    allocatedAnimals: [],
  },
]

export function normalizeSearchText(text) {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

export function buildWhatsAppUrl(whatsappNumber, homeName) {
  const message = `Olá! Estou entrando em contato pela equipe do VoluntariadPET sobre vagas no ${homeName}.`
  return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`
}

let nextEntitySeq = 1

export function createEntityId(prefix) {
  nextEntitySeq += 1
  return `${prefix}-${Date.now()}-${nextEntitySeq}`
}
