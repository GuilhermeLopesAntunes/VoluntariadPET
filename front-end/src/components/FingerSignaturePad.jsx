import { useEffect, useRef, useState } from 'react'
import { PenLine, RotateCcw } from 'lucide-react'

export function FingerSignaturePad({ value, onChange }) {
  const canvasRef = useRef(null)
  const isDrawingRef = useRef(false)
  const lastPointRef = useRef({ x: 0, y: 0 })
  const lastEmittedRef = useRef(value || null)
  const [isDrawingNow, setIsDrawingNow] = useState(false)
  const hasStrokes = Boolean(value) || isDrawingNow

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    if (!value) {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      lastEmittedRef.current = null
      isDrawingRef.current = false
      return
    }

    // Evita redesenho assíncrono que apaga o próximo traço quando o próprio canvas emitiu este valor
    if (value === lastEmittedRef.current) {
      return
    }

    let cancelled = false
    const img = new Image()
    img.onload = () => {
      if (cancelled || isDrawingRef.current) return
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
      lastEmittedRef.current = value
    }
    img.src = value
    return () => {
      cancelled = true
    }
  }, [value])

  function getCanvasCoords(event) {
    const canvas = canvasRef.current
    if (!canvas) return { x: 0, y: 0 }
    const rect = canvas.getBoundingClientRect()
    if (!rect.width || !rect.height) return { x: 0, y: 0 }
    const scaleX = canvas.width / rect.width
    const scaleY = canvas.height / rect.height
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    }
  }

  function handlePointerDown(event) {
    event.preventDefault()
    const canvas = canvasRef.current
    if (!canvas) return

    canvas.setPointerCapture?.(event.pointerId)
    const pt = getCanvasCoords(event)
    isDrawingRef.current = true
    lastPointRef.current = pt

    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.strokeStyle = '#1c1917'
    ctx.lineWidth = 2.6
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'

    ctx.beginPath()
    ctx.moveTo(pt.x, pt.y)
    ctx.lineTo(pt.x + 0.1, pt.y + 0.1)
    ctx.stroke()

    if (!isDrawingNow) {
      setIsDrawingNow(true)
    }
  }

  function handlePointerMove(event) {
    if (!isDrawingRef.current) return
    event.preventDefault()
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const pt = getCanvasCoords(event)
    const prev = lastPointRef.current

    ctx.beginPath()
    ctx.moveTo(prev.x, prev.y)
    ctx.lineTo(pt.x, pt.y)
    ctx.stroke()

    lastPointRef.current = pt
  }

  function handlePointerUp(event) {
    if (!isDrawingRef.current) return
    event.preventDefault()
    isDrawingRef.current = false
    setIsDrawingNow(false)

    const canvas = canvasRef.current
    if (!canvas) return
    const nextDataUrl = canvas.toDataURL('image/png')
    lastEmittedRef.current = nextDataUrl
    onChange?.(nextDataUrl)
  }

  function handleClear() {
    const canvas = canvasRef.current
    if (canvas) {
      const ctx = canvas.getContext('2d')
      ctx?.clearRect(0, 0, canvas.width, canvas.height)
    }
    isDrawingRef.current = false
    lastEmittedRef.current = null
    setIsDrawingNow(false)
    onChange?.(null)
  }

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-700">
          <PenLine className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
          <span>Assinatura com o dedo na tela</span>
        </span>

        {hasStrokes && (
          <button
            type="button"
            onClick={handleClear}
            className="inline-flex items-center gap-1 rounded-lg bg-stone-100 px-2.5 py-1 text-[11px] font-semibold text-stone-700 hover:bg-stone-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            <span>Limpar</span>
          </button>
        )}
      </div>

      <div className="relative overflow-hidden rounded-xl border border-stone-300 bg-white">
        {!hasStrokes && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center p-4 text-center"
          >
            <PenLine className="h-5 w-5 text-stone-400" />
            <p className="mt-1 text-xs font-medium text-stone-400">
              Desenhe sua assinatura aqui com o dedo na tela
            </p>
          </div>
        )}

        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-6 bottom-6 left-6 border-b border-dashed border-stone-300"
        />

        <canvas
          ref={canvasRef}
          width={340}
          height={145}
          aria-label="Quadro para assinatura com o dedo na tela"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="block h-[145px] w-full touch-none bg-transparent cursor-crosshair"
        />
      </div>
    </div>
  )
}
