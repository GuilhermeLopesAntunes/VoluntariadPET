import pipocaImg from '../assets/pets/pipoca.jpg'
import thorImg from '../assets/pets/thor.jpg'
import lunaImg from '../assets/pets/luna.jpg'

export const SHELTER_DISPLAY_NAME = 'VoluntariadPET'

export const DIFFERENTIATION_SUGGESTIONS = [
  'Coleira vermelha',
  'Coleira azul',
  'Bandana verde',
  'Coleira amarela',
  'Pelagem caramelo',
  'Peito branco',
  'Pelagem rajada',
  'Mancha na testa',
]

export const HOUSING_TYPE_OPTIONS = [
  'Casa com quintal murado',
  'Apartamento',
  'Sítio / Chácara cercada',
  'Casa com acesso à rua',
]

export const ESCAPE_SAFETY_OPTIONS = [
  'Totalmente telado e portão fechado',
  'Muros altos e portão sem frestas',
  'Janelas/sacada com rede de proteção',
  'Comprometo-me a instalar telas/fechamento',
]

export const OTHER_ANIMALS_OPTIONS = [
  'Não possuo outros animais',
  'Sim, cães dóceis e vacinados',
  'Sim, gatos testados e vacinados',
  'Sim, cães e gatos sociáveis',
]

export const PET_ENVIRONMENT_OPTIONS = [
  'Livre dentro de casa',
  'Acesso interno e quintal coberto',
]

export const ADOPTION_TERM_CLAUSES = [
  'Comprometo-me a oferecer alimentação adequada, abrigo seguro, água fresca e acompanhamento veterinário periódico.',
  'Declaro estar ciente de que o animal jamais poderá ser mantido acorrentado, em espaço insalubre ou submetido a maus-tratos.',
  'Autorizo o acompanhamento pós-adoção pela equipe do VoluntariadPET por meio de fotos, vídeos ou visita agendada.',
  'Em caso de impossibilidade superveniente de manter a guarda, comprometo-me a contatar a ONG antes de qualquer repasse a terceiros.',
]

export function formatCpf(rawValue) {
  const digits = String(rawValue ?? '')
    .replace(/\D/g, '')
    .slice(0, 11)

  if (digits.length <= 3) return digits
  if (digits.length <= 6) return `${digits.slice(0, 3)}.${digits.slice(3)}`
  if (digits.length <= 9) {
    return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`
  }
  return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9, 11)}`
}

// Implementação síncrona de SHA-256 (FIPS 180-4) para geração imediata do hash de 64 caracteres hexadecimais
const SHA256_K = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1,
  0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3,
  0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786,
  0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147,
  0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13,
  0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b,
  0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a,
  0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
  0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]

function rotr(n, x) {
  return (x >>> n) | (x << (32 - n))
}

export function computeSha256Hex(message) {
  const bytes = new TextEncoder().encode(String(message ?? ''))
  const bitLen = bytes.length * 8

  const totalLen = Math.ceil((bytes.length + 9) / 64) * 64
  const padded = new Uint8Array(totalLen)
  padded.set(bytes)
  padded[bytes.length] = 0x80

  const view = new DataView(padded.buffer)
  view.setUint32(totalLen - 8, Math.floor(bitLen / 0x100000000), false)
  view.setUint32(totalLen - 4, bitLen >>> 0, false)

  let h0 = 0x6a09e667
  let h1 = 0xbb67ae85
  let h2 = 0x3c6ef372
  let h3 = 0xa54ff53a
  let h4 = 0x510e527f
  let h5 = 0x9b05688c
  let h6 = 0x1f83d9ab
  let h7 = 0x5be0cd19

  const w = new Uint32Array(64)

  for (let offset = 0; offset < totalLen; offset += 64) {
    for (let i = 0; i < 16; i += 1) {
      w[i] = view.getUint32(offset + i * 4, false)
    }
    for (let i = 16; i < 64; i += 1) {
      const s0 = rotr(7, w[i - 15]) ^ rotr(18, w[i - 15]) ^ (w[i - 15] >>> 3)
      const s1 = rotr(17, w[i - 2]) ^ rotr(19, w[i - 2]) ^ (w[i - 2] >>> 10)
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0
    }

    let a = h0
    let b = h1
    let c = h2
    let d = h3
    let e = h4
    let f = h5
    let g = h6
    let h = h7

    for (let i = 0; i < 64; i += 1) {
      const S1 = rotr(6, e) ^ rotr(11, e) ^ rotr(25, e)
      const ch = (e & f) ^ (~e & g)
      const temp1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0
      const S0 = rotr(2, a) ^ rotr(13, a) ^ rotr(22, a)
      const maj = (a & b) ^ (a & c) ^ (b & c)
      const temp2 = (S0 + maj) >>> 0

      h = g
      g = f
      f = e
      e = (d + temp1) >>> 0
      d = c
      c = b
      b = a
      a = (temp1 + temp2) >>> 0
    }

    h0 = (h0 + a) >>> 0
    h1 = (h1 + b) >>> 0
    h2 = (h2 + c) >>> 0
    h3 = (h3 + d) >>> 0
    h4 = (h4 + e) >>> 0
    h5 = (h5 + f) >>> 0
    h6 = (h6 + g) >>> 0
    h7 = (h7 + h) >>> 0
  }

  return [h0, h1, h2, h3, h4, h5, h6, h7]
    .map((val) => val.toString(16).padStart(8, '0'))
    .join('')
}

export const INITIAL_FAIR_PENS = [
  {
    id: 'baia-01',
    number: '01',
    name: 'Área Filhotes e Dóceis',
    qrCodeUrl: 'https://voluntariadpet.org/feira/baia-01',
    animals: [
      {
        id: 'pen-pet-1',
        animalId: 'pet-pipoca',
        photo: pipocaImg,
        name: 'Pipoca',
        species: 'Cachorro',
        sex: 'Fêmea',
        size: 'Porte médio',
        weight: '11,5 kg',
        differentiation: 'Bandana verde · Pelagem dourada clara',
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
        id: 'pen-pet-2',
        animalId: 'pet-luna',
        photo: lunaImg,
        name: 'Luna',
        species: 'Cachorro',
        sex: 'Fêmea',
        size: 'Porte pequeno',
        weight: '5,2 kg',
        differentiation: 'Coleira vermelha · Pelagem caramelo com focinho escuro',
        story:
          'Filhote resgatada de abandono em lote vago. Brincalhona, sociável com outros cães e cheia de energia.',
        healthChecklist: [
          'Vacina múltipla (V8/V10 ou V4/V5)',
          'Vermifugado(a)',
        ],
      },
    ],
  },
  {
    id: 'baia-02',
    number: '02',
    name: 'Espaço Felinos',
    qrCodeUrl: 'https://voluntariadpet.org/feira/baia-02',
    animals: [
      {
        id: 'pen-pet-3',
        animalId: 'pet-thor',
        photo: thorImg,
        name: 'Thor',
        species: 'Gato',
        sex: 'Macho',
        size: 'Porte pequeno',
        weight: '3,8 kg',
        differentiation: 'Coleira azul com guizo · Pelagem tigrada acinzentada',
        story:
          'Encontrado em uma caixa perto de um comércio. Calmo, usa caixa de areia perfeitamente e adora sachê.',
        healthChecklist: [
          'FIV/FeLV negativo',
          'Vermifugado(a)',
          'Antipulgas e carrapatos',
        ],
      },
      {
        id: 'pen-pet-4',
        animalId: 'pet-amora',
        photo: null,
        name: 'Amora',
        species: 'Gato',
        sex: 'Fêmea',
        size: 'Porte pequeno',
        weight: '2,9 kg',
        differentiation: 'Coleira lilás · Pelagem preta com mancha branca no peito',
        story:
          'Gatinha jovem resgatada de telhado. Muito mansa, ronrona no colo e convive bem com outros felinos.',
        healthChecklist: [
          'Castrado(a)',
          'FIV/FeLV negativo',
          'Vermifugado(a)',
        ],
      },
    ],
  },
  {
    id: 'baia-03',
    number: '03',
    name: '',
    qrCodeUrl: 'https://voluntariadpet.org/feira/baia-03',
    animals: [
      {
        id: 'pen-pet-5',
        animalId: 'pet-caramelo',
        photo: null,
        name: 'Caramelo',
        species: 'Cachorro',
        sex: 'Macho',
        size: 'Porte médio',
        weight: '14,0 kg',
        differentiation: 'Coleira amarela · Pelagem caramelo e patinhas brancas',
        story:
          'Resgatado no bairro Todos os Santos após chuva forte. Tranquilo, obediente e ótimo companheiro.',
        healthChecklist: [
          'Castrado(a)',
          'Leishmaniose negativo',
          'Vacina antirrábica',
          'Vermifugado(a)',
        ],
      },
    ],
  },
]

export const INITIAL_FAIR_ADOPTED_PETS = [
  {
    id: 'adopted-1',
    animalId: 'pet-bento',
    photo: null,
    name: 'Bento',
    species: 'Cachorro',
    sex: 'Macho',
    size: 'Porte pequeno',
    weight: '7,4 kg',
    differentiation: 'Bandana azul marinho · Pelagem branca com orelhas marrons',
    penLabel: 'Cercadinho 01 · Área Filhotes e Dóceis',
    adoptedAt: 'Hoje às 11:40',
    term: {
      protocol: 'TERMO-2026-0194',
      signedAt: '22/11/2026 às 11:40',
      adopterName: 'Mariana Ribeiro Souza',
      adopterCpf: '124.482.916-08',
      adopterPhone: '+55 (38) 99814-2201',
      adopterAddress: 'Rua Doutor Veloso, 412 · Bairro Ibituruna, Montes Claros/MG',
      staffResponsible: 'Marina Costa (Equipe VoluntariadPET)',
      signatureText: 'Mariana Ribeiro Souza',
      signatureDataUrl: null,
      verificationHash:
        '9f4a88c1e3b074d2a61c590f82b31e77d0459a2c6b8e11047d3f2a9c50b81e24',
      healthSummary: 'Castrado, vacinado (V10 + Antirrábica) e vermifugado',
      comfortAnswers: {
        housingType: 'Casa com quintal murado',
        escapeSafety: 'Muros altos e portão sem frestas',
        otherAnimals: 'Sim, cães dóceis e vacinados',
        environment: 'Acesso interno e quintal coberto',
      },
    },
  },
  {
    id: 'adopted-2',
    animalId: 'pet-nina',
    photo: null,
    name: 'Nina',
    species: 'Gato',
    sex: 'Fêmea',
    size: 'Porte pequeno',
    weight: '3,1 kg',
    differentiation: 'Coleira rosa · Pelagem escaminha (preto e laranja)',
    penLabel: 'Cercadinho 02 · Espaço Felinos',
    adoptedAt: 'Hoje às 13:15',
    term: {
      protocol: 'TERMO-2026-0195',
      signedAt: '22/11/2026 às 13:15',
      adopterName: 'Lucas Andrade Martins',
      adopterCpf: '098.735.106-42',
      adopterPhone: '+55 (38) 99105-7743',
      adopterAddress: 'Av. Mestra Fininha, 1280 · Ap 302, Morada do Sol, Montes Claros/MG',
      staffResponsible: 'Marina Costa (Equipe VoluntariadPET)',
      signatureText: 'Lucas Andrade Martins',
      signatureDataUrl: null,
      verificationHash:
        '3d1e52b9c740a8f162d904e5b18c37a4f092d8e61c4b73a59e0d2f184c6b7931',
      healthSummary: 'Castrada, teste FIV/FeLV negativo e antipulgas em dia',
      comfortAnswers: {
        housingType: 'Apartamento',
        escapeSafety: 'Janelas/sacada com rede de proteção',
        otherAnimals: 'Não possuo outros animais',
        environment: 'Livre dentro de casa',
      },
    },
  },
]

function isFinderCell(row, col, top, left) {
  const r = row - top
  const c = col - left
  if (r < 0 || r > 6 || c < 0 || c > 6) return null
  if (r === 0 || r === 6 || c === 0 || c === 6) return true
  if (r >= 2 && r <= 4 && c >= 2 && c <= 4) return true
  return false
}

export function buildQrMatrix(seedText) {
  const size = 21
  let hash = 2166136261
  for (let i = 0; i < seedText.length; i += 1) {
    hash ^= seedText.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }

  const rows = []
  for (let r = 0; r < size; r += 1) {
    const row = []
    for (let c = 0; c < size; c += 1) {
      if (
        (r === 7 && (c <= 7 || c >= size - 8)) ||
        (c === 7 && (r <= 7 || r >= size - 8)) ||
        (r === size - 8 && c <= 7) ||
        (c === size - 8 && r <= 7)
      ) {
        row.push(false)
        continue
      }

      const tl = isFinderCell(r, c, 0, 0)
      if (tl !== null) {
        row.push(tl)
        continue
      }

      const tr = isFinderCell(r, c, 0, size - 7)
      if (tr !== null) {
        row.push(tr)
        continue
      }

      const bl = isFinderCell(r, c, size - 7, 0)
      if (bl !== null) {
        row.push(bl)
        continue
      }

      if (r === 6) {
        row.push(c % 2 === 0)
        continue
      }
      if (c === 6) {
        row.push(r % 2 === 0)
        continue
      }

      const cellSeed = Math.imul(r * 31 + c * 17 + 13, hash)
      row.push((cellSeed & 3) !== 0 && (cellSeed & 2) === 2)
    }
    rows.push(row)
  }

  return rows
}
