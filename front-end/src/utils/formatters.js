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

  const sign = cleaned.startsWith('-') ? '-' : ''
  const unsigned = cleaned.replace(/^[+-]/, '')
  if (!unsigned || !/^[\d.,]+$/.test(unsigned)) {
    return Number.NaN
  }

  const hasComma = unsigned.includes(',')
  const hasDot = unsigned.includes('.')

  let normalized = null
  if (!hasComma && !hasDot) {
    if (/^\d+$/.test(unsigned)) {
      normalized = unsigned
    }
  } else if (hasComma && hasDot) {
    // Formato BR "1.450,50" (milhar com ponto, decimal com vírgula)
    if (/^\d{1,3}(?:\.\d{3})+,\d{1,2}$/.test(unsigned)) {
      normalized = unsigned.replace(/\./g, '').replace(',', '.')
    } else if (/^\d{1,3}(?:,\d{3})+\.\d{1,2}$/.test(unsigned)) {
      // Formato internacional "1,450.50"
      normalized = unsigned.replace(/,/g, '')
    }
  } else if (hasComma) {
    if (/^\d+,\d{1,2}$/.test(unsigned)) {
      normalized = unsigned.replace(',', '.')
    } else if (/^\d{1,3}(?:,\d{3})+$/.test(unsigned)) {
      normalized = unsigned.replace(/,/g, '')
    }
  } else if (hasDot) {
    if (/^\d+\.\d{1,2}$/.test(unsigned)) {
      normalized = unsigned
    } else if (/^\d{1,3}(?:\.\d{3})+$/.test(unsigned)) {
      normalized = unsigned.replace(/\./g, '')
    }
  }

  if (normalized === null) {
    return Number.NaN
  }

  const parsed = Number(`${sign}${normalized}`)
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
  if (
    digits.length === 11 &&
    /^[\d.-]+$/.test(trimmed) &&
    (trimmed.includes('.') || isValidCpf(digits))
  ) {
    return 'CPF'
  }
  if (/^[+\d()\s-]+$/.test(trimmed) && digits.length >= 10 && digits.length <= 13) {
    return 'Telefone'
  }
  return 'Chave aleatória'
}
