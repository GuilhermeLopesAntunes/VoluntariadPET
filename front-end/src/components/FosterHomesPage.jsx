import { useState } from 'react'
import { Dialog } from 'radix-ui'
import {
  ArrowLeft,
  Package,
  PawPrint,
  Plus,
  Search,
  SearchX,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react'
import {
  FOSTER_FILTERS,
  FOSTER_TAG_OPTIONS,
  INITIAL_ANIMAL_FORM,
  SUPPLY_SUGGESTIONS,
  normalizeSearchText,
} from '../data/fosterHomesData'
import { DEFAULT_DDI } from '../data/staffLoginData'
import { api } from '../services/api'
import { ConfirmDialog } from './ConfirmDialog'
import { CreateAnimalForm } from './CreateAnimalForm'
import { FosterHomeCard } from './FosterHomeCard'
import { WhatsAppInput } from './WhatsAppInput'

export function FosterHomesPage({
  onBack,
  isAdmin = true,
  branding,
  homes: externalHomes,
  onHomesChange,
  animals: externalAnimals,
  onAnimalsChange,
  onNotify,
}) {
  const [internalHomes, setInternalHomes] = useState([])
  const [internalAnimals, setInternalAnimals] = useState([])
  const homes = externalHomes ?? internalHomes
  const setHomes = onHomesChange ?? setInternalHomes
  const animals = externalAnimals ?? internalAnimals
  const setAnimals = onAnimalsChange ?? setInternalAnimals
  const [searchQuery, setSearchQuery] = useState('')
  const [activeFilter, setActiveFilter] = useState('todos')

  // Estado do modal "Cadastrar novo LT" ou "Editar LT"
  const [createOpen, setCreateOpen] = useState(false)
  const [editingHomeId, setEditingHomeId] = useState(null)
  const [confirmDeleteHome, setConfirmDeleteHome] = useState(null)
  const [newName, setNewName] = useState('')
  const [newNeighborhood, setNewNeighborhood] = useState('')
  const [newCapacity, setNewCapacity] = useState('3')
  const [newOccupied, setNewOccupied] = useState('0')
  const [newDdi, setNewDdi] = useState(DEFAULT_DDI)
  const [newPhone, setNewPhone] = useState('')
  const [selectedTags, setSelectedTags] = useState(['Cachorros', 'Porte médio'])
  const [formError, setFormError] = useState('')
  const [isSavingHome, setIsSavingHome] = useState(false)

  // Estado do modal "Alocar animal no LT" (abre ao clicar em cima do LT)
  const [selectedHomeId, setSelectedHomeId] = useState(null)
  const [animalMode, setAnimalMode] = useState('select') // 'select' | 'create'
  const [selectedAnimalId, setSelectedAnimalId] = useState('')
  const [newAnimalForm, setNewAnimalForm] = useState(INITIAL_ANIMAL_FORM)
  const [suppliesDescription, setSuppliesDescription] = useState('')
  const [allocateError, setAllocateError] = useState('')
  const [isAllocating, setIsAllocating] = useState(false)

  const selectedHome =
    homes.find((home) => home.id === selectedHomeId) ?? null

  const allocatedAnimalIds = new Set(
    homes.flatMap((home) =>
      (home.allocatedAnimals ?? []).map((item) => item.animalId),
    ),
  )

  const availableAnimals = animals.filter(
    (animal) => !allocatedAnimalIds.has(animal.id),
  )

  const selectedExistingAnimal =
    availableAnimals.find((animal) => animal.id === selectedAnimalId) ?? null

  const normalizedQuery = normalizeSearchText(searchQuery)

  const filteredHomes = homes.filter((home) => {
    const freeSlots = Math.max(0, home.capacity - home.occupied)

    if (activeFilter === 'com-vagas' && freeSlots === 0) {
      return false
    }
    if (activeFilter === 'especiais' && !home.isSpecial) {
      return false
    }

    if (!normalizedQuery) {
      return true
    }

    const haystack = normalizeSearchText(`${home.name} ${home.neighborhood}`)
    return haystack.includes(normalizedQuery)
  })

  const totalFreeSlots = homes.reduce(
    (sum, home) => sum + Math.max(0, home.capacity - home.occupied),
    0,
  )

  function getFilterCount(filterId) {
    if (filterId === 'com-vagas') {
      return homes.filter((h) => h.capacity - h.occupied > 0).length
    }
    if (filterId === 'especiais') {
      return homes.filter((h) => h.isSpecial).length
    }
    return homes.length
  }

  function handleResetFilters() {
    setSearchQuery('')
    setActiveFilter('todos')
  }

  function resetCreateForm() {
    setEditingHomeId(null)
    setNewName('')
    setNewNeighborhood('')
    setNewCapacity('3')
    setNewOccupied('0')
    setNewDdi(DEFAULT_DDI)
    setNewPhone('')
    setSelectedTags(['Cachorros', 'Porte médio'])
    setFormError('')
  }

  function handleOpenCreate() {
    resetCreateForm()
    setCreateOpen(true)
  }

  function handleOpenEditHome(home) {
    setEditingHomeId(home.id)
    setNewName(home.name ?? '')
    setNewNeighborhood(home.neighborhood ?? '')
    setNewCapacity(String(home.capacity ?? 3))
    setNewOccupied(String(home.occupied ?? 0))

    // Preserva DDI internacional quando phoneDisplay começa com "+XXX ..."
    const rawPhoneDisplay = String(home.phoneDisplay ?? '').trim()
    const intlMatch = rawPhoneDisplay.match(/^(\+\d{1,3})\s+(.+)$/)
    if (intlMatch) {
      setNewDdi(intlMatch[1])
      setNewPhone(intlMatch[2])
    } else {
      setNewDdi(DEFAULT_DDI)
      setNewPhone(rawPhoneDisplay)
    }

    setSelectedTags(
      Array.isArray(home.tags) ? home.tags.map((t) => t.label) : [],
    )
    setFormError('')
    setCreateOpen(true)
  }

  async function handleDeleteHome(home) {
    try {
      await api.deleteFosterHome(home.id)
      setHomes((prev) => prev.filter((item) => item.id !== home.id))
      onNotify?.(`Lar temporário "${home.name}" excluído.`, 'success')
    } catch (err) {
      onNotify?.(
        err?.message ||
          'Não foi possível excluir este lar temporário. Verifique se ainda há animais alocados.',
        'error',
      )
    }
  }

  function toggleTag(tagLabel) {
    setSelectedTags((prev) =>
      prev.includes(tagLabel)
        ? prev.filter((item) => item !== tagLabel)
        : [...prev, tagLabel],
    )
    setFormError('')
  }

  async function handleCreateSubmit(event) {
    event.preventDefault()
    if (isSavingHome) return

    const cleanName = newName.trim()
    const cleanNeighborhood = newNeighborhood.trim()
    const capacityNum = Number.parseInt(newCapacity, 10)
    const occupiedNum = Number.parseInt(newOccupied, 10) || 0
    const phoneDigits = newPhone.replace(/\D/g, '')
    const ddiDigits = newDdi.replace(/\D/g, '')

    if (!cleanName || !cleanNeighborhood) {
      setFormError('Informe o nome do lar temporário e o bairro.')
      return
    }

    if (!Number.isFinite(capacityNum) || capacityNum < 1 || capacityNum > 50) {
      setFormError('Informe uma capacidade máxima entre 1 e 50 animais.')
      return
    }

    if (occupiedNum < 0 || occupiedNum > capacityNum) {
      setFormError('A quantidade atual deve ficar entre 0 e a capacidade máxima.')
      return
    }

    if ((newDdi === '+55' && phoneDigits.length < 10) || phoneDigits.length < 8) {
      setFormError('Informe um número de WhatsApp válido com DDD.')
      return
    }

    if (selectedTags.length === 0) {
      setFormError('Selecione pelo menos uma tag de perfil aceito.')
      return
    }

    const tags = FOSTER_TAG_OPTIONS.filter((option) =>
      selectedTags.includes(option.label),
    )

    const payload = {
      name: cleanName,
      neighborhood: cleanNeighborhood,
      occupied: occupiedNum,
      capacity: capacityNum,
      isSpecial: tags.some((tag) => tag.special),
      tags,
      phoneDisplay: newDdi === '+55' ? newPhone : `${newDdi} ${newPhone}`,
      whatsappNumber: `${ddiDigits}${phoneDigits}`,
    }

    setIsSavingHome(true)
    setFormError('')
    try {
      if (editingHomeId) {
        const saved = await api.updateFosterHome(editingHomeId, payload)
        if (saved?.id) {
          setHomes((prev) =>
            prev.map((h) => (h.id === saved.id ? saved : h)),
          )
        }
        onNotify?.('Lar temporário atualizado com sucesso!', 'success')
      } else {
        const saved = await api.createFosterHome(payload)
        if (saved?.id) {
          setHomes((prev) => [saved, ...prev])
        }
        onNotify?.('Lar temporário cadastrado com sucesso!', 'success')
      }
      setCreateOpen(false)
      resetCreateForm()
    } catch (err) {
      setFormError(
        err?.message ||
          'Não foi possível salvar o lar temporário. Tente novamente.',
      )
    } finally {
      setIsSavingHome(false)
    }
  }

  function handleOpenAllocate(home) {
    setSelectedHomeId(home.id)
    const firstAvailable = availableAnimals[0]?.id ?? ''
    setSelectedAnimalId(firstAvailable)
    setAnimalMode(firstAvailable ? 'select' : 'create')
    setNewAnimalForm(INITIAL_ANIMAL_FORM)
    setSuppliesDescription('')
    setAllocateError('')
  }

  function handleCloseAllocate() {
    setSelectedHomeId(null)
    setAllocateError('')
  }

  function handleAddSupplySuggestion(item) {
    setSuppliesDescription((prev) => {
      const trimmed = prev.trim()
      if (!trimmed) return item
      if (trimmed.toLowerCase().includes(item.toLowerCase())) return prev
      return `${trimmed}, ${item.toLowerCase()}`
    })
  }

  async function handleRemoveAllocation(homeId, allocationId) {
    try {
      const updatedHome = await api.removeFosterAllocation(homeId, allocationId)
      if (updatedHome?.id) {
        setHomes((prev) =>
          prev.map((h) => (h.id === updatedHome.id ? updatedHome : h)),
        )
      }
      onNotify?.('Animal removido do lar temporário.', 'success')
    } catch (err) {
      onNotify?.(
        err?.message || 'Não foi possível remover a alocação do animal.',
        'error',
      )
    }
  }

  async function handleAllocateSubmit(event) {
    event.preventDefault()
    if (!selectedHome || isAllocating) return

    if (selectedHome.occupied >= selectedHome.capacity) {
      setAllocateError(
        `Este Lar Temporário já atingiu a capacidade máxima (${selectedHome.occupied}/${selectedHome.capacity}). Libere uma vaga ou amplie a capacidade na edição do LT.`,
      )
      return
    }

    let animalPayload = null

    if (animalMode === 'create') {
      const cleanAnimalName = newAnimalForm.name.trim()
      if (!cleanAnimalName) {
        setAllocateError('Informe o nome do Pet para concluir o cadastro.')
        return
      }

      animalPayload = {
        photo: newAnimalForm.photo ?? null,
        name: cleanAnimalName,
        species: newAnimalForm.species,
        sex: newAnimalForm.sex,
        size: newAnimalForm.size,
        weight: (newAnimalForm.weight || '').trim(),
        story: newAnimalForm.story.trim(),
        healthChecklist: newAnimalForm.healthChecklist ?? [],
      }
    } else {
      const chosen =
        availableAnimals.find((item) => item.id === selectedAnimalId) ?? null

      if (!chosen) {
        setAllocateError(
          'Selecione um animal da lista ou mude para "Criar animal".',
        )
        return
      }
      animalPayload = chosen
    }

    const cleanSupplies = suppliesDescription.trim()
    const previousAllocIds = new Set(
      (selectedHome.allocatedAnimals ?? []).map((item) => item.id),
    )

    setIsAllocating(true)
    setAllocateError('')
    try {
      const updatedHome = await api.allocateAnimalToFosterHome(
        selectedHome.id,
        {
          animalId: animalMode === 'select' ? animalPayload.id : null,
          newAnimal: animalMode === 'create' ? animalPayload : null,
          supplies: cleanSupplies,
        },
      )

      if (updatedHome?.id) {
        setHomes((prev) =>
          prev.map((h) => (h.id === updatedHome.id ? updatedHome : h)),
        )
        // Se um animal novo foi criado no back-end, sincroniza com o ID real do servidor
        if (animalMode === 'create') {
          const createdAlloc =
            (updatedHome.allocatedAnimals ?? []).find(
              (item) => !previousAllocIds.has(item.id),
            ) ?? updatedHome.allocatedAnimals?.[0]
          if (createdAlloc?.animalId) {
            const syncedAnimal = {
              id: createdAlloc.animalId,
              photo: createdAlloc.photo ?? animalPayload.photo ?? null,
              name: createdAlloc.name || animalPayload.name,
              species: createdAlloc.species || animalPayload.species,
              sex: createdAlloc.sex || animalPayload.sex,
              size: createdAlloc.size || animalPayload.size,
              weight: animalPayload.weight ?? '',
              story: createdAlloc.story ?? animalPayload.story ?? '',
              healthChecklist:
                createdAlloc.healthChecklist ??
                animalPayload.healthChecklist ??
                [],
            }
            setAnimals((prev) =>
              prev.some((a) => a.id === syncedAnimal.id)
                ? prev
                : [syncedAnimal, ...prev],
            )
          }
        }
      }
      onNotify?.('Animal alocado no lar temporário!', 'success')
      handleCloseAllocate()
    } catch (err) {
      setAllocateError(
        err?.message ||
          'Não foi possível alocar o animal neste lar temporário.',
      )
    } finally {
      setIsAllocating(false)
    }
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
        </header>

        <main className="space-y-5">
          <section aria-labelledby="foster-homes-title" className="space-y-1.5">
            <h1
              id="foster-homes-title"
              className="text-[1.75rem] leading-[1.15] font-extrabold tracking-tight text-stone-900"
            >
              Lares temporários
            </h1>
            <p className="text-sm text-stone-600 tabular-nums">
              {homes.length} lares cadastrados ·{' '}
              <span className="font-semibold text-brand">
                {totalFreeSlots}{' '}
                {totalFreeSlots === 1 ? 'vaga livre' : 'vagas livres'}
              </span>
            </p>
          </section>

          <section aria-label="Busca e filtros" className="space-y-3">
            <div className="flex w-full items-center gap-2 rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 transition-colors focus-within:border-brand">
              <Search
                className="h-4 w-4 shrink-0 text-stone-400"
                aria-hidden="true"
              />
              <label htmlFor="foster-search" className="sr-only">
                Buscar por bairro ou nome
              </label>
              <input
                id="foster-search"
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Buscar por bairro ou nome"
                className="min-w-0 flex-1 bg-transparent text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Limpar busca"
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-stone-400 hover:bg-stone-100 hover:text-stone-700 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            <div
              role="group"
              aria-label="Filtrar lares temporários"
              className="flex flex-wrap gap-2"
            >
              {FOSTER_FILTERS.map((filter) => {
                const isActive = activeFilter === filter.id
                const count = getFilterCount(filter.id)

                return (
                  <button
                    key={filter.id}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setActiveFilter(filter.id)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all active:scale-[0.98] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                      isActive
                        ? 'bg-brand text-white shadow-2xs'
                        : 'border border-stone-200 bg-white text-stone-700 shadow-2xs hover:border-stone-300 hover:bg-stone-50'
                    }`}
                  >
                    <span>{filter.label}</span>
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                        isActive
                          ? 'bg-white/20 text-white'
                          : 'bg-stone-100 text-stone-600'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                )
              })}
            </div>
          </section>

          <section aria-label="Lista de lares temporários" className="space-y-3">
            {filteredHomes.length > 0 ? (
              filteredHomes.map((home) => (
                <FosterHomeCard
                  key={home.id}
                  home={home}
                  ongName={branding?.ongName}
                  onSelect={handleOpenAllocate}
                  onEdit={isAdmin ? handleOpenEditHome : undefined}
                  onDelete={
                    isAdmin
                      ? (target) => setConfirmDeleteHome(target)
                      : undefined
                  }
                />
              ))
            ) : (
              <div className="flex flex-col items-center rounded-2xl border border-stone-200/90 bg-white p-6 text-center shadow-2xs">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-stone-100 text-stone-500">
                  <SearchX className="h-5 w-5" aria-hidden="true" />
                </span>
                <p className="mt-3 text-sm font-bold text-stone-900">
                  Nenhum lar temporário encontrado
                </p>
                <p className="mt-1 text-xs text-stone-500">
                  Tente buscar por outro bairro, nome ou limpe os filtros aplicados.
                </p>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="mt-4 rounded-xl bg-stone-100 px-4 py-2 text-xs font-semibold text-stone-800 hover:bg-stone-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                >
                  Limpar filtros
                </button>
              </div>
            )}
          </section>
        </main>
      </div>

      <div className="fixed right-0 bottom-0 left-0 z-40 border-t border-stone-200/90 bg-white/95 backdrop-blur-md">
        <div className="mx-auto max-w-md px-[16px] py-[12px]">
          <button
            type="button"
            onClick={handleOpenCreate}
            className="flex h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-brand px-4 text-[0.95rem] font-semibold text-white shadow-sm transition-all hover:bg-brand-hover active:scale-[0.99] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            <Plus className="h-5 w-5" aria-hidden="true" />
            <span>Cadastrar novo LT</span>
          </button>
        </div>
      </div>

      {/* Modal: Alocar animal no LT (abre ao clicar em cima do card do LT) */}
      <Dialog.Root
        open={Boolean(selectedHome)}
        onOpenChange={(open) => {
          if (!open) handleCloseAllocate()
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-stone-950/50 backdrop-blur-[2px]" />
          <Dialog.Content className="fixed top-1/2 left-1/2 z-50 max-h-[90dvh] w-[calc(100%-32px)] max-w-sm -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl bg-white p-6 shadow-xl ring-1 ring-stone-200">
            {selectedHome && (
              <>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
                      <PawPrint className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <Dialog.Title className="text-lg font-bold text-stone-900">
                        Alocar animal no LT
                      </Dialog.Title>
                      <Dialog.Description className="text-xs font-medium text-stone-500 tabular-nums">
                        {selectedHome.name} · {selectedHome.occupied} de{' '}
                        {selectedHome.capacity} vagas ocupadas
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

                {selectedHome.occupied >= selectedHome.capacity && (
                  <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-800">
                    Este LT atingiu a capacidade máxima ({selectedHome.occupied}/
                    {selectedHome.capacity}). Libere uma vaga ou amplie a
                    capacidade na edição do LT para alocar outro animal.
                  </div>
                )}

                {(selectedHome.allocatedAnimals ?? []).length > 0 && (
                  <div className="mt-4 space-y-2 rounded-xl border border-stone-200 bg-stone-50 p-3">
                    <p className="text-xs font-semibold text-stone-700 tabular-nums">
                      Animais alocados neste LT (
                      {selectedHome.allocatedAnimals.length})
                    </p>
                    <ul className="space-y-2">
                      {selectedHome.allocatedAnimals.map((allocation) => (
                        <li
                          key={allocation.id}
                          className="space-y-2 rounded-xl border border-stone-200 bg-white p-2.5 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex min-w-0 items-center gap-2">
                              <span className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-brand-soft text-brand">
                                {allocation.photo ? (
                                  <img
                                    src={allocation.photo}
                                    alt={`Foto de ${allocation.name}`}
                                    className="h-full w-full object-cover"
                                  />
                                ) : (
                                  <PawPrint
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                  />
                                )}
                              </span>
                              <div className="min-w-0">
                                <p className="truncate font-bold text-stone-900">
                                  {allocation.name}
                                </p>
                                <p className="truncate text-[11px] text-stone-500">
                                  {allocation.species}
                                  {allocation.sex ? ` · ${allocation.sex}` : ''}
                                  {allocation.size ? ` · ${allocation.size}` : ''}
                                </p>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                handleRemoveAllocation(
                                  selectedHome.id,
                                  allocation.id,
                                )
                              }
                              aria-label={`Remover alocação de ${allocation.name}`}
                              className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-stone-400 hover:bg-red-50 hover:text-red-700 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>

                          {allocation.supplies && (
                            <p className="flex items-start gap-1.5 text-xs text-stone-600">
                              <Package
                                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand"
                                aria-hidden="true"
                              />
                              <span>{allocation.supplies}</span>
                            </p>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <form
                  onSubmit={handleAllocateSubmit}
                  className="mt-5 space-y-4"
                  noValidate
                >
                  <div className="space-y-2">
                    <span className="block text-xs font-semibold text-stone-700">
                      Animal para acolhimento
                    </span>

                    <div
                      role="group"
                      aria-label="Escolher entre selecionar animal existente ou criar novo animal"
                      className="grid grid-cols-2 gap-2 rounded-xl border border-stone-200 bg-stone-100 p-1"
                    >
                      <button
                        type="button"
                        aria-pressed={animalMode === 'select'}
                        onClick={() => {
                          setAnimalMode('select')
                          setAllocateError('')
                        }}
                        className={`rounded-lg px-3 py-2 text-xs font-semibold transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                          animalMode === 'select'
                            ? 'bg-white text-brand shadow-2xs'
                            : 'text-stone-600 hover:text-stone-900'
                        }`}
                      >
                        Selecionar animal
                      </button>
                      <button
                        type="button"
                        aria-pressed={animalMode === 'create'}
                        onClick={() => {
                          setAnimalMode('create')
                          setAllocateError('')
                        }}
                        className={`inline-flex items-center justify-center gap-1 rounded-lg px-3 py-2 text-xs font-semibold transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                          animalMode === 'create'
                            ? 'bg-white text-brand shadow-2xs'
                            : 'text-stone-600 hover:text-stone-900'
                        }`}
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Criar animal</span>
                      </button>
                    </div>
                  </div>

                  {animalMode === 'select' ? (
                    <div className="space-y-2.5">
                      <label
                        htmlFor="allocate-animal-select"
                        className="block text-xs font-semibold text-stone-700"
                      >
                        Selecione o animal cadastrado
                      </label>

                      {availableAnimals.length > 0 ? (
                        <select
                          id="allocate-animal-select"
                          value={selectedAnimalId}
                          onChange={(event) => {
                            const nextVal = event.target.value
                            if (nextVal === '__create_new__') {
                              setAnimalMode('create')
                              setAllocateError('')
                              return
                            }
                            setSelectedAnimalId(nextVal)
                            setAllocateError('')
                          }}
                          className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 focus:border-brand focus:outline-none cursor-pointer"
                        >
                          {availableAnimals.map((animal) => (
                            <option key={animal.id} value={animal.id}>
                              {animal.name} — {animal.species} · {animal.sex} ·{' '}
                              {animal.size}
                            </option>
                          ))}
                          <option value="__create_new__">
                            + Não está na lista? Criar novo animal...
                          </option>
                        </select>
                      ) : (
                        <div className="rounded-xl border border-stone-200 bg-stone-50 p-3 text-xs text-stone-600">
                          Todos os animais cadastrados já foram alocados.
                        </div>
                      )}

                      {selectedExistingAnimal && (
                        <div className="space-y-2 rounded-xl border border-stone-200 bg-stone-50 p-3">
                          <div className="flex items-center gap-3">
                            <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-brand-soft text-brand">
                              {selectedExistingAnimal.photo ? (
                                <img
                                  src={selectedExistingAnimal.photo}
                                  alt={`Foto de ${selectedExistingAnimal.name}`}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <PawPrint
                                  className="h-5 w-5"
                                  aria-hidden="true"
                                />
                              )}
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-bold text-stone-900">
                                {selectedExistingAnimal.name}
                              </p>
                              <p className="truncate text-xs text-stone-500">
                                {selectedExistingAnimal.species} ·{' '}
                                {selectedExistingAnimal.sex} ·{' '}
                                {selectedExistingAnimal.size}
                              </p>
                            </div>
                          </div>

                          {selectedExistingAnimal.story && (
                            <p className="text-xs leading-relaxed text-stone-600">
                              {selectedExistingAnimal.story}
                            </p>
                          )}

                          {selectedExistingAnimal.healthChecklist?.length > 0 && (
                            <div className="flex flex-wrap gap-1">
                              {selectedExistingAnimal.healthChecklist.map(
                                (item) => (
                                  <span
                                    key={item}
                                    className="inline-flex items-center gap-1 rounded-full border border-brand-border bg-brand-soft px-2 py-0.5 text-[10px] font-semibold text-brand"
                                  >
                                    <ShieldCheck
                                      className="h-3 w-3 shrink-0"
                                      aria-hidden="true"
                                    />
                                    <span>{item}</span>
                                  </span>
                                ),
                              )}
                            </div>
                          )}
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          setAnimalMode('create')
                          setAllocateError('')
                        }}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Não tem o animal ainda? Criar novo animal</span>
                      </button>
                    </div>
                  ) : (
                    <CreateAnimalForm
                      value={newAnimalForm}
                      onChange={(nextForm) => {
                        setNewAnimalForm(nextForm)
                        setAllocateError('')
                      }}
                    />
                  )}

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor="allocate-supplies"
                        className="block text-xs font-semibold text-stone-700"
                      >
                        Descrição e insumos ao cuidador
                      </label>
                      <span className="text-[11px] font-medium text-stone-500">
                        Opcional
                      </span>
                    </div>
                    <textarea
                      id="allocate-supplies"
                      rows={3}
                      value={suppliesDescription}
                      onChange={(event) =>
                        setSuppliesDescription(event.target.value)
                      }
                      placeholder="Ex: Entregar 1 pacote de ração 3kg, vermífugo, tapete higiênico e orientações de medicação..."
                      className="w-full resize-none rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-brand focus:outline-none"
                    />
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {SUPPLY_SUGGESTIONS.map((item) => (
                        <button
                          key={item}
                          type="button"
                          onClick={() => handleAddSupplySuggestion(item)}
                          className="rounded-full border border-stone-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-stone-600 transition-colors hover:border-brand-border hover:bg-brand-soft hover:text-brand cursor-pointer"
                        >
                          + {item}
                        </button>
                      ))}
                    </div>
                  </div>

                  {allocateError && (
                    <div
                      role="alert"
                      className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
                    >
                      {allocateError}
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
                      disabled={
                        isAllocating ||
                        selectedHome.occupied >= selectedHome.capacity
                      }
                      className="rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-hover disabled:opacity-60 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                    >
                      {isAllocating
                        ? 'Alocando...'
                        : animalMode === 'create'
                          ? 'Criar e alocar no LT'
                          : 'Alocar animal'}
                    </button>
                  </div>
                </form>
              </>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* Modal: Cadastrar novo LT */}
      <Dialog.Root open={createOpen} onOpenChange={setCreateOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-stone-950/50 backdrop-blur-[2px]" />
          <Dialog.Content className="fixed top-1/2 left-1/2 z-50 max-h-[90dvh] w-[calc(100%-32px)] max-w-sm -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl bg-white p-6 shadow-xl ring-1 ring-stone-200">
            <div className="flex items-start justify-between gap-4">
              <div>
                <Dialog.Title className="text-lg font-bold text-stone-900">
                  {editingHomeId ? 'Editar lar temporário' : 'Cadastrar novo LT'}
                </Dialog.Title>
                <Dialog.Description className="mt-1 text-sm text-stone-600">
                  {editingHomeId
                    ? 'Atualize os dados, capacidade e perfil deste lar temporário.'
                    : 'Adicione um novo lar temporário ao banco da equipe.'}
                </Dialog.Description>
              </div>

              <Dialog.Close asChild>
                <button
                  type="button"
                  aria-label="Fechar"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-stone-500 hover:bg-stone-100 hover:text-stone-800 cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </Dialog.Close>
            </div>

            <form
              onSubmit={handleCreateSubmit}
              className="mt-5 space-y-3.5"
              noValidate
            >
              <div className="space-y-1.5">
                <label
                  htmlFor="lt-name"
                  className="block text-xs font-semibold text-stone-700"
                >
                  Nome do lar temporário
                </label>
                <input
                  id="lt-name"
                  type="text"
                  required
                  value={newName}
                  onChange={(event) => {
                    setNewName(event.target.value)
                    setFormError('')
                  }}
                  placeholder="Ex: Lar da Camila Alves"
                  className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-brand focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="lt-neighborhood"
                  className="block text-xs font-semibold text-stone-700"
                >
                  Bairro
                </label>
                <input
                  id="lt-neighborhood"
                  type="text"
                  required
                  value={newNeighborhood}
                  onChange={(event) => {
                    setNewNeighborhood(event.target.value)
                    setFormError('')
                  }}
                  placeholder="Ex: Centro"
                  className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-brand focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label
                    htmlFor="lt-occupied"
                    className="block text-xs font-semibold text-stone-700"
                  >
                    Acolhidos hoje
                  </label>
                  <input
                    id="lt-occupied"
                    type="number"
                    min={0}
                    max={50}
                    value={newOccupied}
                    onChange={(event) => {
                      setNewOccupied(event.target.value)
                      setFormError('')
                    }}
                    className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 tabular-nums focus:border-brand focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="lt-capacity"
                    className="block text-xs font-semibold text-stone-700"
                  >
                    Capacidade máxima
                  </label>
                  <input
                    id="lt-capacity"
                    type="number"
                    min={1}
                    max={50}
                    required
                    value={newCapacity}
                    onChange={(event) => {
                      setNewCapacity(event.target.value)
                      setFormError('')
                    }}
                    className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 tabular-nums focus:border-brand focus:outline-none"
                  />
                </div>
              </div>

              <WhatsAppInput
                id="lt-whatsapp"
                label="WhatsApp de contato"
                ddi={newDdi}
                onDdiChange={setNewDdi}
                phone={newPhone}
                onPhoneChange={(nextPhone) => {
                  setNewPhone(nextPhone)
                  setFormError('')
                }}
              />

              <div className="space-y-1.5">
                <span className="block text-xs font-semibold text-stone-700">
                  O que o lar aceita
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {FOSTER_TAG_OPTIONS.map((tag) => {
                    const active = selectedTags.includes(tag.label)
                    return (
                      <button
                        key={tag.label}
                        type="button"
                        aria-pressed={active}
                        onClick={() => toggleTag(tag.label)}
                        className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                          active
                            ? tag.special
                              ? 'border-amber-300 bg-amber-100 text-amber-900'
                              : 'border-brand-border bg-brand-soft text-brand'
                            : 'border-stone-200 bg-white text-stone-600 hover:bg-stone-50'
                        }`}
                      >
                        {tag.label}
                      </button>
                    )
                  })}
                </div>
              </div>

              {formError && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
                >
                  {formError}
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
                  disabled={isSavingHome}
                  className="rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-hover disabled:opacity-60 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                >
                  {isSavingHome ? 'Salvando...' : 'Salvar LT'}
                </button>
              </div>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      <ConfirmDialog
        open={Boolean(confirmDeleteHome)}
        onOpenChange={(open) => {
          if (!open) setConfirmDeleteHome(null)
        }}
        title={`Excluir "${confirmDeleteHome?.name}"?`}
        description="Este lar temporário será removido permanentemente do banco de dados da equipe."
        onConfirm={() => {
          if (confirmDeleteHome) handleDeleteHome(confirmDeleteHome)
        }}
      />
    </div>
  )
}
