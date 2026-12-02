import { useEffect, useRef, useState } from 'react'
import { Camera, Check, ShieldCheck } from 'lucide-react'
import {
  ANIMAL_HEALTH_CHECKLIST_OPTIONS,
  ANIMAL_SEX_OPTIONS,
  ANIMAL_SIZE_OPTIONS,
  ANIMAL_SPECIES_OPTIONS,
} from '../data/fosterHomesData'
import { compressImageFile } from '../utils/imageCompressor'

export function CreateAnimalForm({
  value,
  onChange,
  idPrefix = 'create-animal',
}) {
  const latestValueRef = useRef(value)
  const [photoError, setPhotoError] = useState('')

  useEffect(() => {
    latestValueRef.current = value
  }, [value])

  function updateField(field, nextFieldValue) {
    onChange({
      ...latestValueRef.current,
      [field]: nextFieldValue,
    })
  }

  async function handlePhotoChange(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    setPhotoError('')
    try {
      const compressed = await compressImageFile(file, {
        maxDimension: 1200,
        maxBytes: 200 * 1024,
      })
      if (compressed) {
        updateField('photo', compressed)
      }
    } catch (err) {
      setPhotoError(err?.message || 'Não foi possível carregar a foto.')
    }
  }

  function toggleHealthItem(itemLabel) {
    const current = value.healthChecklist ?? []
    const exists = current.includes(itemLabel)
    const nextList = exists
      ? current.filter((item) => item !== itemLabel)
      : [...current, itemLabel]

    updateField('healthChecklist', nextList)
  }

  const checkedCount = (value.healthChecklist ?? []).length

  return (
    <div className="space-y-3.5 rounded-2xl border border-stone-200 bg-stone-50/70 p-3.5">
      {/* Foto da galeria */}
      <div className="space-y-1.5">
        <span className="block text-xs font-semibold text-stone-700">
          Foto do Pet
        </span>
        <div className="flex items-center gap-3.5 rounded-xl border border-stone-200 bg-white p-3">
          <span className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-stone-200 bg-brand-soft text-brand">
            {value.photo ? (
              <img
                src={value.photo}
                alt={
                  value.name
                    ? `Prévia da foto de ${value.name}`
                    : 'Prévia da foto do animal'
                }
                className="h-full w-full object-cover"
              />
            ) : (
              <Camera className="h-6 w-6" aria-hidden="true" />
            )}
          </span>

          <div className="min-w-0 flex-1 space-y-1">
            <label
              htmlFor={`${idPrefix}-photo`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-stone-700 shadow-2xs transition-colors hover:bg-stone-100 cursor-pointer"
            >
              <Camera className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
              <span>
                {value.photo ? 'Trocar foto da galeria' : 'Escolher da galeria'}
              </span>
            </label>
            <input
              id={`${idPrefix}-photo`}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handlePhotoChange}
              className="sr-only"
            />
            {photoError && (
              <p role="alert" className="text-[11px] font-medium text-red-700">
                {photoError}
              </p>
            )}
            {value.photo ? (
              <button
                type="button"
                onClick={() => updateField('photo', null)}
                className="block text-xs font-medium text-stone-500 hover:text-red-700 cursor-pointer"
              >
                Remover foto
              </button>
            ) : (
              <p className="text-[11px] text-stone-500">
                Selecione uma foto nítida do animal
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Nome do Pet */}
      <div className="space-y-1.5">
        <label
          htmlFor={`${idPrefix}-name`}
          className="block text-xs font-semibold text-stone-700"
        >
          Nome do Pet
        </label>
        <input
          id={`${idPrefix}-name`}
          type="text"
          required
          value={value.name}
          onChange={(event) => updateField('name', event.target.value)}
          placeholder="Ex: Paçoca, Mel, Frajola..."
          className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-brand focus:outline-none"
        />
      </div>

      {/* Espécie e Sexo */}
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <span className="block text-xs font-semibold text-stone-700">
            Espécie
          </span>
          <div
            role="group"
            aria-label="Selecionar espécie do animal"
            className="grid grid-cols-2 gap-1.5"
          >
            {ANIMAL_SPECIES_OPTIONS.map((speciesOption) => {
              const active = value.species === speciesOption
              return (
                <button
                  key={speciesOption}
                  type="button"
                  aria-pressed={active}
                  onClick={() => updateField('species', speciesOption)}
                  className={`rounded-xl border px-2.5 py-2 text-xs font-semibold transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                    active
                      ? 'border-brand-border bg-brand-soft text-brand shadow-2xs'
                      : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
                  }`}
                >
                  {speciesOption}
                </button>
              )
            })}
          </div>
        </div>

        <div className="space-y-1.5">
          <span className="block text-xs font-semibold text-stone-700">
            Sexo
          </span>
          <div
            role="group"
            aria-label="Selecionar sexo do animal"
            className="grid grid-cols-2 gap-1.5"
          >
            {ANIMAL_SEX_OPTIONS.map((sexOption) => {
              const active = value.sex === sexOption
              return (
                <button
                  key={sexOption}
                  type="button"
                  aria-pressed={active}
                  onClick={() => updateField('sex', sexOption)}
                  className={`rounded-xl border px-2.5 py-2 text-xs font-semibold transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                    active
                      ? 'border-brand-border bg-brand-soft text-brand shadow-2xs'
                      : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
                  }`}
                >
                  {sexOption}
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {/* Porte e Peso */}
      <div className="space-y-3">
        <div className="space-y-1.5">
          <span className="block text-xs font-semibold text-stone-700">
            Porte
          </span>
          <div
            role="group"
            aria-label="Selecionar porte do animal"
            className="grid grid-cols-3 gap-1.5"
          >
            {ANIMAL_SIZE_OPTIONS.map((sizeOption) => {
              const active = value.size === sizeOption
              const shortLabel = sizeOption.replace('Porte ', '')
              return (
                <button
                  key={sizeOption}
                  type="button"
                  aria-pressed={active}
                  onClick={() => updateField('size', sizeOption)}
                  className={`rounded-xl border px-2.5 py-2 text-xs font-semibold capitalize transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                    active
                      ? 'border-brand-border bg-brand-soft text-brand shadow-2xs'
                      : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
                  }`}
                >
                  {shortLabel}
                </button>
              )
            })}
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor={`${idPrefix}-weight`}
              className="block text-xs font-semibold text-stone-700"
            >
              Peso aproximado
            </label>
            <span className="text-[11px] font-medium text-stone-500">
              Opcional
            </span>
          </div>
          <input
            id={`${idPrefix}-weight`}
            type="text"
            value={value.weight ?? ''}
            onChange={(event) => updateField('weight', event.target.value)}
            placeholder="Ex: 8,5 kg"
            className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm text-stone-900 tabular-nums placeholder:text-stone-400 focus:border-brand focus:outline-none"
          />
        </div>
      </div>

      {/* História do resgate e personalidade */}
      <div className="space-y-1.5">
        <label
          htmlFor={`${idPrefix}-story`}
          className="block text-xs font-semibold text-stone-700"
        >
          História do resgate e personalidade
        </label>
        <textarea
          id={`${idPrefix}-story`}
          rows={3}
          value={value.story}
          onChange={(event) => updateField('story', event.target.value)}
          placeholder="Ex: Resgatado próximo à feira central. Muito dócil, brincalhão e convive bem com crianças e outros animais..."
          className="w-full resize-none rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-brand focus:outline-none"
        />
      </div>

      {/* Checklist sanitário */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-700">
            <ShieldCheck
              className="h-4 w-4 shrink-0 text-brand"
              aria-hidden="true"
            />
            <span>Checklist sanitário</span>
          </span>
          <span className="text-[11px] font-semibold text-brand tabular-nums">
            {checkedCount}{' '}
            {checkedCount === 1 ? 'item marcado' : 'itens marcados'}
          </span>
        </div>

        <div
          role="group"
          aria-label="Checklist sanitário do animal"
          className="space-y-1.5"
        >
          {ANIMAL_HEALTH_CHECKLIST_OPTIONS.map((option) => {
            const checked = (value.healthChecklist ?? []).includes(option.label)
            return (
              <button
                key={option.id}
                type="button"
                role="checkbox"
                aria-checked={checked}
                onClick={() => toggleHealthItem(option.label)}
                className={`flex w-full items-center gap-2.5 rounded-xl border px-3 py-2 text-left text-xs font-semibold transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                  checked
                    ? 'border-brand-border bg-brand-soft text-brand'
                    : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
                }`}
              >
                <span
                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-md border transition-colors ${
                    checked
                      ? 'border-brand bg-brand text-white'
                      : 'border-stone-300 bg-white'
                  }`}
                  aria-hidden="true"
                >
                  {checked && <Check className="h-3 w-3" aria-hidden="true" />}
                </span>
                <span className="min-w-0 flex-1">{option.label}</span>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
