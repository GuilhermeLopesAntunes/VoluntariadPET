import { useRef, useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'

const PIN_SLOTS = [0, 1, 2, 3]

export function PinInput({
  idPrefix,
  label = 'PIN de 4 números',
  value,
  onChange,
}) {
  const [showPin, setShowPin] = useState(false)
  const inputsRef = useRef([])

  function focusSlot(index) {
    const target = inputsRef.current[index]
    if (target) {
      target.focus()
      target.select()
    }
  }

  function handleDigitChange(index, rawValue) {
    const digits = rawValue.replace(/\D/g, '')
    const next = [...value]

    if (!digits) {
      next[index] = ''
      onChange(next)
      return
    }

    if (digits.length === 2 && value[index]) {
      const replacementDigit =
        digits[0] === value[index] ? digits[1] : digits[0]
      next[index] = replacementDigit
      onChange(next)
      if (index < 3) {
        focusSlot(index + 1)
      }
      return
    }

    if (digits.length > 1) {
      const startSlot = digits.length >= 4 ? 0 : index
      for (
        let offset = 0;
        offset < digits.length && startSlot + offset < 4;
        offset += 1
      ) {
        next[startSlot + offset] = digits[offset]
      }
      onChange(next)
      focusSlot(Math.min(startSlot + digits.length, 3))
      return
    }

    next[index] = digits[0]
    onChange(next)

    if (index < 3) {
      focusSlot(index + 1)
    }
  }

  function handleKeyDown(index, event) {
    if (event.key === 'Backspace') {
      if (value[index]) {
        const next = [...value]
        next[index] = ''
        onChange(next)
      } else if (index > 0) {
        const next = [...value]
        next[index - 1] = ''
        onChange(next)
        focusSlot(index - 1)
      }
      event.preventDefault()
      return
    }

    if (event.key === 'ArrowLeft' && index > 0) {
      event.preventDefault()
      focusSlot(index - 1)
    } else if (event.key === 'ArrowRight' && index < 3) {
      event.preventDefault()
      focusSlot(index + 1)
    }
  }

  function handlePaste(event) {
    event.preventDefault()
    const pasted = event.clipboardData
      .getData('text')
      .replace(/\D/g, '')
      .slice(0, 4)

    if (!pasted) return

    const next = ['', '', '', '']
    for (let i = 0; i < pasted.length; i += 1) {
      next[i] = pasted[i]
    }
    onChange(next)
    focusSlot(Math.min(pasted.length, 3))
  }

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor={`${idPrefix}-0`}
          className="block text-xs font-semibold text-stone-700"
        >
          {label}
        </label>

        <button
          type="button"
          onClick={() => setShowPin((prev) => !prev)}
          className="inline-flex items-center gap-1 rounded-lg px-1.5 py-0.5 text-xs font-medium text-stone-500 transition-colors hover:bg-stone-100 hover:text-stone-800 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          {showPin ? (
            <>
              <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Ocultar</span>
            </>
          ) : (
            <>
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Mostrar</span>
            </>
          )}
        </button>
      </div>

      <div
        className="grid grid-cols-4 gap-3"
        onPaste={handlePaste}
      >
        {PIN_SLOTS.map((slotIndex) => {
          const filled = Boolean(value[slotIndex])
          return (
            <input
              key={slotIndex}
              ref={(element) => {
                inputsRef.current[slotIndex] = element
              }}
              id={`${idPrefix}-${slotIndex}`}
              type={showPin ? 'text' : 'password'}
              inputMode="numeric"
              pattern="[0-9]*"
              autoComplete="one-time-code"
              value={value[slotIndex]}
              onChange={(event) => handleDigitChange(slotIndex, event.target.value)}
              onKeyDown={(event) => handleKeyDown(slotIndex, event)}
              aria-label={`Dígito ${slotIndex + 1} de ${label}`}
              className={`h-14 w-full rounded-xl border bg-white text-center text-xl font-bold text-stone-900 tabular-nums transition-colors focus:border-brand focus:outline-none ${
                filled ? 'border-brand-border' : 'border-stone-300'
              }`}
            />
          )
        })}
      </div>
    </div>
  )
}
