import { useState } from 'react'
import { Dialog } from 'radix-ui'
import {
  ArrowLeft,
  Check,
  Eye,
  FileCheck,
  HeartHandshake,
  PawPrint,
  Pencil,
  Plus,
  QrCode,
  ShieldCheck,
  Tag,
  Trash2,
  X,
} from 'lucide-react'
import {
  DIFFERENTIATION_SUGGESTIONS,
  getAdoptionTermClauses,
} from '../data/fairQrData'
import { api } from '../services/api'
import { ConfirmDialog } from './ConfirmDialog'
import { FairPenQrTotemModal } from './FairPenQrTotemModal'
import { FairPenScannedPage } from './FairPenScannedPage'

export function AdoptionFairQrPage({
  onBack,
  isAdmin = true,
  onOpenAdoptionJourney,
  pens: externalPens,
  onPensChange,
  adoptedPets: externalAdoptedPets,
  onAdoptedPetsChange,
  baseAnimals: externalBaseAnimals,
  staffName = 'Coordenação da ONG',
  branding,
  onAdoptAnimal,
  onNotify,
}) {
  const adoptionTermClauses = getAdoptionTermClauses(branding?.ongName)
  const [internalPens, setInternalPens] = useState([])
  const [internalAdoptedPets, setInternalAdoptedPets] = useState([])
  const [internalBaseAnimals] = useState([])

  const pens = externalPens ?? internalPens
  const setPens = onPensChange ?? setInternalPens
  const adoptedPets = externalAdoptedPets ?? internalAdoptedPets
  const setAdoptedPets = onAdoptedPetsChange ?? setInternalAdoptedPets
  const baseAnimals = externalBaseAnimals ?? internalBaseAnimals

  const availableBaseAnimals = baseAnimals.filter(
    (animal) => !adoptedPets.some((a) => a.animalId === animal.id),
  )

  // Modal: Criar novo cercadinho / baia
  const [createPenOpen, setCreatePenOpen] = useState(false)
  const [penNumber, setPenNumber] = useState('04')
  const [penName, setPenName] = useState('')
  // Mapa { [animalId]: differentiationString } dos animais selecionados para o novo cercadinho
  const [selectedPenAnimals, setSelectedPenAnimals] = useState({})
  const [createPenError, setCreatePenError] = useState('')

  // Modal: Adicionar animal da base a um cercadinho existente
  const [targetPenId, setTargetPenId] = useState(null)
  const [addAnimalId, setAddAnimalId] = useState(
    availableBaseAnimals[0]?.id ?? '',
  )
  const [addDifferentiation, setAddDifferentiation] = useState('')
  const [addAnimalError, setAddAnimalError] = useState('')

  // Modal: Visualizar Totem QR Code quadrado para impressão em PDF
  const [qrModalPen, setQrModalPen] = useState(null)

  // Tela pública simulando quando a pessoa escaneia o QR Code do cercadinho
  const [scannedPenId, setScannedPenId] = useState(null)

  // Modal: Visualizar Termo de Adoção Assinado
  const [selectedAdoptedPet, setSelectedAdoptedPet] = useState(null)

  // Modal: Editar cercadinho / baia
  const [editingPen, setEditingPen] = useState(null)
  const [editPenNumber, setEditPenNumber] = useState('')
  const [editPenName, setEditPenName] = useState('')
  const [editPenError, setEditPenError] = useState('')

  // Modal: Editar diferenciação de animal no cercadinho
  const [editingPenAnimalCtx, setEditingPenAnimalCtx] = useState(null)
  const [editAnimalDiff, setEditAnimalDiff] = useState('')
  const [editAnimalDiffError, setEditAnimalDiffError] = useState('')
  const [isPenSubmitting, setIsPenSubmitting] = useState(false)

  function handleOpenEditPen(pen) {
    setEditingPen(pen)
    setEditPenNumber(pen.number ?? '')
    setEditPenName(pen.name ?? '')
    setEditPenError('')
  }

  async function handleEditPenSubmit(event) {
    event.preventDefault()
    if (!editingPen || isPenSubmitting) return
    const cleanNum = editPenNumber.trim()
    const cleanName = editPenName.trim()
    if (!cleanNum) {
      setEditPenError('Informe o número do cercadinho ou baia.')
      return
    }

    setIsPenSubmitting(true)
    setEditPenError('')
    try {
      const saved = await api.updateFairPen(editingPen.id, {
        number: cleanNum,
        name: cleanName,
      })
      if (saved?.id) {
        setPens((prev) =>
          prev.map((p) => (p.id === saved.id ? saved : p)),
        )
      }
      setEditingPen(null)
      onNotify?.('Cercadinho atualizado com sucesso!', 'success')
    } catch (err) {
      setEditPenError(
        err?.message || 'Não foi possível atualizar o cercadinho.',
      )
    } finally {
      setIsPenSubmitting(false)
    }
  }

  async function handleDeletePen(penId) {
    try {
      await api.deleteFairPen(penId)
      setPens((prev) => prev.filter((p) => p.id !== penId))
      onNotify?.('Cercadinho excluído com sucesso.', 'success')
    } catch (err) {
      onNotify?.(
        err?.message || 'Não foi possível excluir o cercadinho.',
        'error',
      )
    }
  }

  function handleOpenEditPenAnimal(pen, animal) {
    setEditingPenAnimalCtx({ penId: pen.id, animal })
    setEditAnimalDiff(animal.differentiation ?? '')
    setEditAnimalDiffError('')
  }

  async function handleEditPenAnimalSubmit(event) {
    event.preventDefault()
    if (!editingPenAnimalCtx || isPenSubmitting) return
    const { penId, animal } = editingPenAnimalCtx
    const cleanDiff = editAnimalDiff.trim()
    if (!cleanDiff) {
      setEditAnimalDiffError(
        'Informe uma característica visual para identificar o animal.',
      )
      return
    }

    setIsPenSubmitting(true)
    setEditAnimalDiffError('')
    try {
      const savedPen = await api.updateFairPenAnimal(penId, animal.id, {
        animalId: animal.animalId || animal.id,
        differentiation: cleanDiff,
      })
      if (savedPen?.id) {
        setPens((prev) =>
          prev.map((p) => (p.id === savedPen.id ? savedPen : p)),
        )
      }
      setEditingPenAnimalCtx(null)
      onNotify?.('Diferenciação atualizada!', 'success')
    } catch (err) {
      setEditAnimalDiffError(
        err?.message || 'Não foi possível atualizar a diferenciação.',
      )
    } finally {
      setIsPenSubmitting(false)
    }
  }

  const targetPen = pens.find((pen) => pen.id === targetPenId) ?? null
  const scannedPen = pens.find((pen) => pen.id === scannedPenId) ?? null

  const totalAnimalsInPens = pens.reduce(
    (sum, pen) => sum + (pen.animals ?? []).length,
    0,
  )

  function formatPenTitle(pen) {
    return pen.name
      ? `Cercadinho ${pen.number} · ${pen.name}`
      : `Cercadinho ${pen.number}`
  }

  function handleOpenCreatePen() {
    const nextNum = String(pens.length + 1).padStart(2, '0')
    setPenNumber(nextNum)
    setPenName('')
    setSelectedPenAnimals({})
    setCreatePenError('')
    setCreatePenOpen(true)
  }

  function toggleAnimalInNewPen(animal) {
    setSelectedPenAnimals((prev) => {
      if (Object.prototype.hasOwnProperty.call(prev, animal.id)) {
        const copy = { ...prev }
        delete copy[animal.id]
        return copy
      }
      return {
        ...prev,
        [animal.id]: '',
      }
    })
    setCreatePenError('')
  }

  function updateNewPenAnimalDifferentiation(animalId, text) {
    setSelectedPenAnimals((prev) => ({
      ...prev,
      [animalId]: text,
    }))
    setCreatePenError('')
  }

  function appendSuggestionToNewPenAnimal(animalId, suggestion) {
    setSelectedPenAnimals((prev) => {
      const current = (prev[animalId] ?? '').trim()
      if (!current) {
        return { ...prev, [animalId]: suggestion }
      }
      if (current.toLowerCase().includes(suggestion.toLowerCase())) {
        return prev
      }
      return { ...prev, [animalId]: `${current} · ${suggestion}` }
    })
    setCreatePenError('')
  }

  async function handleCreatePenSubmit(event) {
    event.preventDefault()
    if (isPenSubmitting) return

    const cleanNumber = penNumber.trim()
    const cleanName = penName.trim()

    if (!cleanNumber) {
      setCreatePenError('Informe o número do cercadinho ou baia.')
      return
    }

    const chosenIds = Object.keys(selectedPenAnimals)

    for (const id of chosenIds) {
      if (!selectedPenAnimals[id]?.trim()) {
        const found = availableBaseAnimals.find((a) => a.id === id)
        setCreatePenError(
          `Informe como diferenciar ${found?.name ?? 'o animal'} no cercadinho (ex: pelagem, coleira).`,
        )
        return
      }
    }

    setIsPenSubmitting(true)
    setCreatePenError('')
    try {
      const savedPen = await api.createFairPen({
        number: cleanNumber,
        name: cleanName,
        animals: chosenIds.map((id) => ({
          animalId: id,
          differentiation: selectedPenAnimals[id].trim(),
        })),
      })
      if (savedPen?.id) {
        const movedAnimalIds = new Set(
          (savedPen.animals ?? []).map((a) => a.animalId || a.id),
        )
        setPens((prev) => [
          ...prev.map((p) => ({
            ...p,
            animals: (p.animals ?? []).filter(
              (a) => !movedAnimalIds.has(a.animalId || a.id),
            ),
          })),
          savedPen,
        ])
      }
      setCreatePenOpen(false)
      onNotify?.(`Cercadinho #${cleanNumber} criado com sucesso!`, 'success')
    } catch (err) {
      setCreatePenError(
        err?.message || 'Não foi possível criar o cercadinho.',
      )
    } finally {
      setIsPenSubmitting(false)
    }
  }

  function handleOpenAddAnimalToPen(pen) {
    setTargetPenId(pen.id)
    setAddAnimalId(availableBaseAnimals[0]?.id ?? '')
    setAddDifferentiation('')
    setAddAnimalError('')
  }

  function handleAppendAddSuggestion(suggestion) {
    setAddDifferentiation((prev) => {
      const trimmed = prev.trim()
      if (!trimmed) return suggestion
      if (trimmed.toLowerCase().includes(suggestion.toLowerCase())) return prev
      return `${trimmed} · ${suggestion}`
    })
    setAddAnimalError('')
  }

  async function handleAddAnimalToPenSubmit(event) {
    event.preventDefault()
    if (!targetPen || isPenSubmitting) return

    const base = availableBaseAnimals.find((item) => item.id === addAnimalId)
    if (!base) {
      setAddAnimalError('Selecione um animal da base.')
      return
    }

    const cleanDiff = addDifferentiation.trim()
    if (!cleanDiff) {
      setAddAnimalError(
        'Informe uma característica para diferenciar o animal (ex: coleira azul, pelagem caramelo).',
      )
      return
    }

    setIsPenSubmitting(true)
    setAddAnimalError('')
    try {
      const savedPen = await api.addAnimalToFairPen(targetPen.id, {
        animalId: base.id,
        differentiation: cleanDiff,
      })
      if (savedPen?.id) {
        // Remove o animal de qualquer outro cercadinho onde estivesse antes
        setPens((prev) =>
          prev.map((p) =>
            p.id === savedPen.id
              ? savedPen
              : {
                  ...p,
                  animals: (p.animals ?? []).filter(
                    (a) => a.animalId !== base.id && a.id !== base.id,
                  ),
                },
          ),
        )
      }
      setTargetPenId(null)
      onNotify?.(`${base.name} adicionado ao cercadinho!`, 'success')
    } catch (err) {
      setAddAnimalError(
        err?.message || 'Não foi possível adicionar o animal ao cercadinho.',
      )
    } finally {
      setIsPenSubmitting(false)
    }
  }

  async function handleRemoveAnimalFromPen(penId, penAnimalId) {
    try {
      const savedPen = await api.removeAnimalFromFairPen(penId, penAnimalId)
      if (savedPen?.id) {
        setPens((prev) =>
          prev.map((p) => (p.id === savedPen.id ? savedPen : p)),
        )
      }
      onNotify?.('Animal removido do cercadinho.', 'success')
    } catch (err) {
      onNotify?.(
        err?.message || 'Não foi possível remover o animal do cercadinho.',
        'error',
      )
    }
  }

  // Modal: Confirmar exclusão de cercadinho ou animal do cercadinho
  const [confirmDeleteState, setConfirmDeleteState] = useState(null)

  function handleQuickMarkAdopted(pen) {
    // Abre a ficha pública do cercadinho para registrar a adoção real com termo e assinatura digital
    setScannedPenId(pen.id)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function handleVisitorAdoptAnimal(pen, penAnimal, adopterInfo) {
    if (onAdoptAnimal) {
      return onAdoptAnimal(pen, penAnimal, adopterInfo)
    }

    const savedAdoption = await api.confirmAdoption({
      animalId: penAnimal.animalId,
      penId: pen.id,
      originLocationLabel: formatPenTitle(pen),
      differentiation: penAnimal.differentiation,
      adopterName: adopterInfo.adopterName,
      adopterCpf: adopterInfo.adopterCpf,
      adopterPhone: adopterInfo.adopterPhone,
      adopterAddress: adopterInfo.adopterAddress,
      signatureDataUrl: adopterInfo.signatureDataUrl ?? null,
      verificationHash: adopterInfo.verificationHash,
      comfortAnswers: adopterInfo.comfortAnswers ?? null,
    })

    if (savedAdoption?.id) {
      setAdoptedPets((prev) => [savedAdoption, ...prev])
    }
    setPens((prev) =>
      prev.map((p) =>
        p.id === pen.id
          ? {
              ...p,
              animals: p.animals.filter(
                (a) =>
                  a.id !== penAnimal.id && a.animalId !== penAnimal.animalId,
              ),
            }
          : p,
      ),
    )

    return savedAdoption?.term?.protocol || staffName
  }

  if (scannedPen) {
    return (
      <FairPenScannedPage
        pen={scannedPen}
        branding={branding}
        onBack={() => {
          setScannedPenId(null)
          window.scrollTo({ top: 0, behavior: 'smooth' })
        }}
        onAdoptAnimal={handleVisitorAdoptAnimal}
        onOpenAdoptionJourney={onOpenAdoptionJourney}
      />
    )
  }

  return (
    <div className="mx-auto flow-root min-h-dvh max-w-md">
      {/* Barra fixa inferior = 52px (botão) + 24px (padding vertical) + 1px (borda) = 77px.
          Margin inferior de 83px garante folga exata de 6px acima do botão fixo. */}
      <div className="mx-[16px] mt-[24px] mb-[83px] space-y-6">
        <header className="flex h-10 items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-sm font-semibold text-stone-700 shadow-2xs transition-colors hover:bg-stone-100 active:scale-[0.98] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            <ArrowLeft className="h-4 w-4 text-brand" aria-hidden="true" />
            <span>Voltar</span>
          </button>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-border bg-brand-soft px-2.5 py-1 text-[11px] font-semibold text-brand">
            <span
              className="h-1.5 w-1.5 rounded-full bg-brand"
              aria-hidden="true"
            />
            <span>Feira ativa</span>
          </span>
        </header>

        <main className="space-y-8">
          <section aria-labelledby="fair-qr-title" className="space-y-1.5">
            <h1
              id="fair-qr-title"
              className="text-[1.75rem] leading-[1.15] font-extrabold tracking-tight text-stone-900"
            >
              Feiras e totens QR Code
            </h1>
            <p className="text-sm text-stone-600 tabular-nums">
              {pens.length}{' '}
              {pens.length === 1 ? 'cercadinho ativo' : 'cercadinhos ativos'} ·{' '}
              <span className="font-semibold text-brand">
                {totalAnimalsInPens}{' '}
                {totalAnimalsInPens === 1
                  ? 'animal exposto'
                  : 'animais expostos'}
              </span>{' '}
              · {adoptedPets.length}{' '}
              {adoptedPets.length === 1 ? 'adotado hoje' : 'adotados hoje'}
            </p>
          </section>

          {/* Seção: Cercadinhos / Baias da feira */}
          <section aria-labelledby="pens-section-title" className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2
                id="pens-section-title"
                className="text-base font-bold tracking-tight text-stone-900"
              >
                Cercadinhos e baias
              </h2>
              <span className="text-xs font-medium text-stone-500 tabular-nums">
                {pens.length} {pens.length === 1 ? 'unidade' : 'unidades'}
              </span>
            </div>

            <div className="space-y-3.5">
              {pens.map((pen) => (
                <article
                  key={pen.id}
                  className="space-y-3.5 rounded-2xl border border-stone-200/90 bg-white p-4 shadow-2xs"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center rounded-lg bg-brand px-2.5 py-1 text-xs font-bold text-white tabular-nums">
                          Cercadinho #{pen.number}
                        </span>
                        {pen.name ? (
                          <h3 className="truncate text-base font-bold text-stone-900">
                            {pen.name}
                          </h3>
                        ) : (
                          <span className="text-xs font-medium text-stone-500">
                            Sem nome opcional
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-stone-500 tabular-nums">
                        {(pen.animals ?? []).length}{' '}
                        {(pen.animals ?? []).length === 1
                          ? 'animal neste cercadinho'
                          : 'animais neste cercadinho'}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleOpenEditPen(pen)}
                        aria-label={`Editar Cercadinho #${pen.number}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-stone-200 bg-white text-stone-600 shadow-2xs transition-colors hover:bg-stone-100 hover:text-brand cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>

                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmDeleteState({
                              title: `Excluir Cercadinho #${pen.number}?`,
                              description: `Tem certeza que deseja excluir o Cercadinho #${pen.number}? Os animais continuarão salvos na base da ONG.`,
                              onConfirm: () => handleDeletePen(pen.id),
                            })
                          }
                          aria-label={`Excluir Cercadinho #${pen.number}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-stone-200 bg-white text-stone-500 shadow-2xs transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          setScannedPenId(pen.id)
                          window.scrollTo({ top: 0, behavior: 'smooth' })
                        }}
                        className="inline-flex items-center gap-1 rounded-xl border border-stone-200 bg-white px-2.5 py-2 text-xs font-semibold text-stone-700 shadow-2xs transition-colors hover:bg-stone-100 active:scale-[0.98] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                      >
                        <Eye
                          className="h-3.5 w-3.5 text-brand"
                          aria-hidden="true"
                        />
                        <span>Ao escanear</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setQrModalPen(pen)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-brand-border bg-brand-soft px-3 py-2 text-xs font-semibold text-brand transition-colors hover:bg-brand hover:text-white active:scale-[0.98] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                      >
                        <QrCode className="h-4 w-4" aria-hidden="true" />
                        <span>PDF QR</span>
                      </button>
                    </div>
                  </div>

                  {/* Lista de animais dentro do cercadinho com diferenciação (Pelagem, Coleira, etc.) */}
                  {(pen.animals ?? []).length > 0 ? (
                    <ul className="space-y-2.5">
                      {(pen.animals ?? []).map((animal) => (
                        <li
                          key={animal.id}
                          className="space-y-2 rounded-xl border border-stone-200 bg-stone-50/80 p-3"
                        >
                          <div className="flex items-start justify-between gap-2.5">
                            <div className="flex min-w-0 items-center gap-2.5">
                              <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-brand-soft text-brand">
                                {animal.photo ? (
                                  <img
                                    src={animal.photo}
                                    alt={`Foto de ${animal.name}`}
                                    className="h-full w-full object-cover"
                                    loading="lazy"
                                  />
                                ) : (
                                  <PawPrint
                                    className="h-5 w-5"
                                    aria-hidden="true"
                                  />
                                )}
                              </span>

                              <div className="min-w-0">
                                <p className="truncate text-sm font-bold text-stone-900">
                                  {animal.name}
                                </p>
                                <p className="truncate text-xs font-medium text-stone-500 tabular-nums">
                                  {animal.species} · {animal.sex}
                                  {animal.weight ? ` · ${animal.weight}` : ''} ·{' '}
                                  {animal.size}
                                </p>
                              </div>
                            </div>

                            <div className="flex shrink-0 items-center gap-1">
                              <button
                                type="button"
                                onClick={() =>
                                  handleQuickMarkAdopted(pen, animal)
                                }
                                title="Registrar adoção na feira"
                                className="inline-flex items-center gap-1 rounded-lg border border-brand-border bg-white px-2 py-1 text-[11px] font-semibold text-brand transition-colors hover:bg-brand-soft cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                              >
                                <HeartHandshake
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                                <span>Adotado</span>
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleOpenEditPenAnimal(pen, animal)
                                }
                                aria-label={`Editar diferenciação de ${animal.name}`}
                                className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-stone-500 hover:bg-stone-200/70 hover:text-brand cursor-pointer"
                              >
                                <Pencil
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmDeleteState({
                                    title: `Remover ${animal.name} do cercadinho?`,
                                    description: `${animal.name} será retirado apenas deste cercadinho, mas continuará na base de animais resgatados.`,
                                    onConfirm: () =>
                                      handleRemoveAnimalFromPen(
                                        pen.id,
                                        animal.id,
                                      ),
                                  })
                                }
                                aria-label={`Remover ${animal.name} do cercadinho`}
                                className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-stone-400 hover:bg-red-50 hover:text-red-700 cursor-pointer"
                              >
                                <Trash2
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                              </button>
                            </div>
                          </div>

                          <div className="flex items-start gap-1.5 rounded-lg border border-stone-200/90 bg-white px-2.5 py-2 text-xs">
                            <Tag
                              className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand"
                              aria-hidden="true"
                            />
                            <span className="text-stone-700">
                              <strong className="font-semibold text-stone-900">
                                Como diferenciar:
                              </strong>{' '}
                              {animal.differentiation}
                            </span>
                          </div>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <div className="rounded-xl border border-stone-200 bg-stone-50 p-3 text-center text-xs text-stone-500">
                      Nenhum animal alocado neste cercadinho ainda.
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => handleOpenAddAnimalToPen(pen)}
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs font-semibold text-stone-700 shadow-2xs transition-colors hover:bg-stone-100 active:scale-[0.99] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                  >
                    <Plus className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
                    <span>Colocar animal da base neste cercadinho</span>
                  </button>
                </article>
              ))}
            </div>
          </section>

          {/* Seção logo abaixo: Animais já adotados na feira com visualização do termo assinado */}
          <section
            aria-labelledby="adopted-fair-section-title"
            className="space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <h2
                id="adopted-fair-section-title"
                className="text-base font-bold tracking-tight text-stone-900"
              >
                Já adotados na feira
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full border border-brand-border bg-brand-soft px-2.5 py-0.5 text-[11px] font-semibold text-brand tabular-nums">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {adoptedPets.length}{' '}
                  {adoptedPets.length === 1
                    ? 'termo assinado'
                    : 'termos assinados'}
                </span>
              </span>
            </div>

            <div className="space-y-3">
              {adoptedPets.map((adopted) => (
                <article
                  key={adopted.id}
                  className="space-y-3 rounded-2xl border border-stone-200/90 bg-white p-4 shadow-2xs"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-brand-soft text-brand">
                        {adopted.photo ? (
                          <img
                            src={adopted.photo}
                            alt={`Foto de ${adopted.name}`}
                            className="h-full w-full object-cover"
                            loading="lazy"
                          />
                        ) : (
                          <PawPrint className="h-5 w-5" aria-hidden="true" />
                        )}
                      </span>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h3 className="truncate text-base font-bold text-stone-900">
                            {adopted.name}
                          </h3>
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-brand-border bg-brand-soft px-2 py-0.5 text-[10px] font-semibold text-brand">
                            Adotado(a)
                          </span>
                        </div>
                        <p className="truncate text-xs font-medium text-stone-500 tabular-nums">
                          {adopted.species} · {adopted.sex}
                          {adopted.weight ? ` · ${adopted.weight}` : ''} ·{' '}
                          {adopted.size}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-stone-500">
                          Origem: {adopted.penLabel}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1.5 rounded-xl border border-stone-200 bg-stone-50 p-3 text-xs">
                    <p className="text-stone-700">
                      <strong className="font-semibold text-stone-900">
                        Identificação na feira:
                      </strong>{' '}
                      {adopted.differentiation}
                    </p>
                    <p className="text-stone-700">
                      <strong className="font-semibold text-stone-900">
                        Adotante:
                      </strong>{' '}
                      {adopted.term?.adopterName || 'Adotante registrado'} ·{' '}
                      <span className="text-stone-500">{adopted.adoptedAt}</span>
                    </p>
                    <p className="font-mono text-[11px] text-stone-500">
                      Protocolo: {adopted.term?.protocol || '—'}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedAdoptedPet(adopted)}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-brand-border bg-brand-soft px-3.5 py-2.5 text-sm font-semibold text-brand transition-colors hover:bg-brand hover:text-white active:scale-[0.99] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                  >
                    <FileCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Ver termo de adoção assinado</span>
                  </button>
                </article>
              ))}
            </div>
          </section>
        </main>
      </div>

      {/* Botão fixo inferior: Criar novo cercadinho / baia */}
      <div className="fixed right-0 bottom-0 left-0 z-40 border-t border-stone-200/90 bg-white/95 backdrop-blur-md">
        <div className="mx-auto max-w-md px-[16px] py-[12px]">
          <button
            type="button"
            onClick={handleOpenCreatePen}
            className="flex h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-brand px-4 text-[0.95rem] font-semibold text-white shadow-sm transition-all hover:bg-brand-hover active:scale-[0.99] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            <Plus className="h-5 w-5" aria-hidden="true" />
            <span>Criar novo cercadinho / baia</span>
          </button>
        </div>
      </div>

      {/* Modal: Criar novo cercadinho / baia */}
      <Dialog.Root open={createPenOpen} onOpenChange={setCreatePenOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-stone-950/50 backdrop-blur-[2px]" />
          <Dialog.Content className="fixed top-1/2 left-1/2 z-50 max-h-[90dvh] w-[calc(100%-32px)] max-w-sm -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl bg-white p-6 shadow-xl ring-1 ring-stone-200">
            <div className="flex items-start justify-between gap-4">
              <div>
                <Dialog.Title className="text-lg font-bold text-stone-900">
                  Novo cercadinho / baia
                </Dialog.Title>
                <Dialog.Description className="mt-1 text-sm text-stone-600">
                  Defina o número, nome opcional e diferencie os animais da base.
                </Dialog.Description>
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

            <form
              onSubmit={handleCreatePenSubmit}
              className="mt-5 space-y-4"
              noValidate
            >
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-1 space-y-1.5">
                  <label
                    htmlFor="pen-number"
                    className="block text-xs font-semibold text-stone-700"
                  >
                    Número
                  </label>
                  <input
                    id="pen-number"
                    type="text"
                    required
                    value={penNumber}
                    onChange={(event) => {
                      setPenNumber(event.target.value)
                      setCreatePenError('')
                    }}
                    placeholder="Ex: 04"
                    className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-stone-900 tabular-nums placeholder:text-stone-400 focus:border-brand focus:outline-none"
                  />
                </div>

                <div className="col-span-2 space-y-1.5">
                  <div className="flex items-center justify-between gap-1">
                    <label
                      htmlFor="pen-name"
                      className="block text-xs font-semibold text-stone-700"
                    >
                      Nome da baia
                    </label>
                    <span className="text-[11px] font-medium text-stone-500">
                      Opcional
                    </span>
                  </div>
                  <input
                    id="pen-name"
                    type="text"
                    value={penName}
                    onChange={(event) => setPenName(event.target.value)}
                    placeholder="Ex: Área Filhotes"
                    className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-brand focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="block text-xs font-semibold text-stone-700">
                    Animais da base neste cercadinho
                  </span>
                  <span className="text-[11px] font-semibold text-brand tabular-nums">
                    {Object.keys(selectedPenAnimals).length} selecionado(s)
                  </span>
                </div>

                <div className="space-y-2.5">
                  {availableBaseAnimals.map((animal) => {
                    const isSelected = Object.prototype.hasOwnProperty.call(
                      selectedPenAnimals,
                      animal.id,
                    )
                    const diffValue = selectedPenAnimals[animal.id] ?? ''

                    return (
                      <div
                        key={animal.id}
                        className={`rounded-xl border p-3 transition-colors ${
                          isSelected
                            ? 'border-brand-border bg-brand-soft/50'
                            : 'border-stone-200 bg-white'
                        }`}
                      >
                        <button
                          type="button"
                          role="checkbox"
                          aria-checked={isSelected}
                          onClick={() => toggleAnimalInNewPen(animal)}
                          className="flex w-full items-center gap-2.5 text-left cursor-pointer"
                        >
                          <span
                            className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-md border ${
                              isSelected
                                ? 'border-brand bg-brand text-white'
                                : 'border-stone-300 bg-white'
                            }`}
                            aria-hidden="true"
                          >
                            {isSelected && (
                              <Check className="h-3 w-3" aria-hidden="true" />
                            )}
                          </span>

                          <span className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-brand-soft text-brand">
                            {animal.photo ? (
                              <img
                                src={animal.photo}
                                alt={`Foto de ${animal.name}`}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <PawPrint
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                            )}
                          </span>

                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-bold text-stone-900">
                              {animal.name}
                            </p>
                            <p className="truncate text-[11px] text-stone-500 tabular-nums">
                              {animal.species} · {animal.sex}
                              {animal.weight ? ` · ${animal.weight}` : ''} ·{' '}
                              {animal.size}
                            </p>
                          </div>
                        </button>

                        {isSelected && (
                          <div className="mt-3 space-y-2 border-t border-stone-200/80 pt-2.5">
                            <label
                              htmlFor={`diff-${animal.id}`}
                              className="block text-[11px] font-semibold text-stone-700"
                            >
                              Como diferenciar {animal.name}? (Pelagem, coleira,
                              bandana...)
                            </label>
                            <input
                              id={`diff-${animal.id}`}
                              type="text"
                              required
                              value={diffValue}
                              onChange={(event) =>
                                updateNewPenAnimalDifferentiation(
                                  animal.id,
                                  event.target.value,
                                )
                              }
                              placeholder="Ex: Coleira vermelha · Pelagem caramelo"
                              className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900 placeholder:text-stone-400 focus:border-brand focus:outline-none"
                            />
                            <div className="flex flex-wrap gap-1">
                              {DIFFERENTIATION_SUGGESTIONS.map((suggestion) => (
                                <button
                                  key={suggestion}
                                  type="button"
                                  onClick={() =>
                                    appendSuggestionToNewPenAnimal(
                                      animal.id,
                                      suggestion,
                                    )
                                  }
                                  className="rounded-full border border-stone-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-stone-600 hover:border-brand-border hover:bg-brand-soft hover:text-brand cursor-pointer"
                                >
                                  + {suggestion}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>

              {createPenError && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
                >
                  {createPenError}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-1">
                <Dialog.Close asChild>
                  <button
                    type="button"
                    className="rounded-xl bg-stone-100 px-4 py-2.5 text-sm font-semibold text-stone-800 hover:bg-stone-200 cursor-pointer"
                  >
                    Cancelar
                  </button>
                </Dialog.Close>
                <button
                  type="submit"
                  className="rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-hover cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                >
                  Salvar cercadinho
                </button>
              </div>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* Modal: Adicionar animal da base a um cercadinho existente */}
      <Dialog.Root
        open={Boolean(targetPen)}
        onOpenChange={(open) => {
          if (!open) setTargetPenId(null)
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-stone-950/50 backdrop-blur-[2px]" />
          <Dialog.Content className="fixed top-1/2 left-1/2 z-50 max-h-[90dvh] w-[calc(100%-32px)] max-w-sm -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl bg-white p-6 shadow-xl ring-1 ring-stone-200">
            {targetPen && (
              <>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <Dialog.Title className="text-lg font-bold text-stone-900">
                      Adicionar animal ao cercadinho
                    </Dialog.Title>
                    <Dialog.Description className="mt-1 text-xs font-medium text-stone-500">
                      {formatPenTitle(targetPen)}
                    </Dialog.Description>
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

                <form
                  onSubmit={handleAddAnimalToPenSubmit}
                  className="mt-5 space-y-4"
                  noValidate
                >
                  <div className="space-y-1.5">
                    <label
                      htmlFor="add-pen-animal-select"
                      className="block text-xs font-semibold text-stone-700"
                    >
                      Animal da base
                    </label>
                    <select
                      id="add-pen-animal-select"
                      value={addAnimalId}
                      onChange={(event) => {
                        setAddAnimalId(event.target.value)
                        setAddAnimalError('')
                      }}
                      className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 focus:border-brand focus:outline-none cursor-pointer"
                    >
                      {availableBaseAnimals.map((animal) => (
                        <option key={animal.id} value={animal.id}>
                          {animal.name} — {animal.species} · {animal.sex}
                          {animal.weight ? ` · ${animal.weight}` : ''} ·{' '}
                          {animal.size}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="add-pen-differentiation"
                      className="block text-xs font-semibold text-stone-700"
                    >
                      Como diferenciá-lo no cercadinho? (Pelagem, coleira...)
                    </label>
                    <input
                      id="add-pen-differentiation"
                      type="text"
                      required
                      value={addDifferentiation}
                      onChange={(event) => {
                        setAddDifferentiation(event.target.value)
                        setAddAnimalError('')
                      }}
                      placeholder="Ex: Coleira azul · Pelagem caramelo com peito branco"
                      className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-brand focus:outline-none"
                    />
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {DIFFERENTIATION_SUGGESTIONS.map((suggestion) => (
                        <button
                          key={suggestion}
                          type="button"
                          onClick={() => handleAppendAddSuggestion(suggestion)}
                          className="rounded-full border border-stone-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-stone-600 transition-colors hover:border-brand-border hover:bg-brand-soft hover:text-brand cursor-pointer"
                        >
                          + {suggestion}
                        </button>
                      ))}
                    </div>
                  </div>

                  {addAnimalError && (
                    <div
                      role="alert"
                      className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
                    >
                      {addAnimalError}
                    </div>
                  )}

                  <div className="flex justify-end gap-2 pt-1">
                    <Dialog.Close asChild>
                      <button
                        type="button"
                        className="rounded-xl bg-stone-100 px-4 py-2.5 text-sm font-semibold text-stone-800 hover:bg-stone-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                      >
                        Cancelar
                      </button>
                    </Dialog.Close>
                    <button
                      type="submit"
                      className="rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-hover cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                    >
                      Adicionar ao cercadinho
                    </button>
                  </div>
                </form>
              </>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* Modal: Prévia Quadrada + Impressão em PDF do Totem QR para pequeno expositor */}
      <FairPenQrTotemModal
        pen={qrModalPen}
        branding={branding}
        onClose={() => setQrModalPen(null)}
        onOpenScannedView={(target) => {
          setQrModalPen(null)
          setScannedPenId(target.id)
          window.scrollTo({ top: 0, behavior: 'smooth' })
        }}
      />

      {/* Modal: Termo de Adoção Assinado */}
      <Dialog.Root
        open={Boolean(selectedAdoptedPet)}
        onOpenChange={(open) => {
          if (!open) setSelectedAdoptedPet(null)
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-stone-950/50 backdrop-blur-[2px]" />
          <Dialog.Content className="fixed top-1/2 left-1/2 z-50 max-h-[90dvh] w-[calc(100%-32px)] max-w-sm -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl bg-white p-6 shadow-xl ring-1 ring-stone-200">
            {selectedAdoptedPet && (
              <>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
                      <FileCheck className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <Dialog.Title className="text-base font-bold text-stone-900">
                        Termo de Adoção Assinado
                      </Dialog.Title>
                      <Dialog.Description className="font-mono text-xs text-stone-500">
                        {selectedAdoptedPet.term?.protocol || 'Sem protocolo'}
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

                <div className="mt-4 space-y-4 text-xs">
                  {/* Resumo do Animal */}
                  <div className="space-y-1.5 rounded-xl border border-stone-200 bg-stone-50 p-3.5">
                    <p className="text-[11px] font-bold tracking-wide text-stone-500 uppercase">
                      1. Identificação do Animal
                    </p>
                    <p className="text-sm font-bold text-stone-900">
                      {selectedAdoptedPet.name} ({selectedAdoptedPet.species} ·{' '}
                      {selectedAdoptedPet.sex}
                      {selectedAdoptedPet.weight
                        ? ` · ${selectedAdoptedPet.weight}`
                        : ''}{' '}
                      · {selectedAdoptedPet.size})
                    </p>
                    <p className="text-stone-600">
                      <strong className="font-semibold text-stone-800">
                        Cercadinho na feira:
                      </strong>{' '}
                      {selectedAdoptedPet.penLabel}
                    </p>
                    <p className="text-stone-600">
                      <strong className="font-semibold text-stone-800">
                        Diferenciação visual:
                      </strong>{' '}
                      {selectedAdoptedPet.differentiation}
                    </p>
                    <p className="text-stone-600">
                      <strong className="font-semibold text-stone-800">
                        Selo sanitário:
                      </strong>{' '}
                      {selectedAdoptedPet.term?.healthSummary ||
                        'Avaliação veterinária em dia'}
                    </p>
                  </div>

                  {/* Dados do Adotante */}
                  <div className="space-y-1.5 rounded-xl border border-stone-200 bg-stone-50 p-3.5">
                    <p className="text-[11px] font-bold tracking-wide text-stone-500 uppercase">
                      2. Dados do Adotante Responsável
                    </p>
                    <p className="font-bold text-stone-900">
                      {selectedAdoptedPet.term?.adopterName || '—'}
                    </p>
                    <p className="text-stone-600 tabular-nums">
                      <strong className="font-semibold text-stone-800">
                        CPF:
                      </strong>{' '}
                      {selectedAdoptedPet.term?.adopterCpf || '—'}
                    </p>
                    <p className="text-stone-600 tabular-nums">
                      <strong className="font-semibold text-stone-800">
                        WhatsApp:
                      </strong>{' '}
                      {selectedAdoptedPet.term?.adopterPhone || '—'}
                    </p>
                    <p className="text-stone-600">
                      <strong className="font-semibold text-stone-800">
                        Endereço:
                      </strong>{' '}
                      {selectedAdoptedPet.term?.adopterAddress || '—'}
                    </p>
                  </div>

                  {/* Respostas da Etapa 2: Sobre o seu lar */}
                  {selectedAdoptedPet.term?.comfortAnswers && (
                    <div className="space-y-1.5 rounded-xl border border-stone-200 bg-stone-50 p-3.5">
                      <p className="text-[11px] font-bold tracking-wide text-stone-500 uppercase">
                        3. Sobre o Seu Lar e Segurança
                      </p>
                      <p className="text-stone-600">
                        <strong className="font-semibold text-stone-800">
                          Tipo de moradia:
                        </strong>{' '}
                        {selectedAdoptedPet.term.comfortAnswers.housingType}
                      </p>
                      <p className="text-stone-600">
                        <strong className="font-semibold text-stone-800">
                          Proteção contra fuga:
                        </strong>{' '}
                        {selectedAdoptedPet.term.comfortAnswers.escapeSafety}
                      </p>
                      <p className="text-stone-600">
                        <strong className="font-semibold text-stone-800">
                          Outros animais:
                        </strong>{' '}
                        {selectedAdoptedPet.term.comfortAnswers.otherAnimals}
                      </p>
                      <p className="text-stone-600">
                        <strong className="font-semibold text-stone-800">
                          Acomodação:
                        </strong>{' '}
                        {selectedAdoptedPet.term.comfortAnswers.environment}
                      </p>
                    </div>
                  )}

                  {/* Cláusulas */}
                  <div className="space-y-2 rounded-xl border border-stone-200 bg-white p-3.5">
                    <p className="text-[11px] font-bold tracking-wide text-stone-500 uppercase">
                      4. Compromissos de Guarda Responsável
                    </p>
                    <ul className="space-y-1.5 text-stone-600">
                      {adoptionTermClauses.map((clause) => (
                        <li key={clause} className="flex items-start gap-2">
                          <Check
                            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand"
                            aria-hidden="true"
                          />
                          <span className="leading-relaxed">{clause}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Assinatura Digital com o dedo na tela + Hash SHA-256 */}
                  <div className="space-y-2 rounded-xl border border-brand-border bg-brand-soft p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-brand">
                        <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                        <span>Assinatura na tela + SHA-256</span>
                      </span>
                      <span className="text-[11px] font-medium text-stone-600 tabular-nums">
                        {selectedAdoptedPet.term?.signedAt || '—'}
                      </span>
                    </div>

                    <div className="rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-center">
                      {selectedAdoptedPet.term?.signatureDataUrl ? (
                        <img
                          src={selectedAdoptedPet.term.signatureDataUrl}
                          alt={`Assinatura de ${selectedAdoptedPet.term?.adopterName || 'adotante'}`}
                          className="mx-auto h-16 object-contain"
                        />
                      ) : (
                        <p className="font-serif text-base italic text-stone-900">
                          {selectedAdoptedPet.term?.signatureText ||
                            'Assinatura protegida (LGPD)'}
                        </p>
                      )}
                      <p className="mt-1 text-[10px] font-medium text-stone-500">
                        Assinado com o dedo na tela pelo adotante
                      </p>
                    </div>

                    <div className="space-y-1 pt-1 text-[11px] text-stone-600">
                      <p>
                        <strong className="font-semibold text-stone-800">
                          Validado por:
                        </strong>{' '}
                        {selectedAdoptedPet.term?.staffResponsible || 'Equipe'}
                      </p>
                      <div className="rounded-lg border border-stone-200 bg-white p-2">
                        <span className="block text-[10px] font-bold text-stone-700">
                          Hash SHA-256 de imutabilidade:
                        </span>
                        <span className="font-mono text-[10px] break-all text-stone-600">
                          {selectedAdoptedPet.term?.verificationHash || '—'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-5 flex justify-end">
                  <Dialog.Close asChild>
                    <button
                      type="button"
                      className="rounded-xl bg-stone-100 px-4 py-2 text-sm font-semibold text-stone-800 hover:bg-stone-200 cursor-pointer"
                    >
                      Fechar termo
                    </button>
                  </Dialog.Close>
                </div>
              </>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* Modal: Editar Cercadinho / Baia */}
      <Dialog.Root
        open={Boolean(editingPen)}
        onOpenChange={(open) => {
          if (!open) setEditingPen(null)
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-stone-950/50 backdrop-blur-[2px]" />
          <Dialog.Content className="fixed top-1/2 left-1/2 z-50 max-h-[90dvh] w-[calc(100%-32px)] max-w-sm -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl bg-white p-6 shadow-xl ring-1 ring-stone-200">
            <div className="flex items-start justify-between gap-4">
              <div>
                <Dialog.Title className="text-lg font-bold text-stone-900">
                  Editar cercadinho / baia
                </Dialog.Title>
                <Dialog.Description className="mt-1 text-xs text-stone-500">
                  Altere o número ou o nome desta baia.
                </Dialog.Description>
              </div>
              <Dialog.Close asChild>
                <button
                  type="button"
                  aria-label="Fechar"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-stone-500 hover:bg-stone-100 hover:text-stone-800 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </Dialog.Close>
            </div>

            <form
              onSubmit={handleEditPenSubmit}
              className="mt-4 space-y-3.5"
              noValidate
            >
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-1 space-y-1.5">
                  <label
                    htmlFor="edit-pen-number"
                    className="block text-xs font-semibold text-stone-700"
                  >
                    Número
                  </label>
                  <input
                    id="edit-pen-number"
                    type="text"
                    required
                    value={editPenNumber}
                    onChange={(e) => {
                      setEditPenNumber(e.target.value)
                      setEditPenError('')
                    }}
                    className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-stone-900 tabular-nums focus:border-brand focus:outline-none"
                  />
                </div>
                <div className="col-span-2 space-y-1.5">
                  <label
                    htmlFor="edit-pen-name"
                    className="block text-xs font-semibold text-stone-700"
                  >
                    Nome da baia
                  </label>
                  <input
                    id="edit-pen-name"
                    type="text"
                    value={editPenName}
                    onChange={(e) => setEditPenName(e.target.value)}
                    placeholder="Ex: Área Filhotes"
                    className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-brand focus:outline-none"
                  />
                </div>
              </div>

              {editPenError && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
                >
                  {editPenError}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-1">
                <Dialog.Close asChild>
                  <button
                    type="button"
                    className="rounded-xl bg-stone-100 px-4 py-2 text-sm font-semibold text-stone-800 hover:bg-stone-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                  >
                    Cancelar
                  </button>
                </Dialog.Close>
                <button
                  type="submit"
                  className="rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand-hover cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                >
                  Salvar
                </button>
              </div>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* Modal: Editar diferenciação de animal no cercadinho */}
      <Dialog.Root
        open={Boolean(editingPenAnimalCtx)}
        onOpenChange={(open) => {
          if (!open) setEditingPenAnimalCtx(null)
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-stone-950/50 backdrop-blur-[2px]" />
          <Dialog.Content className="fixed top-1/2 left-1/2 z-50 max-h-[90dvh] w-[calc(100%-32px)] max-w-sm -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl bg-white p-6 shadow-xl ring-1 ring-stone-200">
            <div className="flex items-start justify-between gap-4">
              <div>
                <Dialog.Title className="text-lg font-bold text-stone-900">
                  Editar diferenciação
                </Dialog.Title>
                <Dialog.Description className="mt-1 text-xs text-stone-500">
                  Como identificar {editingPenAnimalCtx?.animal?.name} na baia
                </Dialog.Description>
              </div>
              <Dialog.Close asChild>
                <button
                  type="button"
                  aria-label="Fechar"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-stone-500 hover:bg-stone-100 hover:text-stone-800 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </Dialog.Close>
            </div>

            <form
              onSubmit={handleEditPenAnimalSubmit}
              className="mt-4 space-y-3.5"
              noValidate
            >
              <div className="space-y-1.5">
                <label
                  htmlFor="edit-animal-diff"
                  className="block text-xs font-semibold text-stone-700"
                >
                  Característica visual (coleira, bandana, pelagem)
                </label>
                <input
                  id="edit-animal-diff"
                  type="text"
                  required
                  value={editAnimalDiff}
                  onChange={(e) => {
                    setEditAnimalDiff(e.target.value)
                    setEditAnimalDiffError('')
                  }}
                  className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 focus:border-brand focus:outline-none"
                />
              </div>

              {editAnimalDiffError && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-medium text-red-700"
                >
                  {editAnimalDiffError}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-1">
                <Dialog.Close asChild>
                  <button
                    type="button"
                    className="rounded-xl bg-stone-100 px-4 py-2 text-sm font-semibold text-stone-800 hover:bg-stone-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                  >
                    Cancelar
                  </button>
                </Dialog.Close>
                <button
                  type="submit"
                  disabled={isPenSubmitting}
                  className="rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand-hover disabled:opacity-60 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                >
                  {isPenSubmitting ? 'Salvando...' : 'Salvar'}
                </button>
              </div>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      <ConfirmDialog
        open={Boolean(confirmDeleteState)}
        onOpenChange={(open) => {
          if (!open) setConfirmDeleteState(null)
        }}
        title={confirmDeleteState?.title}
        description={confirmDeleteState?.description}
        onConfirm={confirmDeleteState?.onConfirm}
      />
    </div>
  )
}
