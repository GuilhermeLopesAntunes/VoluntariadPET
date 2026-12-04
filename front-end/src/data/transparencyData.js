// Gerador de Pix BR Code (EMV QRCPS-MPM) e formatação monetária pt-BR

export const ONG_PIX_CNPJ = '12.345.678/0001-90'
export const ONG_PIX_KEY_DIGITS = '12345678000190'
export const ONG_PIX_BENEFICIARY = 'VOLUNTARIADPET ASSOCIACAO'
export const ONG_PIX_CITY = 'MONTES CLAROS'
export const ONG_PIX_TXID = 'DOACAOPET2026'

const UTF8_ENCODER = new TextEncoder()

function utf8ByteLength(str) {
  return UTF8_ENCODER.encode(str).length
}

function emvField(id, value) {
  const str = String(value ?? '')
  const byteLen = utf8ByteLength(str)
  const len = Math.min(99, byteLen).toString().padStart(2, '0')
  return `${id}${len}${str}`
}

// CRC16-CCITT (0xFFFF, polinômio 0x1021) sobre bytes UTF-8 conforme padrão Banco Central
function computeCrc16Ccitt(payload) {
  const bytes = UTF8_ENCODER.encode(payload)
  let crc = 0xffff
  for (let i = 0; i < bytes.length; i += 1) {
    crc ^= bytes[i] << 8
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

function sanitizeEmvText(raw, fallback, maxLen) {
  const normalized = String(raw ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9 ]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
  return (normalized || fallback).slice(0, maxLen)
}

function sanitizeEmvTxid(txid) {
  const clean = String(txid ?? '')
    .replace(/[^a-zA-Z0-9]/g, '')
    .slice(0, 25)
  return clean || '***'
}

export function buildPixBrCodePayload({
  pixKey = ONG_PIX_KEY_DIGITS,
  merchantName = ONG_PIX_BENEFICIARY,
  merchantCity = ONG_PIX_CITY,
  txid = ONG_PIX_TXID,
  amount = null,
} = {}) {
  const cleanKey = String(pixKey ?? ONG_PIX_KEY_DIGITS).trim().slice(0, 77)
  const cleanName = sanitizeEmvText(merchantName, ONG_PIX_BENEFICIARY, 25)
  const cleanCity = sanitizeEmvText(merchantCity, ONG_PIX_CITY, 15)
  const cleanTxid = sanitizeEmvTxid(txid)

  const merchantAccountInfo = emvField(
    '26',
    `${emvField('00', 'br.gov.bcb.pix')}${emvField('01', cleanKey)}`,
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

function normalizePixKeyForEmv(displayKey) {
  const trimmed = String(displayKey ?? '').trim()
  if (!trimmed) return ONG_PIX_KEY_DIGITS
  if (trimmed.includes('@')) return trimmed
  // Chave aleatória UUID (evita remover hifens)
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(trimmed)) {
    return trimmed
  }
  // Telefone internacional com +
  if (/^\+[\d()\s-]+$/.test(trimmed)) {
    return `+${trimmed.replace(/\D/g, '')}`
  }
  // Telefone brasileiro formatado sem + (ex.: "(38) 99754-6258" ou "38 99754-6258")
  if (/[()\s]/.test(trimmed) && /^[\d()\s-]+$/.test(trimmed)) {
    const digits = trimmed.replace(/\D/g, '')
    if (digits.length === 10 || digits.length === 11) {
      return `+55${digits}`
    }
    if (digits.length === 12 || digits.length === 13) {
      return `+${digits}`
    }
  }
  // CNPJ ou CPF (somente dígitos, pontos, barra ou hífen)
  if (/^[\d./-]+$/.test(trimmed)) {
    const digits = trimmed.replace(/\D/g, '')
    if (digits.length === 14 || digits.length === 11) {
      return digits
    }
  }
  return trimmed
}

export function buildBrandingPixInfo(
  branding,
  { txid = ONG_PIX_TXID, amount = null } = {},
) {
  const displayKey = (branding?.pixKey || ONG_PIX_CNPJ).trim()
  const rawKey = normalizePixKeyForEmv(displayKey)
  const beneficiary =
    (branding?.ongName || ONG_PIX_BENEFICIARY)
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toUpperCase()
      .replace(/[^A-Z0-9 ]/g, '')
      .trim() || ONG_PIX_BENEFICIARY
  const cityRaw =
    (branding?.cityState || ONG_PIX_CITY).split(/[/-]/)[0] || ONG_PIX_CITY
  const city =
    cityRaw
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toUpperCase()
      .replace(/[^A-Z0-9 ]/g, '')
      .trim() || ONG_PIX_CITY

  return {
    pixKeyDisplay: displayKey,
    beneficiaryDisplay: branding?.ongName || ONG_PIX_BENEFICIARY,
    cityDisplay: branding?.cityState || 'Montes Claros/MG',
    brCode: buildPixBrCodePayload({
      pixKey: rawKey,
      merchantName: beneficiary,
      merchantCity: city,
      txid,
      amount,
    }),
  }
}

export function formatBrlCurrency(value) {
  return Number(value ?? 0).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  })
}
