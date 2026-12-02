import { useMemo } from 'react'
import QRCode from 'qrcode'

export function QrCodeSvg({
  payload,
  className = 'h-40 w-40',
  ariaLabel = 'QR Code escaneável',
  quietZone = 3,
}) {
  const qrData = useMemo(() => {
    const safePayload = String(payload || '').trim()
    if (!safePayload) return null
    try {
      const qr = QRCode.create(safePayload, { errorCorrectionLevel: 'M' })
      return {
        size: qr.modules.size,
        data: qr.modules.data,
      }
    } catch {
      return null
    }
  }, [payload])

  if (!qrData) {
    return (
      <div
        className={`flex items-center justify-center rounded-xl bg-stone-100 text-xs font-medium text-stone-500 ${className}`}
      >
        QR indisponível
      </div>
    )
  }

  const { size, data } = qrData
  const viewBoxSize = size + quietZone * 2
  const darkCells = []
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      if (data[r * size + c]) {
        darkCells.push(
          <rect
            key={`${r}-${c}`}
            x={c + quietZone}
            y={r + quietZone}
            width={1}
            height={1}
            fill="#1c1917"
          />,
        )
      }
    }
  }

  return (
    <svg
      viewBox={`0 0 ${viewBoxSize} ${viewBoxSize}`}
      shapeRendering="crispEdges"
      className={className}
      role="img"
      aria-label={ariaLabel}
    >
      <rect width={viewBoxSize} height={viewBoxSize} fill="#ffffff" />
      {darkCells}
    </svg>
  )
}
