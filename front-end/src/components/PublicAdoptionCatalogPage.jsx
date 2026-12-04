import { useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  FileCheck,
  HeartHandshake,
  Home,
  Lock,
  MapPin,
  PawPrint,
  Search,
  ShieldCheck,
  Tag,
} from 'lucide-react'
import { DEFAULT_BRANDING_CONFIG } from '../data/brandingData'
import {
  ESCAPE_SAFETY_OPTIONS,
  HOUSING_TYPE_OPTIONS,
  OTHER_ANIMALS_OPTIONS,
  PET_ENVIRONMENT_OPTIONS,
  SHELTER_DISPLAY_NAME,
  computeSha256Hex,
  formatCpf,
  getAdoptionTermClauses,
} from '../data/fairQrData'
import { DEFAULT_DDI } from '../data/staffLoginData'
import { isValidCpf } from '../utils/formatters'
import { BrandLogoIcon } from './BrandLogoIcon'
import { FingerSignaturePad } from './FingerSignaturePad'
import { WhatsAppInput } from './WhatsAppInput'

const ADOPTION_STEPS = [
  { id: 1, label: '1. Seus dados' },
  { id: 2, label: '2. Seu lar' },
  { id: 3, label: '3. Assinatura' },
]

const CATALOG_FILTERS = [
  { id: 'todos', label: 'Todos' },
  { id: 'na-feira', label: 'Na feira hoje' },
  { id: 'Cachorro', label: 'Cachorros' },
  { id: 'Gato', label: 'Gatos' },
]

export function PublicAdoptionCatalogPage({
  onBack,
  animals = [],
  branding = DEFAULT_BRANDING_CONFIG,
  initialSelectedAnimal = null,
  onAdoptAnimal,
  onOpenAdoptionJourney,
}) {
  const shelterName =
    (branding?.ongName || '').trim() || SHELTER_DISPLAY_NAME
  const adoptionTermClauses = getAdoptionTermClauses(shelterName)
  const [selectedAnimal, setSelectedAnimal] = useState(initialSelectedAnimal)
  const [openedFromDirectSelection, setOpenedFromDirectSelection] = useState(
    Boolean(initialSelectedAnimal),
  )
  // 'story' | 'step-1' | 'step-2' | 'step-3' | 'success'
  const [adoptView, setAdoptView] = useState('story')

  // Filtros do catálogo público
  const [searchQuery, setSearchQuery] = useState('')
  const [activeFilter, setActiveFilter] = useState('todos')

  // Etapa 1: Nome completo, CPF, WhatsApp e Endereço
  const [adopterName, setAdopterName] = useState('')
  const [adopterCpf, setAdopterCpf] = useState('')
  const [adopterDdi, setAdopterDdi] = useState(DEFAULT_DDI)
  const [adopterPhone, setAdopterPhone] = useState('')
  const [adopterAddress, setAdopterAddress] = useState('')

  // Etapa 2: Perguntas para conforto e segurança do pet
  const [housingType, setHousingType] = useState(HOUSING_TYPE_OPTIONS[0])
  const [escapeSafety, setEscapeSafety] = useState(ESCAPE_SAFETY_OPTIONS[0])
  const [otherAnimals, setOtherAnimals] = useState(OTHER_ANIMALS_OPTIONS[0])
  const [petEnvironment, setPetEnvironment] = useState(
    PET_ENVIRONMENT_OPTIONS[0],
  )

  // Etapa 3: Termo de responsabilidade + Assinatura com o dedo na tela + SHA-256
  const [acceptedClauses, setAcceptedClauses] = useState(true)
  const [signatureDataUrl, setSignatureDataUrl] = useState(null)

  const [formError, setFormError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [completedResult, setCompletedResult] = useState(null)

  const activeStepNumber =
    adoptView === 'step-1'
      ? 1
      : adoptView === 'step-2'
        ? 2
        : adoptView === 'step-3'
          ? 3
          : 0

  const formattedWhatsappDisplay =
    adopterDdi === '+55'
      ? `+55 ${adopterPhone}`
      : `${adopterDdi} ${adopterPhone}`

  // Payload canônico para cálculo do Hash SHA-256 de imutabilidade
  const canonicalPayload = selectedAnimal
    ? JSON.stringify({
        shelter: shelterName,
        locationLabel:
          selectedAnimal.locationLabel || `Catálogo Público ${shelterName}`,
        animalId: selectedAnimal.animalId || selectedAnimal.id,
        animalName: selectedAnimal.name,
        differentiation: selectedAnimal.differentiation || '',
        adopterName: adopterName.trim(),
        adopterCpf: adopterCpf.trim(),
        adopterPhone: formattedWhatsappDisplay.trim(),
        adopterAddress: adopterAddress.trim(),
        comfort: {
          housingType,
          escapeSafety,
          otherAnimals,
          environment: petEnvironment,
        },
        acceptedClauses,
        signatureDigest: signatureDataUrl
          ? signatureDataUrl.slice(-160)
          : 'PENDING_SIGNATURE',
      })
    : ''

  const liveSha256Hash = computeSha256Hex(canonicalPayload)

  function handleOpenAnimalStory(animal) {
    setSelectedAnimal(animal)
    setOpenedFromDirectSelection(false)
    setAdoptView('story')
    setAdopterName('')
    setAdopterCpf('')
    setAdopterDdi(DEFAULT_DDI)
    setAdopterPhone('')
    setAdopterAddress('')
    setHousingType(HOUSING_TYPE_OPTIONS[0])
    setEscapeSafety(ESCAPE_SAFETY_OPTIONS[0])
    setOtherAnimals(OTHER_ANIMALS_OPTIONS[0])
    setPetEnvironment(PET_ENVIRONMENT_OPTIONS[0])
    setAcceptedClauses(true)
    setSignatureDataUrl(null)
    setFormError('')
    setCompletedResult(null)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function handleReturnFromStory() {
    if (openedFromDirectSelection && onBack) {
      onBack()
      return
    }
    setSelectedAnimal(null)
    setAdoptView('story')
    setFormError('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function handleViewAllInCatalog() {
    setSelectedAnimal(null)
    setOpenedFromDirectSelection(false)
    setAdoptView('story')
    setFormError('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function handleHeaderBack() {
    setFormError('')
    if (adoptView === 'step-3') {
      setAdoptView('step-2')
    } else if (adoptView === 'step-2') {
      setAdoptView('step-1')
    } else if (adoptView === 'step-1') {
      setAdoptView('story')
    } else {
      handleReturnFromStory()
      return
    }
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function handleStep1Next(event) {
    event.preventDefault()
    const cleanName = adopterName.trim()
    const cpfDigits = adopterCpf.replace(/\D/g, '')
    const phoneDigits = adopterPhone.replace(/\D/g, '')
    const cleanAddress = adopterAddress.trim()

    if (!cleanName || cleanName.split(/\s+/).length < 2) {
      setFormError('Informe seu nome completo (nome e sobrenome).')
      return
    }

    if (!isValidCpf(cpfDigits)) {
      setFormError('Informe um CPF válido (verifique os dígitos informados).')
      return
    }

    if (
      (adopterDdi === '+55' && phoneDigits.length < 10) ||
      phoneDigits.length < 8
    ) {
      setFormError('Informe um número de WhatsApp válido com DDD.')
      return
    }

    if (!cleanAddress) {
      setFormError('Informe seu endereço completo (rua, bairro e cidade).')
      return
    }

    setFormError('')
    setAdoptView('step-2')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function handleStep2Next(event) {
    event.preventDefault()
    setFormError('')
    setAdoptView('step-3')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function handleConfirmAdoption(event) {
    event.preventDefault()
    if (!selectedAnimal || isSubmitting) return

    if (!acceptedClauses) {
      setFormError(
        'Marque que leu e concorda com o Termo de Responsabilidade.',
      )
      return
    }

    if (!signatureDataUrl) {
      setFormError(
        'Assine com o dedo no quadro acima para validar o termo de adoção.',
      )
      return
    }

    const adopterPayload = {
      adopterName: adopterName.trim(),
      adopterCpf: adopterCpf.trim(),
      adopterPhone: formattedWhatsappDisplay.trim(),
      adopterAddress: adopterAddress.trim(),
      signatureDataUrl,
      verificationHash: liveSha256Hash,
      comfortAnswers: {
        housingType,
        escapeSafety,
        otherAnimals,
        environment: petEnvironment,
      },
    }

    setIsSubmitting(true)
    setFormError('')
    try {
      const adoptionResp = await onAdoptAnimal?.(selectedAnimal, adopterPayload)

      const resolvedProtocol =
        typeof adoptionResp === 'string'
          ? adoptionResp
          : adoptionResp?.protocol
      const resolvedHash =
        typeof adoptionResp === 'object' && adoptionResp?.verificationHash
          ? adoptionResp.verificationHash
          : liveSha256Hash

      setCompletedResult({
        protocol: resolvedProtocol || `TERMO-${new Date().getFullYear()}-0001`,
        sha256: resolvedHash,
      })
      setAdoptView('success')
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (err) {
      setFormError(
        err?.message ||
          'Não foi possível confirmar a adoção. Verifique os dados e tente novamente.',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  const normalizedQuery = searchQuery.trim().toLowerCase()

  const filteredAnimals = animals.filter((animal) => {
    const matchesFilter =
      activeFilter === 'todos'
        ? true
        : activeFilter === 'na-feira'
          ? Boolean(animal.isAtFair)
          : animal.species === activeFilter

    if (!matchesFilter) return false
    if (!normalizedQuery) return true

    const searchableText = [
      animal.name,
      animal.story,
      animal.locationLabel,
      animal.differentiation,
      animal.species,
      animal.size,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()

    return searchableText.includes(normalizedQuery)
  })

  // TELA INTEIRA: História completa do animal + Fluxo de Adoção em 3 Etapas
  if (selectedAnimal) {
    return (
      <div className="mx-auto flow-root min-h-dvh max-w-md">
        <div className="mx-[16px] my-[24px] pb-10 space-y-6">
          {/* Topo da tela inteira com marca do abrigo e navegação contextual */}
          <header className="flex h-10 items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-brand text-white shadow-xs">
                <BrandLogoIcon
                  iconName={branding?.iconName}
                  customLogoUrl={branding?.customLogoUrl}
                  className="h-5 w-5"
                />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-extrabold tracking-tight text-stone-900">
                  {shelterName}
                </p>
                <p className="text-[11px] font-medium text-stone-500">
                  {activeStepNumber > 0
                    ? `Adoção em 3 passos · Etapa ${activeStepNumber} de 3`
                    : adoptView === 'success'
                      ? 'Termo de adoção concluído'
                      : `História e adoção · ${selectedAnimal.locationLabel || 'Adoção responsável'}`}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleHeaderBack}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-stone-700 shadow-2xs transition-colors hover:bg-stone-100 active:scale-[0.98] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              <ArrowLeft
                className="h-3.5 w-3.5 text-brand"
                aria-hidden="true"
              />
              <span>
                {activeStepNumber > 1
                  ? 'Etapa anterior'
                  : activeStepNumber === 1
                    ? 'Ver história'
                    : 'Voltar'}
              </span>
            </button>
          </header>

          <main className="space-y-6">
            {/* Cabeçalho principal do animal e barra de progresso em 3 etapas */}
            <section
              aria-labelledby="catalog-animal-adopt-heading"
              className="space-y-4 rounded-2xl border border-stone-200/90 bg-white p-4 shadow-2xs"
            >
              <div className="flex items-center gap-3.5">
                <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-brand-soft text-brand">
                  {selectedAnimal.photo ? (
                    <img
                      src={selectedAnimal.photo}
                      alt={`Foto de ${selectedAnimal.name}`}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <PawPrint className="h-6 w-6" aria-hidden="true" />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1
                      id="catalog-animal-adopt-heading"
                      className="text-xl leading-tight font-extrabold tracking-tight text-stone-900"
                    >
                      {activeStepNumber > 0
                        ? `Adotar ${selectedAnimal.name}`
                        : selectedAnimal.name}
                    </h1>
                    {selectedAnimal.species && (
                      <span className="rounded-full border border-stone-200 bg-stone-50 px-2.5 py-0.5 text-[11px] font-semibold text-stone-700">
                        {selectedAnimal.species}
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs font-medium text-stone-500 tabular-nums">
                    {selectedAnimal.sex}
                    {selectedAnimal.weight ? ` · ${selectedAnimal.weight}` : ''}
                    {selectedAnimal.size ? ` · ${selectedAnimal.size}` : ''}
                  </p>
                </div>
              </div>

              {/* Indicador das 3 Etapas da Adoção */}
              {activeStepNumber > 0 && (
                <div
                  aria-label={`Etapa ${activeStepNumber} de 3`}
                  className="border-t border-stone-200/80 pt-3.5"
                >
                  <div className="grid grid-cols-3 gap-2">
                    {ADOPTION_STEPS.map((step) => {
                      const isDone = activeStepNumber > step.id
                      const isCurrent = activeStepNumber === step.id
                      return (
                        <div key={step.id} className="space-y-1.5">
                          <div
                            className={`h-1.5 w-full rounded-full transition-colors ${
                              isDone || isCurrent
                                ? 'bg-brand'
                                : 'bg-stone-200'
                            }`}
                          />
                          <p
                            className={`text-[11px] font-semibold tabular-nums ${
                              isCurrent
                                ? 'text-brand'
                                : isDone
                                  ? 'text-stone-700'
                                  : 'text-stone-400'
                            }`}
                          >
                            {step.label}
                          </p>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}
            </section>

            {/* VISÃO INICIAL EM TELA INTEIRA: História + Checklist + Botão Iniciar Adoção */}
            {adoptView === 'story' && (
              <section
                aria-label={`História completa de ${selectedAnimal.name}`}
                className="space-y-4 rounded-2xl border border-stone-200/90 bg-white p-4 shadow-2xs"
              >
                {selectedAnimal.photo && (
                  <div className="h-56 w-full overflow-hidden rounded-xl bg-stone-100">
                    <img
                      src={selectedAnimal.photo}
                      alt={`Foto em destaque de ${selectedAnimal.name}`}
                      className="h-full w-full object-cover"
                    />
                  </div>
                )}

                <div className="rounded-xl border border-brand-border bg-brand-soft p-3.5 text-xs">
                  <p className="font-semibold text-brand">
                    Localização:{' '}
                    {selectedAnimal.isAtFair
                      ? `Na feira hoje · ${selectedAnimal.locationLabel}`
                      : `Em Lar Temporário · ${selectedAnimal.locationLabel}`}
                  </p>
                  {selectedAnimal.differentiation && (
                    <p className="mt-1 text-stone-800">
                      <strong className="font-bold">Como identificar:</strong>{' '}
                      {selectedAnimal.differentiation}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <h2 className="text-xs font-bold tracking-wide text-stone-700 uppercase">
                    História do resgate e personalidade
                  </h2>
                  <p className="text-sm leading-relaxed text-stone-600">
                    {selectedAnimal.story ||
                      `Animal resgatado pela equipe de ${shelterName}, dócil, avaliado pela equipe veterinária e pronto para receber um lar cheio de carinho.`}
                  </p>
                </div>

                {selectedAnimal.healthChecklist?.length > 0 && (
                  <div className="space-y-2">
                    <h2 className="text-xs font-bold tracking-wide text-stone-700 uppercase">
                      Selo e checklist sanitário
                    </h2>
                    <div className="flex flex-wrap gap-1.5">
                      {selectedAnimal.healthChecklist.map((item) => (
                        <span
                          key={item}
                          className="inline-flex items-center gap-1 rounded-full border border-brand-border bg-brand-soft px-2.5 py-1 text-[11px] font-semibold text-brand"
                        >
                          <ShieldCheck
                            className="h-3.5 w-3.5 shrink-0"
                            aria-hidden="true"
                          />
                          <span>{item}</span>
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex flex-col gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setFormError('')
                      setAdoptView('step-1')
                      window.scrollTo({ top: 0, behavior: 'smooth' })
                    }}
                    className="flex w-full items-center justify-center gap-2 rounded-2xl bg-brand px-4 py-3.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-brand-hover active:scale-[0.99] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                  >
                    <HeartHandshake
                      className="h-4 w-4 shrink-0"
                      aria-hidden="true"
                    />
                    <span>Quero adotar {selectedAnimal.name} (3 etapas)</span>
                    <ArrowRight
                      className="h-4 w-4 shrink-0"
                      aria-hidden="true"
                    />
                  </button>

                  <button
                    type="button"
                    onClick={handleViewAllInCatalog}
                    className="w-full rounded-xl bg-stone-100 px-4 py-2.5 text-sm font-semibold text-stone-800 transition-colors hover:bg-stone-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                  >
                    Voltar para animais disponíveis
                  </button>
                </div>
              </section>
            )}

            {/* ETAPA 1 DE 3 EM TELA INTEIRA: Nome completo, CPF, WhatsApp e Endereço */}
            {adoptView === 'step-1' && (
              <section
                aria-label="Etapa 1: Seus dados pessoais"
                className="rounded-2xl border border-stone-200/90 bg-white p-4 shadow-2xs"
              >
                <form
                  onSubmit={handleStep1Next}
                  className="space-y-3.5"
                  noValidate
                >
                  <div className="rounded-xl border border-stone-200 bg-stone-50 p-3 text-xs text-stone-600">
                    <strong className="font-bold text-stone-900">
                      Etapa 1 de 3:
                    </strong>{' '}
                    Informe seus dados pessoais para emissão do Termo de Adoção
                    Responsável.
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="catalog-adopter-name"
                      className="block text-xs font-semibold text-stone-700"
                    >
                      Nome completo
                    </label>
                    <input
                      id="catalog-adopter-name"
                      type="text"
                      required
                      value={adopterName}
                      onChange={(event) => {
                        setAdopterName(event.target.value)
                        setFormError('')
                      }}
                      placeholder="Ex: Ana Paula Ferreira"
                      className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-brand focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="catalog-adopter-cpf"
                      className="block text-xs font-semibold text-stone-700"
                    >
                      CPF
                    </label>
                    <input
                      id="catalog-adopter-cpf"
                      type="text"
                      inputMode="numeric"
                      required
                      value={adopterCpf}
                      onChange={(event) => {
                        setAdopterCpf(formatCpf(event.target.value))
                        setFormError('')
                      }}
                      placeholder="000.000.000-00"
                      className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 tabular-nums placeholder:text-stone-400 focus:border-brand focus:outline-none"
                    />
                  </div>

                  <WhatsAppInput
                    id="catalog-adopter-whatsapp"
                    label="WhatsApp"
                    ddi={adopterDdi}
                    onDdiChange={setAdopterDdi}
                    phone={adopterPhone}
                    onPhoneChange={(nextPhone) => {
                      setAdopterPhone(nextPhone)
                      setFormError('')
                    }}
                  />

                  <div className="space-y-1.5">
                    <label
                      htmlFor="catalog-adopter-address"
                      className="block text-xs font-semibold text-stone-700"
                    >
                      Endereço completo
                    </label>
                    <input
                      id="catalog-adopter-address"
                      type="text"
                      required
                      value={adopterAddress}
                      onChange={(event) => {
                        setAdopterAddress(event.target.value)
                        setFormError('')
                      }}
                      placeholder="Ex: Rua São José, 240 · Centro, Montes Claros/MG"
                      className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-brand focus:outline-none"
                    />
                  </div>

                  {formError && (
                    <div
                      role="alert"
                      className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
                    >
                      {formError}
                    </div>
                  )}

                  <div className="flex justify-between gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setAdoptView('story')
                        setFormError('')
                        window.scrollTo({ top: 0, behavior: 'smooth' })
                      }}
                      className="rounded-xl bg-stone-100 px-4 py-2.5 text-sm font-semibold text-stone-800 hover:bg-stone-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                    >
                      Voltar
                    </button>
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-hover cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                    >
                      <span>Próxima etapa</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </form>
              </section>
            )}

            {/* ETAPA 2 DE 3 EM TELA INTEIRA: Perguntas sobre o seu lar e segurança */}
            {adoptView === 'step-2' && (
              <section
                aria-label="Etapa 2: Estrutura e segurança do seu lar"
                className="rounded-2xl border border-stone-200/90 bg-white p-4 shadow-2xs"
              >
                <form
                  onSubmit={handleStep2Next}
                  className="space-y-4"
                  noValidate
                >
                  <div className="rounded-xl border border-stone-200 bg-stone-50 p-3 text-xs text-stone-600">
                    <strong className="font-bold text-stone-900">
                      Etapa 2 de 3 · Seu lar:
                    </strong>{' '}
                    Conte sobre a estrutura e a segurança do seu lar para
                    receber {selectedAnimal.name}.
                  </div>

                  {/* Pergunta 1: Tipo de casa */}
                  <div className="space-y-1.5">
                    <span className="block text-xs font-semibold text-stone-700">
                      1. Qual é o tipo de moradia?
                    </span>
                    <div
                      role="group"
                      aria-label="Tipo de moradia"
                      className="grid grid-cols-2 gap-1.5"
                    >
                      {HOUSING_TYPE_OPTIONS.map((option) => {
                        const active = housingType === option
                        return (
                          <button
                            key={option}
                            type="button"
                            aria-pressed={active}
                            onClick={() => setHousingType(option)}
                            className={`rounded-xl border px-2.5 py-2.5 text-left text-xs font-semibold transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                              active
                                ? 'border-brand-border bg-brand-soft text-brand shadow-2xs'
                                : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
                            }`}
                          >
                            {option}
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  {/* Pergunta 2: Segurança do local contra fuga */}
                  <div className="space-y-1.5">
                    <span className="block text-xs font-semibold text-stone-700">
                      2. Como é a segurança do local contra fuga?
                    </span>
                    <div
                      role="group"
                      aria-label="Segurança do local contra fuga"
                      className="space-y-1.5"
                    >
                      {ESCAPE_SAFETY_OPTIONS.map((option) => {
                        const active = escapeSafety === option
                        return (
                          <button
                            key={option}
                            type="button"
                            aria-pressed={active}
                            onClick={() => setEscapeSafety(option)}
                            className={`flex w-full items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                              active
                                ? 'border-brand-border bg-brand-soft text-brand shadow-2xs'
                                : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
                            }`}
                          >
                            <span
                              className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                                active
                                  ? 'border-brand bg-brand text-white'
                                  : 'border-stone-300 bg-white'
                              }`}
                              aria-hidden="true"
                            >
                              {active && (
                                <Check
                                  className="h-2.5 w-2.5"
                                  aria-hidden="true"
                                />
                              )}
                            </span>
                            <span>{option}</span>
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  {/* Pergunta 3: Possui outros animais */}
                  <div className="space-y-1.5">
                    <span className="block text-xs font-semibold text-stone-700">
                      3. Possui outros animais no local?
                    </span>
                    <div
                      role="group"
                      aria-label="Outros animais no local"
                      className="grid grid-cols-2 gap-1.5"
                    >
                      {OTHER_ANIMALS_OPTIONS.map((option) => {
                        const active = otherAnimals === option
                        return (
                          <button
                            key={option}
                            type="button"
                            aria-pressed={active}
                            onClick={() => setOtherAnimals(option)}
                            className={`rounded-xl border px-2.5 py-2.5 text-left text-xs font-semibold transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                              active
                                ? 'border-brand-border bg-brand-soft text-brand shadow-2xs'
                                : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
                            }`}
                          >
                            {option}
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  {/* Pergunta 4: Acesso do pet na residência */}
                  <div className="space-y-1.5">
                    <span className="block text-xs font-semibold text-stone-700">
                      4. Onde o pet ficará acomodado?
                    </span>
                    <div
                      role="group"
                      aria-label="Acomodação do pet"
                      className="grid grid-cols-2 gap-1.5"
                    >
                      {PET_ENVIRONMENT_OPTIONS.map((option) => {
                        const active = petEnvironment === option
                        return (
                          <button
                            key={option}
                            type="button"
                            aria-pressed={active}
                            onClick={() => setPetEnvironment(option)}
                            className={`rounded-xl border px-2.5 py-2.5 text-left text-xs font-semibold transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                              active
                                ? 'border-brand-border bg-brand-soft text-brand shadow-2xs'
                                : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
                            }`}
                          >
                            {option}
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  <div className="flex justify-between gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setAdoptView('step-1')
                        setFormError('')
                        window.scrollTo({ top: 0, behavior: 'smooth' })
                      }}
                      className="rounded-xl bg-stone-100 px-4 py-2.5 text-sm font-semibold text-stone-800 hover:bg-stone-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                    >
                      Voltar
                    </button>
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-hover cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                    >
                      <span>Ir para assinatura</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </form>
              </section>
            )}

            {/* ETAPA 3 DE 3 EM TELA INTEIRA: Termo de responsabilidade + Assinatura com o dedo na tela + Hash SHA-256 + Confirmar adoção */}
            {adoptView === 'step-3' && (
              <section
                aria-label="Etapa 3: Termo de responsabilidade e assinatura digital"
                className="rounded-2xl border border-stone-200/90 bg-white p-4 shadow-2xs"
              >
                <form
                  onSubmit={handleConfirmAdoption}
                  className="space-y-4"
                  noValidate
                >
                  {/* Termo de responsabilidade */}
                  <div className="space-y-2 rounded-xl border border-stone-200 bg-stone-50 p-3.5 text-xs">
                    <p className="font-bold text-stone-900">
                      Termo de Responsabilidade de Adoção
                    </p>
                    <p className="text-[11px] text-stone-600 tabular-nums">
                      Adotante: <strong>{adopterName}</strong> (CPF {adopterCpf}
                      ) · Moradia: {housingType} ({escapeSafety})
                    </p>
                    <ul className="space-y-1.5 border-t border-stone-200/80 pt-2 text-[11px] text-stone-600">
                      {adoptionTermClauses.map((clause) => (
                        <li key={clause} className="flex items-start gap-1.5">
                          <Check
                            className="mt-0.5 h-3 w-3 shrink-0 text-brand"
                            aria-hidden="true"
                          />
                          <span className="leading-snug">{clause}</span>
                        </li>
                      ))}
                    </ul>

                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={acceptedClauses}
                      onClick={() => {
                        setAcceptedClauses((prev) => !prev)
                        setFormError('')
                      }}
                      className="mt-2 flex w-full items-center gap-2 rounded-lg border border-brand-border bg-white px-2.5 py-2 text-left text-xs font-semibold text-stone-800 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                    >
                      <span
                        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-md border ${
                          acceptedClauses
                            ? 'border-brand bg-brand text-white'
                            : 'border-stone-300 bg-white'
                        }`}
                        aria-hidden="true"
                      >
                        {acceptedClauses && (
                          <Check className="h-3 w-3" aria-hidden="true" />
                        )}
                      </span>
                      <span>
                        Declaro que li e aceito o Termo de Responsabilidade
                      </span>
                    </button>
                  </div>

                  {/* Assinatura com o dedo na tela */}
                  <FingerSignaturePad
                    value={signatureDataUrl}
                    onChange={(nextDataUrl) => {
                      setSignatureDataUrl(nextDataUrl)
                      setFormError('')
                    }}
                  />

                  {/* Hash SHA-256 para imutabilidade */}
                  <div className="space-y-1.5 rounded-xl border border-brand-border bg-brand-soft p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-brand">
                        <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Hash SHA-256 (Imutabilidade)</span>
                      </span>
                      <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-brand">
                        {signatureDataUrl ? 'Selado' : 'Aguardando traço'}
                      </span>
                    </div>
                    <p className="rounded-lg border border-stone-200 bg-white p-2 font-mono text-[10px] leading-relaxed break-all text-stone-700">
                      {liveSha256Hash}
                    </p>
                    <p className="text-[10px] text-stone-600">
                      Gerado a partir dos seus dados, informações sobre o seu
                      lar e traço biométrico da assinatura.
                    </p>
                  </div>

                  {formError && (
                    <div
                      role="alert"
                      className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
                    >
                      {formError}
                    </div>
                  )}

                  <div className="flex justify-between gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setAdoptView('step-2')
                        setFormError('')
                        window.scrollTo({ top: 0, behavior: 'smooth' })
                      }}
                      className="rounded-xl bg-stone-100 px-4 py-2.5 text-sm font-semibold text-stone-800 hover:bg-stone-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                    >
                      Voltar
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="flex-1 rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-hover active:scale-[0.99] disabled:opacity-60 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                    >
                      {isSubmitting ? 'Registrando termo...' : 'Confirmar adoção'}
                    </button>
                  </div>
                </form>
              </section>
            )}

            {/* TELA DE SUCESSO APÓS CONFIRMAR ADOÇÃO */}
            {adoptView === 'success' && completedResult && (
              <section
                aria-label="Adoção confirmada"
                className="space-y-4 rounded-2xl border border-stone-200/90 bg-white p-4 shadow-2xs"
              >
                <div className="space-y-2 rounded-xl border border-brand-border bg-brand-soft p-4 text-sm text-brand">
                  <div className="flex items-center gap-2 font-bold">
                    <FileCheck className="h-5 w-5" aria-hidden="true" />
                    <span>Adoção confirmada e termo assinado!</span>
                  </div>
                  <p className="text-xs leading-relaxed text-stone-700">
                    A adoção de <strong>{selectedAnimal.name}</strong> foi
                    registrada sob o protocolo{' '}
                    <span className="font-mono font-bold text-stone-900">
                      {completedResult.protocol}
                    </span>
                    .
                  </p>
                  <div className="rounded-lg border border-stone-200 bg-white p-2 text-[10px] text-stone-600">
                    <span className="block font-bold text-stone-800">
                      Hash SHA-256 registrado:
                    </span>
                    <span className="font-mono break-all">
                      {completedResult.sha256}
                    </span>
                  </div>
                </div>

                {onOpenAdoptionJourney && (
                  <button
                    type="button"
                    onClick={() => onOpenAdoptionJourney(selectedAnimal.name)}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-brand-hover active:scale-[0.99] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                  >
                    <HeartHandshake
                      className="h-4 w-4 shrink-0"
                      aria-hidden="true"
                    />
                    <span>Abrir minha jornada de adaptação (Dias 1 a 15)</span>
                    <ArrowRight
                      className="h-4 w-4 shrink-0"
                      aria-hidden="true"
                    />
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleReturnFromStory}
                  className={`w-full rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                    onOpenAdoptionJourney
                      ? 'bg-stone-100 text-stone-800 hover:bg-stone-200'
                      : 'bg-brand text-white hover:bg-brand-hover'
                  }`}
                >
                  Concluir
                </button>
              </section>
            )}
          </main>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto flow-root min-h-dvh max-w-md">
      <div className="mx-[16px] my-[24px] pb-10 space-y-6">
        {/* Topo com marca do abrigo e botão voltar */}
        <header className="flex h-10 items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-brand text-white shadow-xs">
              <BrandLogoIcon
                iconName={branding?.iconName}
                customLogoUrl={branding?.customLogoUrl}
                className="h-5 w-5"
              />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-extrabold tracking-tight text-stone-900">
                {shelterName}
              </p>
              <p className="text-[11px] font-medium text-stone-500">
                Catálogo de adoção responsável
              </p>
            </div>
          </div>

          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-stone-700 shadow-2xs transition-colors hover:bg-stone-100 active:scale-[0.98] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              <ArrowLeft
                className="h-3.5 w-3.5 text-brand"
                aria-hidden="true"
              />
              <span>Voltar</span>
            </button>
          )}
        </header>

        <main className="space-y-6">
          {/* Cabeçalho de página + Busca + Filtros */}
          <section
            aria-labelledby="public-catalog-heading"
            className="space-y-3.5 rounded-2xl border border-stone-200/90 bg-white p-4 shadow-2xs"
          >
            <div className="flex items-center justify-between gap-2">
              <h1
                id="public-catalog-heading"
                className="text-xl leading-tight font-extrabold tracking-tight text-stone-900"
              >
                Animais para adoção
              </h1>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-border bg-brand-soft px-2.5 py-1 text-[11px] font-semibold text-brand tabular-nums">
                <span
                  className="h-1.5 w-1.5 rounded-full bg-brand"
                  aria-hidden="true"
                />
                <span>
                  {animals.length}{' '}
                  {animals.length === 1 ? 'disponível' : 'disponíveis'}
                </span>
              </span>
            </div>

            <p className="text-xs leading-relaxed text-stone-600">
              Todos os animais contam com avaliação veterinária, checklist
              sanitário e processo de adoção digital em 3 etapas.
            </p>

            {/* Campo de busca */}
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-stone-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Buscar por nome, porte ou história..."
                aria-label="Buscar animais para adoção"
                className="w-full rounded-xl border border-stone-300 bg-white py-2.5 pr-3.5 pl-9 text-sm text-stone-900 placeholder:text-stone-400 focus:border-brand focus:outline-none"
              />
            </div>

            {/* Pílulas de filtro rápido */}
            <div
              role="group"
              aria-label="Filtrar animais por categoria"
              className="flex flex-wrap gap-1.5"
            >
              {CATALOG_FILTERS.map((filter) => {
                const isActive = activeFilter === filter.id
                return (
                  <button
                    key={filter.id}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setActiveFilter(filter.id)}
                    className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                      isActive
                        ? 'border-brand bg-brand text-white shadow-2xs'
                        : 'border-stone-200 bg-stone-50 text-stone-700 hover:bg-stone-100'
                    }`}
                  >
                    {filter.label}
                  </button>
                )
              })}
            </div>
          </section>

          {/* Lista de animais disponíveis */}
          <section
            aria-labelledby="catalog-list-title"
            className="space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <h2
                id="catalog-list-title"
                className="text-base font-bold tracking-tight text-stone-900"
              >
                {activeFilter === 'na-feira'
                  ? 'Na feira de adoção hoje'
                  : activeFilter === 'Cachorro'
                    ? 'Cachorros disponíveis'
                    : activeFilter === 'Gato'
                      ? 'Gatos disponíveis'
                      : 'Todos os animais'}
              </h2>
              <span className="text-xs font-medium text-stone-500 tabular-nums">
                {filteredAnimals.length}{' '}
                {filteredAnimals.length === 1 ? 'resultado' : 'resultados'}
              </span>
            </div>

            {filteredAnimals.length > 0 ? (
              <div className="space-y-3.5">
                {filteredAnimals.map((animal) => (
                  <article
                    key={animal.id}
                    className="space-y-3.5 rounded-2xl border border-stone-200/90 bg-white p-3.5 shadow-2xs"
                  >
                    <div className="flex gap-3.5">
                      {/* Foto do animal */}
                      <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-stone-100 text-brand">
                        {animal.photo ? (
                          <img
                            src={animal.photo}
                            alt={`Foto de ${animal.name}`}
                            className="h-full w-full object-cover"
                            loading="lazy"
                          />
                        ) : (
                          <span className="flex h-full w-full items-center justify-center bg-brand-soft text-brand">
                            <PawPrint className="h-8 w-8" aria-hidden="true" />
                          </span>
                        )}
                      </div>

                      {/* Dados principais */}
                      <div className="flex min-w-0 flex-1 flex-col justify-between py-0.5">
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="truncate text-base font-bold text-stone-900">
                              {animal.name}
                            </h3>
                            <span className="shrink-0 rounded-full border border-stone-200 bg-stone-50 px-2 py-0.5 text-[11px] font-semibold text-stone-700">
                              {animal.species}
                            </span>
                          </div>

                          <p className="mt-0.5 text-xs font-medium text-stone-500 tabular-nums">
                            {animal.sex}
                            {animal.size ? ` · ${animal.size}` : ''}
                            {animal.weight ? ` · ${animal.weight}` : ''}
                          </p>
                        </div>

                        {/* Badge de localização: Feira ou Lar Temporário */}
                        <div className="mt-2">
                          <span
                            className={`inline-flex max-w-full items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
                              animal.isAtFair
                                ? 'border-brand-border bg-brand-soft text-brand'
                                : 'border-stone-200 bg-stone-50 text-stone-700'
                            }`}
                          >
                            {animal.isAtFair ? (
                              <MapPin
                                className="h-3 w-3 shrink-0 text-brand"
                                aria-hidden="true"
                              />
                            ) : (
                              <Home
                                className="h-3 w-3 shrink-0 text-stone-500"
                                aria-hidden="true"
                              />
                            )}
                            <span className="truncate">
                              {animal.isAtFair
                                ? `Na feira hoje · ${animal.locationLabel}`
                                : `Em Lar Temporário · ${animal.locationLabel}`}
                            </span>
                          </span>
                        </div>
                      </div>
                    </div>

                    {animal.differentiation && (
                      <div className="flex items-start gap-1.5 rounded-xl border border-brand-border bg-brand-soft px-2.5 py-1.5 text-xs">
                        <Tag
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand"
                          aria-hidden="true"
                        />
                        <p className="leading-snug text-stone-800">
                          <strong className="font-bold text-brand">
                            Identificação:
                          </strong>{' '}
                          {animal.differentiation}
                        </p>
                      </div>
                    )}

                    {animal.story && (
                      <p className="line-clamp-2 text-xs leading-relaxed text-stone-600">
                        {animal.story}
                      </p>
                    )}

                    {/* Tags do checklist sanitário */}
                    {animal.healthChecklist?.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {animal.healthChecklist.map((item) => (
                          <span
                            key={item}
                            className="inline-flex items-center gap-1 rounded-full border border-stone-200 bg-stone-50 px-2.5 py-0.5 text-[11px] font-medium text-stone-700"
                          >
                            <ShieldCheck
                              className="h-3 w-3 shrink-0 text-brand"
                              aria-hidden="true"
                            />
                            <span>{item}</span>
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Botão Ver história e adotar */}
                    <button
                      type="button"
                      onClick={() => handleOpenAnimalStory(animal)}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white shadow-2xs transition-all hover:bg-brand-hover active:scale-[0.99] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                    >
                      <HeartHandshake
                        className="h-4 w-4 shrink-0"
                        aria-hidden="true"
                      />
                      <span>Ver história e adotar</span>
                      <ArrowRight
                        className="h-4 w-4 shrink-0"
                        aria-hidden="true"
                      />
                    </button>
                  </article>
                ))}
              </div>
            ) : (
              <div className="space-y-2 rounded-2xl border border-stone-200/90 bg-white p-6 text-center shadow-2xs">
                <p className="text-sm font-bold text-stone-900">
                  Nenhum animal encontrado para este filtro
                </p>
                <p className="text-xs text-stone-500">
                  Experimente limpar a busca ou selecionar a categoria
                  &ldquo;Todos&rdquo;.
                </p>
              </div>
            )}
          </section>
        </main>
      </div>
    </div>
  )
}
