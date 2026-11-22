import { Select } from 'radix-ui'
import { Check, ChevronDown } from 'lucide-react'
import { COUNTRY_DDIS, formatWhatsAppNumber } from '../data/staffLoginData'

export function WhatsAppInput({
  id,
  label = 'WhatsApp',
  ddi,
  onDdiChange,
  phone,
  onPhoneChange,
  required = true,
}) {
  function handlePhoneInput(event) {
    onPhoneChange(formatWhatsAppNumber(event.target.value, ddi))
  }

  function handleDdiSelect(nextDdi) {
    onDdiChange(nextDdi)
    if (phone) {
      onPhoneChange(formatWhatsAppNumber(phone, nextDdi))
    }
  }

  return (
    <div className="space-y-1.5">
      <label
        htmlFor={id}
        className="block text-xs font-semibold text-stone-700"
      >
        {label}
      </label>

      <div className="flex w-full items-center rounded-xl border border-stone-300 bg-white transition-colors focus-within:border-brand">
        <Select.Root value={ddi} onValueChange={handleDdiSelect}>
          <Select.Trigger
            aria-label="Selecionar código do país (DDI)"
            className="inline-flex shrink-0 items-center gap-1 rounded-l-xl py-2.5 pl-3 pr-2.5 text-sm font-semibold text-stone-900 tabular-nums transition-colors hover:text-brand focus:outline-none cursor-pointer"
          >
            <Select.Value />
            <Select.Icon>
              <ChevronDown className="h-3.5 w-3.5 text-stone-400" aria-hidden="true" />
            </Select.Icon>
          </Select.Trigger>

          <Select.Portal>
            <Select.Content
              position="popper"
              sideOffset={6}
              className="z-[60] max-h-60 w-[200px] overflow-hidden rounded-xl border border-stone-200 bg-white shadow-lg"
            >
              <Select.Viewport className="p-1">
                {COUNTRY_DDIS.map((item) => (
                  <Select.Item
                    key={item.code}
                    value={item.code}
                    className="relative flex cursor-pointer select-none items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-sm text-stone-700 outline-none data-[highlighted]:bg-brand-soft data-[highlighted]:text-brand data-[state=checked]:font-semibold data-[state=checked]:text-brand"
                  >
                    <span className="flex items-center gap-2">
                      <span className="w-10 font-semibold tabular-nums">
                        <Select.ItemText>{item.code}</Select.ItemText>
                      </span>
                      <span className="text-xs font-normal text-stone-500">
                        {item.country}
                      </span>
                    </span>
                    <Select.ItemIndicator>
                      <Check className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
                    </Select.ItemIndicator>
                  </Select.Item>
                ))}
              </Select.Viewport>
            </Select.Content>
          </Select.Portal>
        </Select.Root>

        <span
          className="h-5 w-px shrink-0 bg-stone-300"
          aria-hidden="true"
        />

        <input
          id={id}
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          required={required}
          value={phone}
          onChange={handlePhoneInput}
          placeholder={ddi === '+55' ? '(38) 99999-9999' : 'Número com código de área'}
          maxLength={ddi === '+55' ? 15 : 15}
          className="min-w-0 flex-1 rounded-r-xl bg-transparent px-3 py-2.5 text-sm text-stone-900 tabular-nums placeholder:text-stone-400 focus:outline-none"
        />
      </div>
    </div>
  )
}
