import { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  Camera,
  Check,
  CheckCircle2,
  Palette,
  RotateCcw,
} from 'lucide-react'
import {
  DEFAULT_BRAND_COLOR,
  applyBrandColor,
  applySiteFavicon,
  sanitizeHexColor,
} from '../theme'
import {
  BRAND_COLOR_PALETTES,
  BRAND_ICON_OPTIONS,
  DEFAULT_BRANDING_CONFIG,
} from '../data/brandingData'
import { isValidHexColor } from '../utils/formatters'
import { compressImageFile } from '../utils/imageCompressor'
import { BrandLogoIcon } from './BrandLogoIcon'

export function OngBrandingPage({
  onBack,
  branding = DEFAULT_BRANDING_CONFIG,
  onSaveBranding,
}) {
  const [ongName, setOngName] = useState(
    branding.ongName || DEFAULT_BRANDING_CONFIG.ongName,
  )
  const [primaryColor, setPrimaryColor] = useState(
    branding.primaryColor || DEFAULT_BRANDING_CONFIG.primaryColor,
  )
  const [iconName, setIconName] = useState(
    branding.iconName || DEFAULT_BRANDING_CONFIG.iconName,
  )
  const [customLogoUrl, setCustomLogoUrl] = useState(
    branding.customLogoUrl || null,
  )
  const [heroTitle, setHeroTitle] = useState(
    branding.heroTitle || DEFAULT_BRANDING_CONFIG.heroTitle,
  )
  const [heroSubtitle, setHeroSubtitle] = useState(
    branding.heroSubtitle || DEFAULT_BRANDING_CONFIG.heroSubtitle,
  )
  const [pixKey, setPixKey] = useState(
    branding.pixKey || DEFAULT_BRANDING_CONFIG.pixKey,
  )
  const [cityState, setCityState] = useState(
    branding.cityState || DEFAULT_BRANDING_CONFIG.cityState,
  )
  const [savedSuccess, setSavedSuccess] = useState(false)
  const [formError, setFormError] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  const latestSavedBrandingRef = useRef(branding)

  useEffect(() => {
    latestSavedBrandingRef.current = branding
  }, [branding])

  useEffect(() => {
    return () => {
      const saved = latestSavedBrandingRef.current || DEFAULT_BRANDING_CONFIG
      applyBrandColor(saved.primaryColor || DEFAULT_BRANDING_CONFIG.primaryColor)
      applySiteFavicon({
        customLogoUrl: saved.customLogoUrl || null,
        iconName: saved.iconName || DEFAULT_BRANDING_CONFIG.iconName,
        primaryColor: saved.primaryColor || DEFAULT_BRANDING_CONFIG.primaryColor,
      })
    }
  }, [])

  function handleBackWithRevert() {
    const saved = latestSavedBrandingRef.current || DEFAULT_BRANDING_CONFIG
    applyBrandColor(saved.primaryColor || DEFAULT_BRANDING_CONFIG.primaryColor)
    applySiteFavicon({
      customLogoUrl: saved.customLogoUrl || null,
      iconName: saved.iconName || DEFAULT_BRANDING_CONFIG.iconName,
      primaryColor: saved.primaryColor || DEFAULT_BRANDING_CONFIG.primaryColor,
    })
    onBack?.()
  }

  function handleColorSelect(nextHex) {
    setPrimaryColor(nextHex)
    setFormError('')
    if (isValidHexColor(nextHex)) {
      applyBrandColor(nextHex)
      applySiteFavicon({
        customLogoUrl,
        iconName,
        primaryColor: nextHex,
      })
    }
    setSavedSuccess(false)
  }

  async function handleLogoUpload(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    try {
      const compressed = await compressImageFile(file, {
        maxDimension: 512,
        maxBytes: 120 * 1024,
        preferPng: true,
      })
      if (compressed) {
        setCustomLogoUrl(compressed)
        applySiteFavicon({
          customLogoUrl: compressed,
          iconName,
          primaryColor: sanitizeHexColor(primaryColor),
        })
        setSavedSuccess(false)
        setFormError('')
      }
    } catch (err) {
      setFormError(err?.message || 'Não foi possível processar o logotipo.')
    }
  }

  async function handleRestoreDefaults() {
    setIsSaving(true)
    setFormError('')
    try {
      const resetPayload = {
        ...DEFAULT_BRANDING_CONFIG,
        customLogoUrl: '',
      }
      await onSaveBranding?.(resetPayload)
      latestSavedBrandingRef.current = {
        ...DEFAULT_BRANDING_CONFIG,
        customLogoUrl: null,
      }
      setOngName(DEFAULT_BRANDING_CONFIG.ongName)
      setPrimaryColor(DEFAULT_BRANDING_CONFIG.primaryColor)
      setIconName(DEFAULT_BRANDING_CONFIG.iconName)
      setCustomLogoUrl(null)
      setHeroTitle(DEFAULT_BRANDING_CONFIG.heroTitle)
      setHeroSubtitle(DEFAULT_BRANDING_CONFIG.heroSubtitle)
      setPixKey(DEFAULT_BRANDING_CONFIG.pixKey)
      setCityState(DEFAULT_BRANDING_CONFIG.cityState)
      applyBrandColor(DEFAULT_BRANDING_CONFIG.primaryColor)
      applySiteFavicon({
        customLogoUrl: null,
        iconName: DEFAULT_BRANDING_CONFIG.iconName,
        primaryColor: DEFAULT_BRANDING_CONFIG.primaryColor,
      })
      setSavedSuccess(true)
    } catch (err) {
      setFormError(err?.message || 'Erro ao restaurar personalização padrão.')
    } finally {
      setIsSaving(false)
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (!isValidHexColor(primaryColor)) {
      setFormError('Informe uma cor hexadecimal válida no formato #RRGGBB (ex.: #047857).')
      return
    }
    const cleanName = ongName.trim() || DEFAULT_BRANDING_CONFIG.ongName
    const cleanColor = sanitizeHexColor(primaryColor)
    const cleanTitle = heroTitle.trim() || DEFAULT_BRANDING_CONFIG.heroTitle
    const cleanSub =
      heroSubtitle.trim() || DEFAULT_BRANDING_CONFIG.heroSubtitle

    const nextConfig = {
      id: 'branding-main',
      ongName: cleanName,
      primaryColor: cleanColor,
      iconName,
      customLogoUrl: customLogoUrl ?? '',
      heroTitle: cleanTitle,
      heroSubtitle: cleanSub,
      pixKey: pixKey.trim() || DEFAULT_BRANDING_CONFIG.pixKey,
      cityState: cityState.trim() || DEFAULT_BRANDING_CONFIG.cityState,
    }

    setIsSaving(true)
    setFormError('')
    try {
      await onSaveBranding?.(nextConfig)
      latestSavedBrandingRef.current = {
        ...nextConfig,
        customLogoUrl: customLogoUrl || null,
      }
      applyBrandColor(cleanColor)
      applySiteFavicon({
        customLogoUrl,
        iconName,
        primaryColor: cleanColor,
      })
      document.title = cleanName
      setSavedSuccess(true)
    } catch (err) {
      setFormError(err?.message || 'Não foi possível salvar a personalização.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="mx-auto flow-root min-h-dvh max-w-md">
      <div className="mx-[16px] my-[24px] pb-10 space-y-6">
        <header className="flex h-10 items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleBackWithRevert}
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-sm font-semibold text-stone-700 shadow-2xs transition-colors hover:bg-stone-100 active:scale-[0.98] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            <ArrowLeft className="h-4 w-4 text-brand" aria-hidden="true" />
            <span>Voltar</span>
          </button>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-border bg-brand-soft px-2.5 py-1 text-[11px] font-semibold text-brand">
            <Palette className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Identidade ativa</span>
          </span>
        </header>

        <main className="space-y-6">
          <section aria-labelledby="branding-page-title" className="space-y-1.5">
            <h1
              id="branding-page-title"
              className="text-[1.75rem] leading-[1.15] font-extrabold tracking-tight text-stone-900"
            >
              Personalização da ONG
            </h1>
            <p className="text-sm text-stone-600">
              Altere a paleta de cores, nome da instituição, ícone ou logotipo e
              textos da página inicial em tempo real.
            </p>
          </section>

          {/* Prévia em tempo real do cabeçalho e capa */}
          <section
            aria-label="Prévia ao vivo da identidade visual"
            className="space-y-3 rounded-2xl border border-brand-border bg-white p-4 shadow-2xs"
          >
            <span className="block text-[11px] font-bold tracking-wide text-brand uppercase">
              Prévia em tempo real
            </span>

            <div className="space-y-3 rounded-xl border border-stone-200 bg-stone-50 p-3.5">
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-brand text-white shadow-xs">
                  <BrandLogoIcon
                    iconName={iconName}
                    customLogoUrl={customLogoUrl}
                    className="h-5 w-5"
                  />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-base font-extrabold tracking-tight text-stone-900">
                    {ongName || 'VoluntariadPET'}
                  </p>
                  <p className="truncate text-[11px] font-medium text-stone-500">
                    {cityState || 'Montes Claros/MG'} · Pix {pixKey}
                  </p>
                </div>
              </div>

              <div className="space-y-1 border-t border-stone-200/80 pt-2.5">
                <p className="text-sm font-extrabold text-stone-900">
                  {heroTitle || 'Adote, acolha ou apadrinhe.'}
                </p>
                <p className="text-xs leading-relaxed text-stone-600">
                  {heroSubtitle}
                </p>
              </div>
            </div>
          </section>

          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            {/* 1. Paleta de Cores */}
            <section
              aria-labelledby="color-palette-heading"
              className="space-y-3.5 rounded-2xl border border-stone-200/90 bg-white p-4 shadow-2xs"
            >
              <div className="space-y-0.5">
                <h2
                  id="color-palette-heading"
                  className="text-base font-bold text-stone-900"
                >
                  1. Paleta de cores do site
                </h2>
                <p className="text-xs text-stone-500">
                  Escolha um tema pronto ou selecione qualquer cor personalizada
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {BRAND_COLOR_PALETTES.map((pal) => {
                  const isSelected =
                    primaryColor.toLowerCase() === pal.hex.toLowerCase()
                  return (
                    <button
                      key={pal.id}
                      type="button"
                      onClick={() => handleColorSelect(pal.hex)}
                      className={`flex items-center gap-2.5 rounded-xl border p-2.5 text-left text-xs font-semibold transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                        isSelected
                          ? 'border-brand bg-brand-soft text-brand ring-1 ring-brand'
                          : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
                      }`}
                    >
                      <span
                        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-white shadow-2xs"
                        style={{ backgroundColor: pal.hex }}
                        aria-hidden="true"
                      >
                        {isSelected && <Check className="h-3.5 w-3.5" />}
                      </span>
                      <span className="truncate">{pal.label}</span>
                    </button>
                  )
                })}
              </div>

              <div className="flex items-center gap-3 rounded-xl border border-stone-200 bg-stone-50 p-3">
                <label
                  htmlFor="custom-brand-color-picker"
                  className="text-xs font-semibold text-stone-700"
                >
                  Cor livre (código):
                </label>
                <input
                  id="custom-brand-color-picker"
                  type="color"
                  value={
                    isValidHexColor(primaryColor)
                      ? primaryColor
                      : DEFAULT_BRAND_COLOR
                  }
                  onChange={(e) => handleColorSelect(e.target.value)}
                  className="h-8 w-10 shrink-0 rounded-lg border border-stone-300 bg-white p-0.5 cursor-pointer"
                />
                <input
                  type="text"
                  aria-label="Código hexadecimal da cor"
                  value={primaryColor}
                  onChange={(e) => handleColorSelect(e.target.value)}
                  placeholder={DEFAULT_BRAND_COLOR}
                  className="min-w-0 flex-1 rounded-xl border border-stone-300 bg-white px-3 py-1.5 font-mono text-xs font-semibold text-stone-900 focus:border-brand focus:outline-none"
                />
              </div>
            </section>

            {/* 2. Ícone ou Logotipo */}
            <section
              aria-labelledby="icon-logo-heading"
              className="space-y-3.5 rounded-2xl border border-stone-200/90 bg-white p-4 shadow-2xs"
            >
              <div className="space-y-0.5">
                <h2
                  id="icon-logo-heading"
                  className="text-base font-bold text-stone-900"
                >
                  2. Ícone ou logotipo da ONG
                </h2>
                <p className="text-xs text-stone-500">
                  Selecione um símbolo oficial ou envie a imagem da sua marca
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {BRAND_ICON_OPTIONS.map((opt) => {
                  const active = !customLogoUrl && iconName === opt.id
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setCustomLogoUrl(null)
                        setIconName(opt.id)
                        applySiteFavicon({
                          customLogoUrl: null,
                          iconName: opt.id,
                          primaryColor,
                        })
                        setSavedSuccess(false)
                      }}
                      className={`flex flex-col items-center justify-center gap-1.5 rounded-xl border p-2.5 text-xs font-semibold transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                        active
                          ? 'border-brand bg-brand text-white shadow-2xs'
                          : 'border-stone-200 bg-stone-50 text-stone-700 hover:bg-stone-100'
                      }`}
                    >
                      <BrandLogoIcon iconName={opt.id} className="h-5 w-5" />
                      <span>{opt.label}</span>
                    </button>
                  )
                })}
              </div>

              <div className="flex items-center justify-between gap-3 rounded-xl border border-stone-200 bg-stone-50 p-3">
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-stone-800">
                    Logotipo próprio (PNG / JPG / WEBP)
                  </p>
                  <p className="text-[11px] text-stone-500">
                    Substitui o ícone pelo brasão ou foto da ONG
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {customLogoUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        setCustomLogoUrl(null)
                        applySiteFavicon({
                          customLogoUrl: null,
                          iconName,
                          primaryColor,
                        })
                        setSavedSuccess(false)
                      }}
                      className="rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-[11px] font-semibold text-red-700 hover:bg-red-100 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                    >
                      Remover
                    </button>
                  )}
                  <label
                    htmlFor="custom-logo-upload"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-stone-700 shadow-2xs hover:bg-stone-100 cursor-pointer"
                  >
                    <Camera className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
                    <span>Enviar logo</span>
                  </label>
                  <input
                    id="custom-logo-upload"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleLogoUpload}
                    className="sr-only"
                  />
                </div>
              </div>
            </section>

            {/* 3. Nome, Textos da Capa e Dados Institucionais */}
            <section
              aria-labelledby="identity-texts-heading"
              className="space-y-3.5 rounded-2xl border border-stone-200/90 bg-white p-4 shadow-2xs"
            >
              <h2
                id="identity-texts-heading"
                className="text-base font-bold text-stone-900"
              >
                3. Nome e textos do site
              </h2>

              <div className="space-y-1.5">
                <label
                  htmlFor="branding-ong-name"
                  className="block text-xs font-semibold text-stone-700"
                >
                  Nome da ONG / Projeto
                </label>
                <input
                  id="branding-ong-name"
                  type="text"
                  required
                  value={ongName}
                  onChange={(e) => {
                    setOngName(e.target.value)
                    setSavedSuccess(false)
                  }}
                  placeholder="Ex: VoluntariadPET"
                  className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-stone-900 focus:border-brand focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1.5">
                  <label
                    htmlFor="branding-city"
                    className="block text-xs font-semibold text-stone-700"
                  >
                    Cidade / UF
                  </label>
                  <input
                    id="branding-city"
                    type="text"
                    value={cityState}
                    onChange={(e) => {
                      setCityState(e.target.value)
                      setSavedSuccess(false)
                    }}
                    placeholder="Ex: Montes Claros/MG"
                    className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900 focus:border-brand focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="branding-pix-key"
                    className="block text-xs font-semibold text-stone-700"
                  >
                    Chave Pix (CNPJ / E-mail)
                  </label>
                  <input
                    id="branding-pix-key"
                    type="text"
                    value={pixKey}
                    onChange={(e) => {
                      setPixKey(e.target.value)
                      setSavedSuccess(false)
                    }}
                    placeholder="12.345.678/0001-90"
                    className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 font-mono text-xs text-stone-900 focus:border-brand focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="branding-hero-title"
                  className="block text-xs font-semibold text-stone-700"
                >
                  Frase principal da página inicial (Capa)
                </label>
                <input
                  id="branding-hero-title"
                  type="text"
                  required
                  value={heroTitle}
                  onChange={(e) => {
                    setHeroTitle(e.target.value)
                    setSavedSuccess(false)
                  }}
                  className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 focus:border-brand focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="branding-hero-subtitle"
                  className="block text-xs font-semibold text-stone-700"
                >
                  Subtítulo da página inicial
                </label>
                <textarea
                  id="branding-hero-subtitle"
                  rows={2}
                  value={heroSubtitle}
                  onChange={(e) => {
                    setHeroSubtitle(e.target.value)
                    setSavedSuccess(false)
                  }}
                  className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 focus:border-brand focus:outline-none"
                />
              </div>
            </section>

            {formError && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
              >
                {formError}
              </div>
            )}

            {savedSuccess && (
              <div
                role="status"
                className="flex items-center gap-2 rounded-xl border border-brand-border bg-brand-soft px-3.5 py-3 text-xs font-semibold text-brand"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  Personalização salva e aplicada em todo o site!
                </span>
              </div>
            )}

            <div className="space-y-2.5">
              <button
                type="submit"
                disabled={isSaving}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-brand px-4 py-3.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-brand-hover active:scale-[0.99] disabled:opacity-60 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              >
                <Palette className="h-4 w-4" aria-hidden="true" />
                <span>
                  {isSaving ? 'Salvando...' : 'Salvar identidade visual da ONG'}
                </span>
              </button>

              <button
                type="button"
                disabled={isSaving}
                onClick={handleRestoreDefaults}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-stone-600 hover:bg-stone-100 disabled:opacity-60 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Restaurar padrão VoluntariadPET</span>
              </button>
            </div>
          </form>
        </main>
      </div>
    </div>
  )
}
