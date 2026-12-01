/**
 * Faz o parse seguro de valores monetários em pt-BR ou formato decimal internacional.
 * Aceita: "150,50", "150.50", "1.450,00", "1450", "R$ 1.200,50".
 * Evita o bug de multiplicar "150.50" por 100x.
 */
export function parseBrlAmount(rawValue) {
  if (typeof rawValue === 'number') {
    return Number.isFinite(rawValue) ? rawValue : Number.NaN
  }
  const cleaned = String(rawValue ?? '')
    .replace(/R\$/gi, '')
    .replace(/\s+/g, '')
    .trim()

  if (!cleaned) return Number.NaN

  const hasComma = cleaned.includes(',')
  const hasDot = cleaned.includes('.')

  let normalized = cleaned
  if (hasComma && hasDot) {
    // Formato "1.450,50" (ponto milhar, vírgula decimal) ou "1,450.50"
    if (cleaned.lastIndexOf(',') > cleaned.lastIndexOf('.')) {
      normalized = cleaned.replace(/\./g, '').replace(',', '.')
    } else {
      normalized = cleaned.replace(/,/g, '')
    }
  } else if (hasComma) {
    normalized = cleaned.replace(',', '.')
  } else if (hasDot) {
    // Se tiver exatamente 1 ponto e 1-2 casas decimais (ex.: "150.50"), trata como decimal
    const parts = cleaned.split('.')
    if (parts.length === 2 && parts[1].length <= 2) {
      normalized = cleaned
    } else {
      normalized = cleaned.replace(/\./g, '')
    }
  }

  const parsed = Number.parseFloat(normalized)
  return Number.isFinite(parsed) ? parsed : Number.NaN
}

/**
 * Valida CPF brasileiro incluindo os 2 dígitos verificadores.
 */
export function isValidCpf(rawCpf) {
  const digits = String(rawCpf ?? '').replace(/\D/g, '')
  if (digits.length !== 11) return false
  if (/^(\d)\1{10}$/.test(digits)) return false

  let sum = 0
  for (let i = 0; i < 9; i += 1) {
    sum += Number(digits[i]) * (10 - i)
  }
  let check1 = (sum * 10) % 11
  if (check1 === 10) check1 = 0
  if (check1 !== Number(digits[9])) return false

  sum = 0
  for (let i = 0; i < 10; i += 1) {
    sum += Number(digits[i]) * (11 - i)
  }
  let check2 = (sum * 10) % 11
  if (check2 === 10) check2 = 0
  return check2 === Number(digits[10])
}

export function isValidHexColor(value) {
  return typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value.trim())
}

export function getPixKeyLabel(pixKey) {
  const trimmed = String(pixKey ?? '').trim()
  if (!trimmed) return 'Chave Pix'
  if (trimmed.includes('@')) return 'E-mail'
  const digits = trimmed.replace(/\D/g, '')
  if (digits.length === 14 && /^[\d./-]+$/.test(trimmed)) return 'CNPJ'
  if (digits.length === 11 && /^[\d.-]+$/.test(trimmed)) return 'CPF'
  if (/^[+\d()\s-]+$/.test(trimmed) && digits.length >= 10 && digits.length <= 13) {
    return 'Telefone'
  }
  return 'Chave aleatória'
}
