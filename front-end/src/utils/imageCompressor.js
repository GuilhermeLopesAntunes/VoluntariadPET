const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
])

const MAX_RAW_FILE_BYTES = 12 * 1024 * 1024 // 12 MB de entrada antes da compressão

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result)
      } else {
        reject(new Error('Não foi possível ler a imagem selecionada.'))
      }
    }
    reader.onerror = () =>
      reject(new Error('Erro ao ler o arquivo de imagem.'))
    reader.readAsDataURL(file)
  })
}

function loadImageElement(src) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () =>
      reject(new Error('Formato de imagem inválido ou corrompido.'))
    img.src = src
  })
}

/**
 * Redimensiona e comprime imagens no navegador via <canvas> antes de enviar à API,
 * mantendo o payload leve (<= 200 KB por padrão) e rejeitando arquivos inseguros (ex.: SVG).
 */
export async function compressImageFile(
  file,
  { maxDimension = 1200, maxBytes = 200 * 1024, preferPng = false } = {},
) {
  if (!file) return null

  const mime = (file.type || '').toLowerCase()
  if (!ALLOWED_MIME_TYPES.has(mime)) {
    throw new Error(
      'Formato não suportado. Envie uma imagem JPG, PNG ou WebP.',
    )
  }

  if (file.size > MAX_RAW_FILE_BYTES) {
    throw new Error('A imagem excede o limite máximo de 12 MB.')
  }

  const rawDataUrl = await readFileAsDataUrl(file)
  const img = await loadImageElement(rawDataUrl)

  let targetWidth = img.naturalWidth || img.width
  let targetHeight = img.naturalHeight || img.height

  if (targetWidth > maxDimension || targetHeight > maxDimension) {
    const ratio = Math.min(
      maxDimension / targetWidth,
      maxDimension / targetHeight,
    )
    targetWidth = Math.max(1, Math.round(targetWidth * ratio))
    targetHeight = Math.max(1, Math.round(targetHeight * ratio))
  }

  const canvas = document.createElement('canvas')
  canvas.width = targetWidth
  canvas.height = targetHeight
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    if (rawDataUrl.length * 0.75 <= maxBytes) {
      return rawDataUrl
    }
    throw new Error(
      'Não foi possível comprimir a imagem neste navegador. Escolha um arquivo menor.',
    )
  }

  // Fundo branco para JPEG caso a imagem original tenha transparência
  const outputMime =
    preferPng && mime === 'image/png' ? 'image/png' : 'image/jpeg'
  if (outputMime === 'image/jpeg') {
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, targetWidth, targetHeight)
  }
  ctx.drawImage(img, 0, 0, targetWidth, targetHeight)

  if (outputMime === 'image/png') {
    const pngUrl = canvas.toDataURL('image/png')
    if (pngUrl.length * 0.75 <= maxBytes) {
      return pngUrl
    }
    // Repinta fundo branco antes do fallback JPEG para transparência não virar preto
    ctx.clearRect(0, 0, targetWidth, targetHeight)
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, targetWidth, targetHeight)
    ctx.drawImage(img, 0, 0, targetWidth, targetHeight)
  }

  // Reduz qualidade iterativamente até ficar dentro de maxBytes
  let quality = 0.82
  let result = canvas.toDataURL('image/jpeg', quality)
  while (result.length * 0.75 > maxBytes && quality > 0.35) {
    quality -= 0.12
    result = canvas.toDataURL('image/jpeg', quality)
  }

  return result
}
