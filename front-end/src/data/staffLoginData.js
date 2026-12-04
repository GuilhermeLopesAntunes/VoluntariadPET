export const ONG_NAME = 'VoluntariadPET'

export const DEFAULT_DDI = '+55'

export const COUNTRY_DDIS = [
  { code: '+55', country: 'Brasil', short: 'BR' },
  { code: '+351', country: 'Portugal', short: 'PT' },
  { code: '+1', country: 'EUA / Canadá', short: 'US' },
  { code: '+54', country: 'Argentina', short: 'AR' },
  { code: '+598', country: 'Uruguai', short: 'UY' },
  { code: '+595', country: 'Paraguai', short: 'PY' },
  { code: '+56', country: 'Chile', short: 'CL' },
  { code: '+57', country: 'Colômbia', short: 'CO' },
  { code: '+34', country: 'Espanha', short: 'ES' },
  { code: '+44', country: 'Reino Unido', short: 'UK' },
]

export function formatWhatsAppNumber(rawValue, ddi = DEFAULT_DDI) {
  const allDigits = String(rawValue ?? '').replace(/\D/g, '')

  if (ddi !== '+55') {
    return allDigits.slice(0, 15)
  }

  const normalizedDigits =
    allDigits.length > 11 && allDigits.startsWith('55')
      ? allDigits.slice(2)
      : allDigits
  const digits = normalizedDigits.slice(0, 11)

  if (digits.length === 0) {
    return ''
  }
  if (digits.length <= 2) {
    return `(${digits}`
  }
  if (digits.length <= 6) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2)}`
  }
  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`
  }
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`
}
