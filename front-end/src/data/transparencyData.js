// Dados de Transparência, Prestação de Contas Mensal e Gerador de Pix BR Code (EMV QRCPS-MPM) + QR Code ISO/IEC 18004

export const ONG_PIX_CNPJ = '12.345.678/0001-90'
export const ONG_PIX_KEY_DIGITS = '12345678000190'
export const ONG_PIX_BENEFICIARY = 'VOLUNTARIADPET ASSOCIACAO'
export const ONG_PIX_CITY = 'MONTES CLAROS'
export const ONG_PIX_TXID = 'DOACAOPET2026'

function emvField(id, value) {
  const str = String(value ?? '')
  const len = str.length.toString().padStart(2, '0')
  return `${id}${len}${str}`
}

// CRC16-CCITT (0xFFFF, polinômio 0x1021) exigido pelo Banco Central no BR Code Pix
function computeCrc16Ccitt(payload) {
  let crc = 0xffff
  for (let i = 0; i < payload.length; i += 1) {
    crc ^= payload.charCodeAt(i) << 8
    for (let bit = 0; bit < 8; bit += 1) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff
      } else {
        crc = (crc << 1) & 0xffff
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0')
}

export function buildPixBrCodePayload({
  pixKey = ONG_PIX_KEY_DIGITS,
  merchantName = ONG_PIX_BENEFICIARY,
  merchantCity = ONG_PIX_CITY,
  txid = ONG_PIX_TXID,
  amount = null,
} = {}) {
  const cleanName = merchantName.slice(0, 25)
  const cleanCity = merchantCity.slice(0, 15)
  const cleanTxid = txid.slice(0, 25) || '***'

  const merchantAccountInfo = emvField(
    '26',
    `${emvField('00', 'br.gov.bcb.pix')}${emvField('01', pixKey)}`,
  )

  const amountField =
    typeof amount === 'number' && Number.isFinite(amount) && amount > 0
      ? emvField('54', amount.toFixed(2))
      : ''

  const additionalDataField = emvField('62', emvField('05', cleanTxid))

  const basePayload = [
    emvField('00', '01'),
    merchantAccountInfo,
    emvField('52', '0000'),
    emvField('53', '986'),
    amountField,
    emvField('58', 'BR'),
    emvField('59', cleanName),
    emvField('60', cleanCity),
    additionalDataField,
    '6304',
  ].join('')

  return `${basePayload}${computeCrc16Ccitt(basePayload)}`
}

export const ONG_PIX_BR_CODE = buildPixBrCodePayload()

// Codificador QR Code real ISO/IEC 18004 (Byte mode, Nível L, Versão 5 -> 37x37 módulos)
// Permite leitura real pela câmera dos aplicativos bancários (Pix QR Code)
const QR_VERSION = 5
const QR_SIZE = 37
const QR_TOTAL_CODEWORDS = 134
const QR_EC_CODEWORDS = 26
const QR_DATA_CODEWORDS = QR_TOTAL_CODEWORDS - QR_EC_CODEWORDS // 108 bytes
const QR_ALIGNMENT_CENTERS = [6, 30]

const GF_EXP = new Uint8Array(512)
const GF_LOG = new Uint8Array(256)

;(function initGaloisField() {
  let x = 1
  for (let i = 0; i < 255; i += 1) {
    GF_EXP[i] = x
    GF_LOG[x] = i
    x <<= 1
    if (x & 0x100) {
      x ^= 0x11d
    }
  }
  for (let i = 255; i < 512; i += 1) {
    GF_EXP[i] = GF_EXP[i - 255]
  }
})()

function gfMul(a, b) {
  if (a === 0 || b === 0) return 0
  return GF_EXP[GF_LOG[a] + GF_LOG[b]]
}

function gfPolyMul(p, q) {
  const out = new Uint8Array(p.length + q.length - 1)
  for (let j = 0; j < q.length; j += 1) {
    for (let i = 0; i < p.length; i += 1) {
      out[i + j] ^= gfMul(p[i], q[j])
    }
  }
  return out
}

function buildRsGeneratorPoly(degree) {
  let g = new Uint8Array([1])
  for (let i = 0; i < degree; i += 1) {
    g = gfPolyMul(g, new Uint8Array([1, GF_EXP[i]]))
  }
  return g
}

function computeReedSolomonEc(dataBytes, ecLen) {
  const generator = buildRsGeneratorPoly(ecLen)
  const msg = new Uint8Array(dataBytes.length + ecLen)
  msg.set(dataBytes)

  for (let i = 0; i < dataBytes.length; i += 1) {
    const coef = msg[i]
    if (coef !== 0) {
      for (let j = 1; j < generator.length; j += 1) {
        msg[i + j] ^= gfMul(generator[j], coef)
      }
    }
  }

  return msg.slice(dataBytes.length)
}

function encodeQrDataCodewords(text) {
  const utf8 = new TextEncoder().encode(String(text ?? ''))
  const bits = []

  function pushBits(val, len) {
    for (let i = len - 1; i >= 0; i -= 1) {
      bits.push((val >>> i) & 1)
    }
  }

  // Modo Byte (0100) + Tamanho em 8 bits (Versão 1-9)
  pushBits(0b0100, 4)
  pushBits(utf8.length, 8)

  for (let i = 0; i < utf8.length; i += 1) {
    pushBits(utf8[i], 8)
  }

  const maxBits = QR_DATA_CODEWORDS * 8
  const terminator = Math.min(4, Math.max(0, maxBits - bits.length))
  pushBits(0, terminator)

  while (bits.length % 8 !== 0) {
    bits.push(0)
  }

  const codewords = new Uint8Array(QR_DATA_CODEWORDS)
  let byteIdx = 0
  for (let i = 0; i < bits.length && byteIdx < QR_DATA_CODEWORDS; i += 8) {
    let b = 0
    for (let bit = 0; bit < 8; bit += 1) {
      b = (b << 1) | (bits[i + bit] ?? 0)
    }
    codewords[byteIdx] = b
    byteIdx += 1
  }

  const pads = [0xec, 0x11]
  let padIdx = 0
  while (byteIdx < QR_DATA_CODEWORDS) {
    codewords[byteIdx] = pads[padIdx % 2]
    padIdx += 1
    byteIdx += 1
  }

  return codewords
}

function computeBchFormatInfo(ecLevelBits, maskPattern) {
  const data = (ecLevelBits << 3) | maskPattern
  let d = data << 10
  const poly = 0b10100110111
  for (let i = 14; i >= 10; i -= 1) {
    if ((d >>> i) & 1) {
      d ^= poly << (i - 10)
    }
  }
  return ((data << 10) | d) ^ 0b101010000010010
}

export function buildRealQrCodeMatrix(payloadText = ONG_PIX_BR_CODE) {
  const dataCw = encodeQrDataCodewords(payloadText)
  const ecCw = computeReedSolomonEc(dataCw, QR_EC_CODEWORDS)

  const allCodewords = new Uint8Array(QR_TOTAL_CODEWORDS)
  allCodewords.set(dataCw, 0)
  allCodewords.set(ecCw, dataCw.length)

  const matrix = Array.from({ length: QR_SIZE }, () =>
    Array(QR_SIZE).fill(false),
  )
  const isFunction = Array.from({ length: QR_SIZE }, () =>
    Array(QR_SIZE).fill(false),
  )

  function setFunctionModule(r, c, dark) {
    if (r >= 0 && r < QR_SIZE && c >= 0 && c < QR_SIZE) {
      matrix[r][c] = Boolean(dark)
      isFunction[r][c] = true
    }
  }

  function placeFinderPattern(top, left) {
    for (let dr = -1; dr <= 7; dr += 1) {
      for (let dc = -1; dc <= 7; dc += 1) {
        const r = top + dr
        const c = left + dc
        if (r < 0 || r >= QR_SIZE || c < 0 || c >= QR_SIZE) continue
        const inOuter =
          dr >= 0 &&
          dr <= 6 &&
          dc >= 0 &&
          dc <= 6 &&
          (dr === 0 || dr === 6 || dc === 0 || dc === 6)
        const inInner = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4
        setFunctionModule(r, c, inOuter || inInner)
      }
    }
  }

  placeFinderPattern(0, 0)
  placeFinderPattern(0, QR_SIZE - 7)
  placeFinderPattern(QR_SIZE - 7, 0)

  // Timing patterns
  for (let i = 8; i < QR_SIZE - 8; i += 1) {
    setFunctionModule(6, i, i % 2 === 0)
    setFunctionModule(i, 6, i % 2 === 0)
  }

  // Alignment patterns
  for (const cr of QR_ALIGNMENT_CENTERS) {
    for (const cc of QR_ALIGNMENT_CENTERS) {
      if (isFunction[cr][cc]) continue
      for (let dr = -2; dr <= 2; dr += 1) {
        for (let dc = -2; dc <= 2; dc += 1) {
          const dist = Math.max(Math.abs(dr), Math.abs(dc))
          setFunctionModule(cr + dr, cc + dc, dist === 2 || dist === 0)
        }
      }
    }
  }

  // Dark module
  setFunctionModule(4 * QR_VERSION + 9, 8, true)

  // Reserve format info areas
  for (let i = 0; i <= 8; i += 1) {
    if (!isFunction[8][i]) setFunctionModule(8, i, false)
    if (!isFunction[i][8]) setFunctionModule(i, 8, false)
  }
  for (let i = 0; i < 8; i += 1) {
    if (!isFunction[8][QR_SIZE - 1 - i]) {
      setFunctionModule(8, QR_SIZE - 1 - i, false)
    }
    if (!isFunction[QR_SIZE - 1 - i][8]) {
      setFunctionModule(QR_SIZE - 1 - i, 8, false)
    }
  }

  // Place data bits in upward/downward 2-column zig-zag
  let bitIdx = 0
  const totalBits = allCodewords.length * 8
  let upward = true

  for (let right = QR_SIZE - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5
    for (let vert = 0; vert < QR_SIZE; vert += 1) {
      const r = upward ? QR_SIZE - 1 - vert : vert
      for (let j = 0; j < 2; j += 1) {
        const c = right - j
        if (!isFunction[r][c]) {
          let dark = false
          if (bitIdx < totalBits) {
            const byte = allCodewords[bitIdx >>> 3]
            dark = ((byte >>> (7 - (bitIdx & 7))) & 1) === 1
            bitIdx += 1
          }
          // Mask pattern 0: (r + c) % 2 === 0
          if ((r + c) % 2 === 0) {
            dark = !dark
          }
          matrix[r][c] = dark
        }
      }
    }
    upward = !upward
  }

  // Write Format Information (Level L = 01, Mask 0 = 000)
  const formatBits = computeBchFormatInfo(0b01, 0)

  for (let i = 0; i <= 5; i += 1) {
    matrix[8][i] = ((formatBits >>> i) & 1) === 1
  }
  matrix[8][7] = ((formatBits >>> 6) & 1) === 1
  matrix[8][8] = ((formatBits >>> 7) & 1) === 1
  matrix[7][8] = ((formatBits >>> 8) & 1) === 1
  for (let i = 9; i < 15; i += 1) {
    matrix[14 - i][8] = ((formatBits >>> i) & 1) === 1
  }

  for (let i = 0; i < 8; i += 1) {
    matrix[8][QR_SIZE - 1 - i] = ((formatBits >>> i) & 1) === 1
  }
  for (let i = 8; i < 15; i += 1) {
    matrix[QR_SIZE - 15 + i][8] = ((formatBits >>> i) & 1) === 1
  }

  return matrix
}

// Relatórios mensais de Prestação de Contas para filtro por mês na Transparência
export const MONTHLY_TRANSPARENCY_REPORTS = [
  {
    id: '2026-11',
    shortLabel: 'Nov/2026',
    monthLabel: 'Novembro de 2026',
    updatedAt: 'Atualizado hoje às 18:40',
    auditStatus: '100% dos cupons fiscais conferidos e auditados',
    summary: {
      previousBalance: 1480.0,
      totalIncome: 9840.0,
      totalExpenses: 8795.5,
      currentBalance: 2524.5,
      donorsCount: 114,
      animalsHelpedCount: 47,
      bankFeesTotal: 0,
    },
    allocationBreakdown: [
      {
        id: 'alloc-racao',
        label: 'Ração, sachês e suplementação nutricional',
        amount: 4680.0,
        percentage: 53,
      },
      {
        id: 'alloc-vet',
        label: 'Medicamentos, vacinas V10/V5 e antiparasitários',
        amount: 2645.5,
        percentage: 30,
      },
      {
        id: 'alloc-castracao',
        label: 'Castrações, exames FIV/FeLV e internações',
        amount: 1470.0,
        percentage: 17,
      },
      {
        id: 'alloc-taxas',
        label: 'Taxas bancárias, comissões ou intermediários',
        amount: 0.0,
        percentage: 0,
      },
    ],
    expenses: [
      {
        id: 'exp-01',
        date: '22/11/2026',
        category: 'Ração e Nutrição',
        categoryKey: 'racao',
        title: '18 sacos de Ração Super Premium 15kg (Cães e Filhotes)',
        supplier: 'AgroPet Norte Distribuidora LTDA',
        supplierCnpj: '24.819.302/0001-44',
        invoiceCode: 'NF-e #000.418.920',
        destination: 'Distribuído entre 9 Lares Temporários (31 cães acolhidos)',
        amount: 2890.0,
        verifiedBy: 'Marina Costa · Equipe Financeira',
        receiptItems: [
          '12x Ração Cães Adultos 15kg — R$ 1.980,00',
          '6x Ração Filhotes 15kg — R$ 910,00',
        ],
      },
      {
        id: 'exp-02',
        date: '19/11/2026',
        category: 'Medicamentos e Vacinas',
        categoryKey: 'medicamentos',
        title: 'Lote de Vacinas V10, Antirrábica, Vermífugos e Bravecto',
        supplier: 'VetFarma Suprimentos Veterinários',
        supplierCnpj: '17.502.118/0001-09',
        invoiceCode: 'NF-e #000.109.541',
        destination:
          'Imunização dos animais da Feira de Adoção e recém-resgatados',
        amount: 1645.5,
        verifiedBy: 'Dr. Rafael Mendes (CRMV-MG 19.402)',
        receiptItems: [
          '25x Doses Vacina Polivalente Importada — R$ 950,00',
          '15x Antipulgas e Carrapatos Mastigável — R$ 485,50',
          '10x Caixas Vermífugo Amplo Espectro — R$ 210,00',
        ],
      },
      {
        id: 'exp-03',
        date: '15/11/2026',
        category: 'Clínica e Castração',
        categoryKey: 'veterinario',
        title:
          'Mutirão de 7 Castrações + 8 Testes Rápidos FIV/FeLV e Leishmaniose',
        supplier: 'Clínica Veterinária São Francisco de Assis',
        supplierCnpj: '08.941.773/0001-62',
        invoiceCode: 'NFS-e #2026/004812',
        destination:
          'Preparo sanitário de Pipoca, Thor, Amora, Caramelo e +4 animais',
        amount: 1470.0,
        verifiedBy: 'Dra. Camila Pires (CRMV-MG 14.880)',
        receiptItems: [
          '7x Procedimentos cirúrgicos de castração com medicação pós — R$ 1.050,00',
          '8x Testes rápidos FIV/FeLV + DPP Leishmaniose — R$ 420,00',
        ],
      },
      {
        id: 'exp-04',
        date: '10/11/2026',
        category: 'Ração e Nutrição',
        categoryKey: 'racao',
        title: 'Ração Felinos Castrados 10kg, Sachês Úmidos e Areia Higiênica',
        supplier: 'Casa do Criador Montes Claros',
        supplierCnpj: '31.405.882/0001-15',
        invoiceCode: 'NFC-e #000.089.312',
        destination: 'Lares temporários de felinos (16 gatos acolhidos)',
        amount: 1790.0,
        verifiedBy: 'Marina Costa · Equipe Financeira',
        receiptItems: [
          '8x Ração Gatos Castrados 10,1kg — R$ 1.280,00',
          '120x Sachês úmidos recuperação nutricional — R$ 310,00',
          '10x Pacotes Areia Biodegradável 12kg — R$ 200,00',
        ],
      },
      {
        id: 'exp-05',
        date: '05/11/2026',
        category: 'Medicamentos e Vacinas',
        categoryKey: 'medicamentos',
        title: 'Antibióticos, Colírios, Soro Ringer e Curativos de Resgate',
        supplier: 'Farmácia Veterinária Vida Animal',
        supplierCnpj: '11.290.654/0001-81',
        invoiceCode: 'NF-e #000.064.118',
        destination:
          'Tratamento de 5 animais resgatados com desidratação e dermatite',
        amount: 1000.0,
        verifiedBy: 'Dr. Rafael Mendes (CRMV-MG 19.402)',
        receiptItems: [
          'Kit antibióticos Doxiciclina e Cefalexina — R$ 440,00',
          'Shampoos terapêuticos, pomadas cicatrizantes e gazes — R$ 360,00',
          'Caixas de fluidoterapia e vitaminas — R$ 200,00',
        ],
      },
    ],
    recentIncomes: [
      {
        id: 'inc-01',
        date: '22/11/2026',
        source: 'Doações via Pix (68 apoiadores na semana)',
        note: 'Conta CNPJ · Taxa R$ 0,00',
        amount: 3420.0,
      },
      {
        id: 'inc-02',
        date: '16/11/2026',
        source: 'Cotas mensais de apadrinhamento (32 padrinhos ativos)',
        note: 'Fundo dedicado a ração e vacinas',
        amount: 3840.0,
      },
      {
        id: 'inc-03',
        date: '08/11/2026',
        source: 'Campanha Pix Emergencial · Resgate e Castração',
        note: '14 doações diretas via QR Code Pix',
        amount: 2580.0,
      },
    ],
  },
  {
    id: '2026-10',
    shortLabel: 'Out/2026',
    monthLabel: 'Outubro de 2026',
    updatedAt: 'Fechamento auditado em 31/10/2026',
    auditStatus: '100% dos cupons fiscais conferidos e auditados',
    summary: {
      previousBalance: 1120.0,
      totalIncome: 8650.0,
      totalExpenses: 8290.0,
      currentBalance: 1480.0,
      donorsCount: 98,
      animalsHelpedCount: 41,
      bankFeesTotal: 0,
    },
    allocationBreakdown: [
      {
        id: 'alloc-racao-10',
        label: 'Ração, sachês e suplementação nutricional',
        amount: 4310.0,
        percentage: 52,
      },
      {
        id: 'alloc-vet-10',
        label: 'Medicamentos, vacinas V10/V5 e antiparasitários',
        amount: 2320.0,
        percentage: 28,
      },
      {
        id: 'alloc-castracao-10',
        label: 'Castrações, exames FIV/FeLV e internações',
        amount: 1660.0,
        percentage: 20,
      },
      {
        id: 'alloc-taxas-10',
        label: 'Taxas bancárias, comissões ou intermediários',
        amount: 0.0,
        percentage: 0,
      },
    ],
    expenses: [
      {
        id: 'exp-10-01',
        date: '26/10/2026',
        category: 'Ração e Nutrição',
        categoryKey: 'racao',
        title: '16 sacos de Ração Cães Adultos e Filhotes 15kg',
        supplier: 'AgroPet Norte Distribuidora LTDA',
        supplierCnpj: '24.819.302/0001-44',
        invoiceCode: 'NF-e #000.397.104',
        destination: 'Abastecimento mensal de 8 Lares Temporários',
        amount: 2610.0,
        verifiedBy: 'Marina Costa · Equipe Financeira',
        receiptItems: [
          '11x Ração Cães Adultos 15kg — R$ 1.815,00',
          '5x Ração Filhotes 15kg — R$ 795,00',
        ],
      },
      {
        id: 'exp-10-02',
        date: '18/10/2026',
        category: 'Clínica e Castração',
        categoryKey: 'veterinario',
        title: '8 Castrações + Internação e Cirurgia Ortopédica de Resgate',
        supplier: 'Clínica Veterinária São Francisco de Assis',
        supplierCnpj: '08.941.773/0001-62',
        invoiceCode: 'NFS-e #2026/004389',
        destination: 'Mutirão mensal de esterilização e resgate do cão Bento',
        amount: 1660.0,
        verifiedBy: 'Dra. Camila Pires (CRMV-MG 14.880)',
        receiptItems: [
          '8x Procedimentos de castração com medicação — R$ 1.200,00',
          'Internação 48h + Raio-X e imobilização — R$ 460,00',
        ],
      },
      {
        id: 'exp-10-03',
        date: '11/10/2026',
        category: 'Medicamentos e Vacinas',
        categoryKey: 'medicamentos',
        title: 'Reposição de Vacinas Múltiplas, Vermífugos e Antipulgas',
        supplier: 'VetFarma Suprimentos Veterinários',
        supplierCnpj: '17.502.118/0001-09',
        invoiceCode: 'NF-e #000.102.880',
        destination: 'Protocolo sanitário dos animais encaminhados para feira',
        amount: 2320.0,
        verifiedBy: 'Dr. Rafael Mendes (CRMV-MG 19.402)',
        receiptItems: [
          '30x Doses Vacinas V10 e V5 — R$ 1.380,00',
          '22x Pipetas Antipulgas e Carrapatos — R$ 640,00',
          '15x Caixas de Vermífugo e Giardicida — R$ 300,00',
        ],
      },
      {
        id: 'exp-10-04',
        date: '04/10/2026',
        category: 'Ração e Nutrição',
        categoryKey: 'racao',
        title: 'Ração Gatos Castrados, Sachês e Granulado Higiênico',
        supplier: 'Casa do Criador Montes Claros',
        supplierCnpj: '31.405.882/0001-15',
        invoiceCode: 'NFC-e #000.084.910',
        destination: 'Manutenção dos felinos acolhidos em LTs',
        amount: 1700.0,
        verifiedBy: 'Marina Costa · Equipe Financeira',
        receiptItems: [
          '8x Ração Gatos Castrados 10,1kg — R$ 1.240,00',
          '100x Sachês úmidos felinos — R$ 270,00',
          '10x Areia higiênica biodegradável — R$ 190,00',
        ],
      },
    ],
    recentIncomes: [
      {
        id: 'inc-10-01',
        date: '28/10/2026',
        source: 'Doações via Pix (89 apoiadores no mês)',
        note: 'Conta CNPJ · Taxa R$ 0,00',
        amount: 5050.0,
      },
      {
        id: 'inc-10-02',
        date: '15/10/2026',
        source: 'Cotas mensais de apadrinhamento (30 padrinhos ativos)',
        note: 'Fundo dedicado a ração e vacinas',
        amount: 3600.0,
      },
    ],
  },
  {
    id: '2026-09',
    shortLabel: 'Set/2026',
    monthLabel: 'Setembro de 2026',
    updatedAt: 'Fechamento auditado em 30/09/2026',
    auditStatus: '100% dos cupons fiscais conferidos e auditados',
    summary: {
      previousBalance: 890.0,
      totalIncome: 7920.0,
      totalExpenses: 7690.0,
      currentBalance: 1120.0,
      donorsCount: 86,
      animalsHelpedCount: 38,
      bankFeesTotal: 0,
    },
    allocationBreakdown: [
      {
        id: 'alloc-racao-09',
        label: 'Ração, sachês e suplementação nutricional',
        amount: 4150.0,
        percentage: 54,
      },
      {
        id: 'alloc-vet-09',
        label: 'Medicamentos, vacinas V10/V5 e antiparasitários',
        amount: 2150.0,
        percentage: 28,
      },
      {
        id: 'alloc-castracao-09',
        label: 'Castrações, exames FIV/FeLV e internações',
        amount: 1390.0,
        percentage: 18,
      },
      {
        id: 'alloc-taxas-09',
        label: 'Taxas bancárias, comissões ou intermediários',
        amount: 0.0,
        percentage: 0,
      },
    ],
    expenses: [
      {
        id: 'exp-09-01',
        date: '24/09/2026',
        category: 'Ração e Nutrição',
        categoryKey: 'racao',
        title: '22 sacos de Ração Cães e Gatos + Suplemento para Filhotes',
        supplier: 'AgroPet Norte Distribuidora LTDA',
        supplierCnpj: '24.819.302/0001-44',
        invoiceCode: 'NF-e #000.371.512',
        destination: 'Distribuído entre 7 Lares Temporários ativos',
        amount: 4150.0,
        verifiedBy: 'Marina Costa · Equipe Financeira',
        receiptItems: [
          '15x Ração Cães Adultos 15kg — R$ 2.475,00',
          '7x Ração Gatos Castrados 10kg — R$ 1.120,00',
          'Latas de leite sucedâneo e vitaminas filhotes — R$ 555,00',
        ],
      },
      {
        id: 'exp-09-02',
        date: '14/09/2026',
        category: 'Medicamentos e Vacinas',
        categoryKey: 'medicamentos',
        title: 'Compra de Vacinas, Antibióticos e Testes Rápidos',
        supplier: 'Farmácia Veterinária Vida Animal',
        supplierCnpj: '11.290.654/0001-81',
        invoiceCode: 'NF-e #000.058.301',
        destination: 'Atendimento clínico dos resgates de setembro',
        amount: 2150.0,
        verifiedBy: 'Dr. Rafael Mendes (CRMV-MG 19.402)',
        receiptItems: [
          '24x Doses Vacina Polivalente — R$ 1.080,00',
          'Medicamentos antimicrobianos e anti-inflamatórios — R$ 650,00',
          '12x Testes rápidos FIV/FeLV e Leishmaniose — R$ 420,00',
        ],
      },
      {
        id: 'exp-09-03',
        date: '07/09/2026',
        category: 'Clínica e Castração',
        categoryKey: 'veterinario',
        title: 'Mutirão de 9 Castrações (Fêmeas e Machos Resgatados)',
        supplier: 'Clínica Veterinária São Francisco de Assis',
        supplierCnpj: '08.941.773/0001-62',
        invoiceCode: 'NFS-e #2026/003914',
        destination: 'Esterilização antes da Feira de Adoção da Praça Central',
        amount: 1390.0,
        verifiedBy: 'Dra. Camila Pires (CRMV-MG 14.880)',
        receiptItems: [
          '9x Cirurgias de castração com kit pós-operatório — R$ 1.390,00',
        ],
      },
    ],
    recentIncomes: [
      {
        id: 'inc-09-01',
        date: '25/09/2026',
        source: 'Doações via Pix (62 apoiadores no mês)',
        note: 'Conta CNPJ · Taxa R$ 0,00',
        amount: 4680.0,
      },
      {
        id: 'inc-09-02',
        date: '12/09/2026',
        source: 'Cotas mensais de apadrinhamento (27 padrinhos ativos)',
        note: 'Fundo dedicado a ração e vacinas',
        amount: 3240.0,
      },
    ],
  },
]

export const MONTHLY_TRANSPARENCY_REPORT = MONTHLY_TRANSPARENCY_REPORTS[0]

export function formatBrlCurrency(value) {
  return Number(value ?? 0).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  })
}
