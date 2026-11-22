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
  if (ddi !== '+55') {
    return rawValue.replace(/\D/g, '').slice(0, 15)
  }

  const digits = rawValue.replace(/\D/g, '').slice(0, 11)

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
