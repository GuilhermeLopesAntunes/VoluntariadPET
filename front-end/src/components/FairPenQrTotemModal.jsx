import { useState } from 'react'
import { Dialog } from 'radix-ui'
import {
  Check,
  Copy,
  ExternalLink,
  Printer,
  QrCode,
  Sparkles,
  X,
} from 'lucide-react'
import QRCode from 'qrcode'
import { DEFAULT_BRANDING_CONFIG } from '../data/brandingData'
import { SHELTER_DISPLAY_NAME } from '../data/fairQrData'
import { resolveActiveTenantId } from '../services/api'
import { sanitizeHexColor } from '../theme'
import { BrandLogoIcon } from './BrandLogoIcon'
import { QrCodeSvg } from './QrCodeSvg'

function getPenScannableUrl(pen) {
  if (!pen) return ''
  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://voluntariadpet.org'
  const activeTenant = resolveActiveTenantId()
  try {
    const url = new URL(`/feira/baia/${encodeURIComponent(pen.number)}`, origin)
    if (activeTenant) {
      url.searchParams.set('ong', activeTenant)
    }
    return url.toString()
  } catch {
    return `${origin}/feira/baia/${encodeURIComponent(pen.number)}`
  }
}

function QrMatrixSvg({ url, className = 'h-full w-full' }) {
  return (
    <QrCodeSvg
      payload={url}
      className={className}
      ariaLabel="QR Code do cercadinho da feira"
    />
  )
}

function escapeHtml(raw) {
  return String(raw ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function buildQrSvgMarkup(url) {
  try {
    const qr = QRCode.create(String(url || 'https://voluntariadpet.org'), {
      errorCorrectionLevel: 'M',
    })
    const moduleCount = qr.modules.size
    const data = qr.modules.data
    const quietZone = 3
    const viewBoxSize = moduleCount + quietZone * 2
    const rects = []

    for (let r = 0; r < moduleCount; r += 1) {
      for (let c = 0; c < moduleCount; c += 1) {
        if (data[r * moduleCount + c]) {
          rects.push(
            `<rect x="${c + quietZone}" y="${r + quietZone}" width="1" height="1" fill="#1c1917" />`,
          )
        }
      }
    }

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${viewBoxSize} ${viewBoxSize}" shape-rendering="crispEdges" style="width:100%;height:100%;display:block;"><rect width="${viewBoxSize}" height="${viewBoxSize}" fill="#ffffff"/>${rects.join('')}</svg>`
  } catch {
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#f5f5f4"/></svg>'
  }
}

function isSafeImageSrc(url) {
  return (
    typeof url === 'string' &&
    (url.startsWith('data:image/png;base64,') ||
      url.startsWith('data:image/jpeg;base64,') ||
      url.startsWith('data:image/webp;base64,') ||
      url.startsWith('https://'))
  )
}

function printSquareTotemPdf(pen, branding = DEFAULT_BRANDING_CONFIG) {
  const scannableUrl = getPenScannableUrl(pen)
  const shelterName =
    (branding?.ongName || '').trim() || SHELTER_DISPLAY_NAME
  const rawBrandColor = getComputedStyle(document.documentElement)
    .getPropertyValue('--brand-color')
    .trim()
  const brandColor = sanitizeHexColor(
    rawBrandColor || branding?.primaryColor,
  )
  const logoMarkup = isSafeImageSrc(branding?.customLogoUrl)
    ? `<img src="${escapeHtml(branding.customLogoUrl)}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:2.8mm;display:block;" />`
    : `<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="4" r="2"/><circle cx="18" cy="8" r="2"/><circle cx="20" cy="16" r="2"/><path d="M9 10a5 5 0 0 1 5 5v3.5a3.5 3.5 0 0 1-6.84 1.045Q6.52 17.48 4.46 16.84A3.5 3.5 0 0 1 5.5 10Z"/></svg>`

  const penHeading = pen.name
    ? `Cercadinho #${pen.number} · ${pen.name}`
    : `Cercadinho #${pen.number}`

  const penAnimals = pen?.animals ?? []
  const animalsHtml =
    penAnimals.length > 0
      ? penAnimals
          .map(
            (animal) => `
          <div class="animal-card">
            <div class="animal-header">
              <span class="animal-name">${escapeHtml(animal.name)}</span>
              <span class="animal-species">${escapeHtml(animal.species)}</span>
            </div>
            <div class="animal-diff">
              <strong>Diferenciação:</strong> ${escapeHtml(animal.differentiation)}
            </div>
            <div class="animal-meta">
              ${escapeHtml(animal.sex)}${animal.weight ? ` · ${escapeHtml(animal.weight)}` : ''}${animal.size ? ` · ${escapeHtml(animal.size)}` : ''}
            </div>
          </div>
        `,
          )
          .join('')
      : `<div class="animal-card"><div class="animal-meta">Aponte a câmera para ver os animais disponíveis neste cercadinho.</div></div>`

  const qrSvg = buildQrSvgMarkup(scannableUrl)

  const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <title>Totem QR - ${escapeHtml(penHeading)}</title>
  <style>
    @page {
      size: 140mm 140mm;
      margin: 0;
    }
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    html, body {
      width: 140mm;
      height: 140mm;
      font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
      background: #ffffff;
      color: #1c1917;
    }
    .totem-square {
      width: 140mm;
      height: 140mm;
      padding: 8mm;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      border: 1.5mm solid ${brandColor};
      background: #ffffff;
    }
    .totem-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 4mm;
      padding-bottom: 4mm;
      border-bottom: 0.4mm solid #e7e5e4;
    }
    .shelter-brand {
      display: flex;
      align-items: center;
      gap: 2.5mm;
    }
    .shelter-icon {
      width: 10mm;
      height: 10mm;
      border-radius: 2.8mm;
      background: ${brandColor};
      color: #ffffff;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
    }
    .shelter-name {
      font-size: 11pt;
      font-weight: 800;
      color: #1c1917;
      line-height: 1.1;
    }
    .shelter-sub {
      font-size: 7.5pt;
      font-weight: 600;
      color: #57534e;
    }
    .pen-badge {
      text-align: right;
    }
    .pen-number {
      display: inline-block;
      background: ${brandColor};
      color: #ffffff;
      font-size: 8.5pt;
      font-weight: 800;
      padding: 1mm 2.8mm;
      border-radius: 999px;
    }
    .pen-title {
      margin-top: 1mm;
      font-size: 11pt;
      font-weight: 800;
      color: #1c1917;
    }
    .totem-body {
      flex: 1;
      display: grid;
      grid-template-columns: 1.25fr 0.95fr;
      gap: 5mm;
      align-items: center;
      padding: 4mm 0;
      overflow: hidden;
    }
    .left-summary {
      display: flex;
      flex-direction: column;
      gap: 2.5mm;
    }
    .summary-label {
      font-size: 7.5pt;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: ${brandColor};
    }
    .animal-card {
      border: 0.4mm solid #e7e5e4;
      background: #fafaf9;
      border-radius: 3mm;
      padding: 2.5mm 3mm;
    }
    .animal-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 2mm;
    }
    .animal-name {
      font-size: 10.5pt;
      font-weight: 800;
      color: #1c1917;
    }
    .animal-species {
      font-size: 7.5pt;
      font-weight: 700;
      color: ${brandColor};
      background: #ffffff;
      border: 0.3mm solid #d6d3d1;
      padding: 0.5mm 2mm;
      border-radius: 999px;
    }
    .animal-diff {
      margin-top: 1mm;
      font-size: 8pt;
      color: #292524;
      line-height: 1.3;
    }
    .animal-meta {
      margin-top: 1mm;
      font-size: 7.5pt;
      font-weight: 600;
      color: #57534e;
    }
    .right-qr {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
      border: 0.5mm solid #e7e5e4;
      background: #fafaf9;
      border-radius: 4mm;
      padding: 4mm 3mm;
      height: 100%;
    }
    .qr-box {
      width: 42mm;
      height: 42mm;
      padding: 2.5mm;
      background: #ffffff;
      border: 0.8mm solid ${brandColor};
      border-radius: 3mm;
    }
    .qr-cta {
      margin-top: 3mm;
      font-size: 10pt;
      font-weight: 800;
      color: ${brandColor};
      line-height: 1.2;
    }
    .qr-sub {
      margin-top: 1mm;
      font-size: 7pt;
      font-weight: 600;
      color: #57534e;
    }
    .totem-footer {
      padding-top: 2.5mm;
      border-top: 0.4mm solid #e7e5e4;
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 7pt;
      color: #78716c;
    }
  </style>
</head>
<body>
  <div class="totem-square">
    <header class="totem-top">
      <div class="shelter-brand">
        <div class="shelter-icon">
          ${logoMarkup}
        </div>
        <div>
          <div class="shelter-name">${escapeHtml(shelterName)}</div>
          <div class="shelter-sub">Feira de Adoção Responsável</div>
        </div>
      </div>
      <div class="pen-badge">
        <span class="pen-number">Cercadinho #${escapeHtml(pen.number)}</span>
        ${pen.name ? `<div class="pen-title">${escapeHtml(pen.name)}</div>` : ''}
      </div>
    </header>

    <main class="totem-body">
      <section class="left-summary">
        <div class="summary-label">Resumo dos animais na baia</div>
        ${animalsHtml}
      </section>

      <aside class="right-qr">
        <div class="qr-box">
          ${qrSvg}
        </div>
        <div class="qr-cta">Adote em poucos cliques</div>
        <div class="qr-sub">Aponte a câmera do celular para o QR Code</div>
      </aside>
    </main>

    <footer class="totem-footer">
      <span>Expositor quadrado · ${escapeHtml(penHeading)}</span>
      <span>${escapeHtml(scannableUrl)}</span>
    </footer>
  </div>
</body>
</html>`

  const iframe = document.createElement('iframe')
  iframe.style.position = 'fixed'
  iframe.style.right = '0'
  iframe.style.bottom = '0'
  iframe.style.width = '0'
  iframe.style.height = '0'
  iframe.style.border = '0'
  iframe.setAttribute('aria-hidden', 'true')
  document.body.appendChild(iframe)

  const doc = iframe.contentWindow?.document
  if (!doc) {
    document.body.removeChild(iframe)
    return
  }

  doc.open()
  doc.write(html)
  doc.close()

  let cleanedUp = false
  const cleanup = () => {
    if (cleanedUp) return
    cleanedUp = true
    window.removeEventListener('afterprint', cleanup)
    if (document.body.contains(iframe)) {
      document.body.removeChild(iframe)
    }
  }

  window.addEventListener('afterprint', cleanup)
  iframe.contentWindow?.addEventListener?.('afterprint', cleanup)

  setTimeout(() => {
    iframe.contentWindow?.focus()
    iframe.contentWindow?.print()
    setTimeout(cleanup, 15000)
  }, 150)
}

export function FairPenQrTotemModal({
  pen,
  branding = DEFAULT_BRANDING_CONFIG,
  onClose,
  onOpenScannedView,
}) {
  const [copiedQrUrl, setCopiedQrUrl] = useState(false)
  const scannableUrl = getPenScannableUrl(pen)
  const shelterName =
    (branding?.ongName || '').trim() || SHELTER_DISPLAY_NAME

  async function handleCopyQrLink(url) {
    try {
      await navigator.clipboard.writeText(url)
      setCopiedQrUrl(true)
      setTimeout(() => setCopiedQrUrl(false), 2000)
    } catch {
      setCopiedQrUrl(false)
    }
  }

  return (
    <Dialog.Root
      open={Boolean(pen)}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-stone-950/50 backdrop-blur-[2px]" />
        <Dialog.Content className="fixed top-1/2 left-1/2 z-50 max-h-[92dvh] w-[calc(100%-24px)] max-w-sm -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl bg-white p-5 shadow-xl ring-1 ring-stone-200">
          {pen && (
            <>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
                    <QrCode className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <Dialog.Title className="text-base font-bold text-stone-900">
                      PDF do Expositor Quadrado
                    </Dialog.Title>
                    <Dialog.Description className="text-xs text-stone-500">
                      Prévia proporcional para impressão do totem da baia
                    </Dialog.Description>
                  </div>
                </div>

                <Dialog.Close asChild>
                  <button
                    type="button"
                    aria-label="Fechar"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-stone-500 hover:bg-stone-100 hover:text-stone-800 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </Dialog.Close>
              </div>

              {/* Prévia do Totem no formato QUADRADO para pequeno expositor */}
              <div
                aria-label="Prévia do totem quadrado para impressão"
                className="mt-4 flex aspect-square w-full flex-col justify-between rounded-2xl border-2 border-brand bg-white p-3.5 shadow-sm"
              >
                {/* Topo: Ícone do abrigo + Nome do cercadinho */}
                <header className="flex items-center justify-between gap-2 border-b border-stone-200 pb-2.5">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-brand text-white shadow-xs">
                      <BrandLogoIcon
                        iconName={branding?.iconName}
                        customLogoUrl={branding?.customLogoUrl}
                        className="h-4 w-4"
                      />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-extrabold tracking-tight text-stone-900">
                        {shelterName}
                      </p>
                      <p className="truncate text-[10px] font-medium text-stone-500">
                        Feira de Adoção
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0 text-right">
                    <span className="inline-block rounded-full bg-brand px-2 py-0.5 text-[10px] font-bold text-white tabular-nums">
                      Cercadinho #{pen.number}
                    </span>
                    {pen.name && (
                      <p className="mt-0.5 max-w-[140px] truncate text-xs font-extrabold text-stone-900">
                        {pen.name}
                      </p>
                    )}
                  </div>
                </header>

                {/* Corpo dividido: Resumo no canto esquerdo + QR Code ao lado direito */}
                <div className="my-2 grid min-h-0 flex-1 grid-cols-12 items-center gap-2.5 overflow-hidden">
                  {/* Canto esquerdo: Resumo com nome, diferenciação, sexo, peso, porte */}
                  <div className="col-span-7 flex h-full flex-col justify-center space-y-1.5 overflow-y-auto pr-0.5">
                    <p className="text-[10px] font-extrabold tracking-wider text-brand uppercase">
                      Animais nesta baia
                    </p>

                    {pen.animals.length > 0 ? (
                      pen.animals.map((animal) => (
                        <div
                          key={animal.id}
                          className="rounded-xl border border-stone-200 bg-stone-50 p-2 text-left"
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="truncate text-xs font-extrabold text-stone-900">
                              {animal.name}
                            </span>
                            <span className="shrink-0 rounded-full border border-stone-200 bg-white px-1.5 py-0.5 text-[9px] font-bold text-brand">
                              {animal.species}
                            </span>
                          </div>
                          <p className="mt-0.5 line-clamp-2 text-[10px] leading-snug text-stone-700">
                            <strong className="font-semibold text-stone-900">
                              Diferenciação:
                            </strong>{' '}
                            {animal.differentiation}
                          </p>
                          <p className="mt-0.5 text-[10px] font-semibold text-stone-500 tabular-nums">
                            {animal.sex}
                            {animal.weight ? ` · ${animal.weight}` : ''}
                            {animal.size ? ` · ${animal.size}` : ''}
                          </p>
                        </div>
                      ))
                    ) : (
                      <div className="rounded-xl border border-stone-200 bg-stone-50 p-2.5 text-[11px] text-stone-500">
                        Escaneie o QR Code ao lado para ver a ficha completa da
                        baia.
                      </div>
                    )}
                  </div>

                  {/* Lado direito: QR Code + "Adote em poucos cliques" */}
                  <div className="col-span-5 flex h-full flex-col items-center justify-center rounded-xl border border-stone-200 bg-stone-50 p-2.5 text-center">
                    <div className="aspect-square w-full max-w-[112px] rounded-xl border-2 border-brand bg-white p-2 shadow-2xs">
                      <QrMatrixSvg url={scannableUrl} />
                    </div>
                    <p className="mt-2 inline-flex items-center justify-center gap-1 text-[11px] leading-tight font-extrabold text-brand">
                      <Sparkles
                        className="h-3 w-3 shrink-0"
                        aria-hidden="true"
                      />
                      <span>Adote em poucos cliques</span>
                    </p>
                    <p className="mt-0.5 text-[9px] font-medium text-stone-500">
                      Aponte a câmera do celular
                    </p>
                  </div>
                </div>

                {/* Rodapé compacto do expositor quadrado */}
                <footer className="flex items-center justify-between gap-2 border-t border-stone-200 pt-1.5 text-[9px] font-medium text-stone-500">
                  <span>Expositor quadrado (14×14 cm)</span>
                  <span className="truncate font-mono">{scannableUrl}</span>
                </footer>
              </div>

              {/* Ações: Imprimir / Salvar PDF + Simular leitura do QR + Copiar link */}
              <div className="mt-4 space-y-2.5">
                <button
                  type="button"
                  onClick={() => printSquareTotemPdf(pen, branding)}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-brand-hover active:scale-[0.99] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                >
                  <Printer className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Imprimir / Salvar PDF quadrado</span>
                </button>

                {onOpenScannedView && (
                  <button
                    type="button"
                    onClick={() => onOpenScannedView(pen)}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-brand-border bg-brand-soft px-4 py-2.5 text-sm font-semibold text-brand transition-colors hover:bg-brand hover:text-white active:scale-[0.99] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                  >
                    <ExternalLink
                      className="h-4 w-4 shrink-0"
                      aria-hidden="true"
                    />
                    <span>Ver tela que abre ao escanear o QR</span>
                  </button>
                )}

                <div className="flex items-center justify-between gap-2 rounded-xl border border-stone-200 bg-stone-50 px-3 py-2">
                  <span className="min-w-0 flex-1 truncate font-mono text-xs text-stone-600">
                    {scannableUrl}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopyQrLink(scannableUrl)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-xs font-semibold text-stone-700 hover:bg-stone-100 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                  >
                    {copiedQrUrl ? (
                      <>
                        <Check
                          className="h-3.5 w-3.5 text-brand"
                          aria-hidden="true"
                        />
                        <span>Copiado</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Copiar link</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
