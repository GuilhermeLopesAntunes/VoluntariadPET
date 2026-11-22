import { useState } from 'react'
import { Dialog } from 'radix-ui'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  FileCheck,
  HeartHandshake,
  Lock,
  PawPrint,
  QrCode,
  ShieldCheck,
  Tag,
  X,
} from 'lucide-react'
import {
  ADOPTION_TERM_CLAUSES,
  ESCAPE_SAFETY_OPTIONS,
  HOUSING_TYPE_OPTIONS,
  OTHER_ANIMALS_OPTIONS,
  PET_ENVIRONMENT_OPTIONS,
  SHELTER_DISPLAY_NAME,
  computeSha256Hex,
  formatCpf,
} from '../data/fairQrData'
import { DEFAULT_DDI } from '../data/staffLoginData'
import { FingerSignaturePad } from './FingerSignaturePad'
import { WhatsAppInput } from './WhatsAppInput'

const ADOPTION_STEPS = [
  { id: 1, label: '1. Seus dados' },
  { id: 2, label: '2. Seu lar' },
  { id: 3, label: '3. Assinatura' },
]

export function FairPenScannedPage({ pen, onBack, onAdoptAnimal }) {
  const [selectedAnimal, setSelectedAnimal] = useState(null)
  // 'story' | 'step-1' | 'step-2' | 'step-3' | 'success'
  const [adoptView, setAdoptView] = useState('story')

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
  const [completedResult, setCompletedResult] = useState(null)

  const penTitle = pen.name
    ? `Cercadinho #${pen.number} · ${pen.name}`
    : `Cercadinho #${pen.number}`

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
        shelter: SHELTER_DISPLAY_NAME,
        penNumber: pen.number,
        animalId: selectedAnimal.animalId,
        animalName: selectedAnimal.name,
        differentiation: selectedAnimal.differentiation,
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
  }

  function handleCloseModal() {
    setSelectedAnimal(null)
    setAdoptView('story')
    setFormError('')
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

    if (cpfDigits.length !== 11) {
      setFormError('Informe um CPF válido com 11 números.')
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
  }

  function handleStep2Next(event) {
    event.preventDefault()
    setFormError('')
    setAdoptView('step-3')
  }

  function handleConfirmAdoption(event) {
    event.preventDefault()
    if (!selectedAnimal) return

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

    const protocol = onAdoptAnimal?.(pen, selectedAnimal, {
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
    })

    setCompletedResult({
      protocol: protocol || 'TERMO-2026-0199',
      sha256: liveSha256Hash,
    })
    setAdoptView('success')
  }

  return (
    <div className="mx-auto flow-root min-h-dvh max-w-md">
      <div className="mx-[16px] my-[24px] pb-10 space-y-6">
        {/* Topo com marca do abrigo e botão voltar para a gestão */}
        <header className="flex h-10 items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand text-white shadow-xs">
              <PawPrint className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-extrabold tracking-tight text-stone-900">
                {SHELTER_DISPLAY_NAME}
              </p>
              <p className="text-[11px] font-medium text-stone-500">
                Ficha pública do cercadinho
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-stone-700 shadow-2xs transition-colors hover:bg-stone-100 active:scale-[0.98] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
            <span>Voltar</span>
          </button>
        </header>

        <main className="space-y-6">
          {/* Banner principal com Número e Nome do cercadinho */}
          <section
            aria-labelledby="scanned-pen-heading"
            className="space-y-2.5 rounded-2xl border border-stone-200/90 bg-white p-4 shadow-2xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-2.5 py-1 text-xs font-bold text-white tabular-nums">
                <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Cercadinho #{pen.number}</span>
              </span>

              <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-border bg-brand-soft px-2.5 py-1 text-[11px] font-semibold text-brand tabular-nums">
                <span
                  className="h-1.5 w-1.5 rounded-full bg-brand"
                  aria-hidden="true"
                />
                <span>
                  {pen.animals.length}{' '}
                  {pen.animals.length === 1
                    ? 'animal nesta baia'
                    : 'animais nesta baia'}
                </span>
              </span>
            </div>

            <div className="space-y-1">
              <h1
                id="scanned-pen-heading"
                className="text-[1.5rem] leading-tight font-extrabold tracking-tight text-stone-900"
              >
                {pen.name ? pen.name : `Cercadinho #${pen.number}`}
              </h1>
              <p className="text-xs leading-relaxed text-stone-600">
                Observe a identificação (coleira, bandana ou pelagem) ao lado da
                foto para reconhecer cada animal no cercadinho.
              </p>
            </div>
          </section>

          {/* Lista dos animais no cercadinho */}
          <section
            aria-labelledby="scanned-animals-title"
            className="space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <h2
                id="scanned-animals-title"
                className="text-base font-bold tracking-tight text-stone-900"
              >
                Animais neste cercadinho
              </h2>
              <span className="text-xs font-medium text-stone-500 tabular-nums">
                Toque para conhecer
              </span>
            </div>

            {pen.animals.length > 0 ? (
              <div className="space-y-3.5">
                {pen.animals.map((animal) => (
                  <article
                    key={animal.id}
                    className="space-y-3.5 rounded-2xl border border-stone-200/90 bg-white p-3.5 shadow-2xs"
                  >
                    <div className="flex gap-3.5">
                      {/* Fotinha do animal ao lado */}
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

                      {/* Dados e identificação do animal */}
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
                            {animal.weight ? ` · ${animal.weight}` : ''}
                            {animal.size ? ` · ${animal.size}` : ''}
                          </p>
                        </div>

                        {/* Como identificar no cercadinho (Pelagem, coleira, etc.) */}
                        <div className="mt-2 flex items-start gap-1.5 rounded-xl border border-brand-border bg-brand-soft px-2.5 py-1.5 text-xs">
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
                      </div>
                    </div>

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
              <div className="rounded-2xl border border-stone-200/90 bg-white p-6 text-center shadow-2xs">
                <p className="text-sm font-bold text-stone-900">
                  Todos os animais deste cercadinho já foram adotados!
                </p>
                <p className="mt-1 text-xs text-stone-500">
                  Consulte os outros cercadinhos da feira para conhecer mais
                  animais disponíveis.
                </p>
              </div>
            )}
          </section>
        </main>
      </div>

      {/* Modal: História completa do animal + Fluxo de Adoção em 3 Etapas */}
      <Dialog.Root
        open={Boolean(selectedAnimal)}
        onOpenChange={(open) => {
          if (!open) handleCloseModal()
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-stone-950/50 backdrop-blur-[2px]" />
          <Dialog.Content className="fixed top-1/2 left-1/2 z-50 max-h-[92dvh] w-[calc(100%-24px)] max-w-sm -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl bg-white p-5 shadow-xl ring-1 ring-stone-200">
            {selectedAnimal && (
              <>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-brand-soft text-brand">
                      {selectedAnimal.photo ? (
                        <img
                          src={selectedAnimal.photo}
                          alt={`Foto de ${selectedAnimal.name}`}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <PawPrint className="h-5 w-5" aria-hidden="true" />
                      )}
                    </span>
                    <div>
                      <Dialog.Title className="text-lg font-bold text-stone-900">
                        {activeStepNumber > 0
                          ? `Adotar ${selectedAnimal.name}`
                          : selectedAnimal.name}
                      </Dialog.Title>
                      <Dialog.Description className="text-xs font-medium text-stone-500 tabular-nums">
                        {selectedAnimal.species} · {selectedAnimal.sex}
                        {selectedAnimal.weight
                          ? ` · ${selectedAnimal.weight}`
                          : ''}{' '}
                        · {selectedAnimal.size}
                      </Dialog.Description>
                    </div>
                  </div>

                  <Dialog.Close asChild>
                    <button
                      type="button"
                      aria-label="Fechar"
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-stone-500 hover:bg-stone-100 hover:text-stone-800 cursor-pointer"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </Dialog.Close>
                </div>

                {/* Indicador das 3 Etapas da Adoção */}
                {activeStepNumber > 0 && (
                  <div
                    aria-label={`Etapa ${activeStepNumber} de 3`}
                    className="mt-4 space-y-2"
                  >
                    <div className="grid grid-cols-3 gap-1.5">
                      {ADOPTION_STEPS.map((step) => {
                        const isDone = activeStepNumber > step.id
                        const isCurrent = activeStepNumber === step.id
                        return (
                          <div key={step.id} className="space-y-1">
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

                {/* VISÃO INICIAL: História + Checklist + Botão Iniciar Adoção */}
                {adoptView === 'story' && (
                  <div className="mt-4 space-y-4">
                    {selectedAnimal.photo && (
                      <div className="h-44 w-full overflow-hidden rounded-xl bg-stone-100">
                        <img
                          src={selectedAnimal.photo}
                          alt={`Foto em destaque de ${selectedAnimal.name}`}
                          className="h-full w-full object-cover"
                        />
                      </div>
                    )}

                    <div className="rounded-xl border border-brand-border bg-brand-soft p-3 text-xs">
                      <p className="font-semibold text-brand">
                        Localização: {penTitle}
                      </p>
                      <p className="mt-1 text-stone-800">
                        <strong className="font-bold">Como identificar:</strong>{' '}
                        {selectedAnimal.differentiation}
                      </p>
                    </div>

                    <div className="space-y-1.5">
                      <h3 className="text-xs font-bold tracking-wide text-stone-700 uppercase">
                        História do resgate e personalidade
                      </h3>
                      <p className="text-sm leading-relaxed text-stone-600">
                        {selectedAnimal.story ||
                          'Animal resgatado pela equipe do VoluntariadPET, dócil, avaliado pela equipe veterinária e pronto para receber um lar cheio de carinho.'}
                      </p>
                    </div>

                    {selectedAnimal.healthChecklist?.length > 0 && (
                      <div className="space-y-2">
                        <h3 className="text-xs font-bold tracking-wide text-stone-700 uppercase">
                          Selo e checklist sanitário
                        </h3>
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

                    <div className="flex flex-col gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          setFormError('')
                          setAdoptView('step-1')
                        }}
                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-brand-hover active:scale-[0.99] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                      >
                        <HeartHandshake
                          className="h-4 w-4 shrink-0"
                          aria-hidden="true"
                        />
                        <span>
                          Quero adotar {selectedAnimal.name} (3 etapas)
                        </span>
                      </button>

                      <Dialog.Close asChild>
                        <button
                          type="button"
                          className="w-full rounded-xl bg-stone-100 px-4 py-2.5 text-sm font-semibold text-stone-800 hover:bg-stone-200 cursor-pointer"
                        >
                          Voltar para o cercadinho
                        </button>
                      </Dialog.Close>
                    </div>
                  </div>
                )}

                {/* ETAPA 1 DE 3: Nome completo, CPF, WhatsApp e Endereço */}
                {adoptView === 'step-1' && (
                  <form
                    onSubmit={handleStep1Next}
                    className="mt-4 space-y-3.5"
                    noValidate
                  >
                    <div className="rounded-xl border border-stone-200 bg-stone-50 p-3 text-xs text-stone-600">
                      <strong className="font-bold text-stone-900">
                        Etapa 1 de 3:
                      </strong>{' '}
                      Informe seus dados pessoais para emissão do Termo de
                      Adoção Responsável.
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="adopter-name"
                        className="block text-xs font-semibold text-stone-700"
                      >
                        Nome completo
                      </label>
                      <input
                        id="adopter-name"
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
                        htmlFor="adopter-cpf"
                        className="block text-xs font-semibold text-stone-700"
                      >
                        CPF
                      </label>
                      <input
                        id="adopter-cpf"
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
                      id="adopter-whatsapp"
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
                        htmlFor="adopter-address"
                        className="block text-xs font-semibold text-stone-700"
                      >
                        Endereço completo
                      </label>
                      <input
                        id="adopter-address"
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

                    <div className="flex justify-between gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setAdoptView('story')
                          setFormError('')
                        }}
                        className="rounded-xl bg-stone-100 px-4 py-2.5 text-sm font-semibold text-stone-800 hover:bg-stone-200 cursor-pointer"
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
                )}

                {/* ETAPA 2 DE 3: Perguntas sobre o seu lar e segurança */}
                {adoptView === 'step-2' && (
                  <form
                    onSubmit={handleStep2Next}
                    className="mt-4 space-y-3.5"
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
                              className={`rounded-xl border px-2.5 py-2 text-left text-xs font-semibold transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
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
                              className={`flex w-full items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs font-semibold transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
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
                              className={`rounded-xl border px-2.5 py-2 text-left text-xs font-semibold transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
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
                              className={`rounded-xl border px-2.5 py-2 text-left text-xs font-semibold transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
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

                    <div className="flex justify-between gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setAdoptView('step-1')
                          setFormError('')
                        }}
                        className="rounded-xl bg-stone-100 px-4 py-2.5 text-sm font-semibold text-stone-800 hover:bg-stone-200 cursor-pointer"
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
                )}

                {/* ETAPA 3 DE 3: Termo de responsabilidade + Assinatura com o dedo na tela + Hash SHA-256 + Confirmar adoção */}
                {adoptView === 'step-3' && (
                  <form
                    onSubmit={handleConfirmAdoption}
                    className="mt-4 space-y-3.5"
                    noValidate
                  >
                    {/* Termo de responsabilidade */}
                    <div className="space-y-2 rounded-xl border border-stone-200 bg-stone-50 p-3 text-xs">
                      <p className="font-bold text-stone-900">
                        Termo de Responsabilidade de Adoção
                      </p>
                      <p className="text-[11px] text-stone-600 tabular-nums">
                        Adotante: <strong>{adopterName}</strong> (CPF{' '}
                        {adopterCpf}) · Moradia: {housingType} ({escapeSafety})
                      </p>
                      <ul className="space-y-1 border-t border-stone-200/80 pt-2 text-[11px] text-stone-600">
                        {ADOPTION_TERM_CLAUSES.map((clause) => (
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
                        className="mt-2 flex w-full items-center gap-2 rounded-lg border border-brand-border bg-white px-2.5 py-2 text-left text-xs font-semibold text-stone-800 cursor-pointer"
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

                    <div className="flex justify-between gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setAdoptView('step-2')
                          setFormError('')
                        }}
                        className="rounded-xl bg-stone-100 px-4 py-2.5 text-sm font-semibold text-stone-800 hover:bg-stone-200 cursor-pointer"
                      >
                        Voltar
                      </button>
                      <button
                        type="submit"
                        className="flex-1 rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-hover active:scale-[0.99] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                      >
                        Confirmar adoção
                      </button>
                    </div>
                  </form>
                )}

                {/* TELA DE SUCESSO APÓS CONFIRMAR ADOÇÃO */}
                {adoptView === 'success' && completedResult && (
                  <div className="mt-4 space-y-4">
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

                    <button
                      type="button"
                      onClick={handleCloseModal}
                      className="w-full rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-hover cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                    >
                      Concluir
                    </button>
                  </div>
                )}
              </>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  )
}
