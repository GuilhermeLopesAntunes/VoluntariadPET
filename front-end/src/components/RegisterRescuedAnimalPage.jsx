import { useState } from 'react'
import { Dialog } from 'radix-ui'
import {
  ArrowLeft,
  CheckCircle2,
  Home,
  PawPrint,
  Pencil,
  Plus,
  QrCode,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react'
import {
  INITIAL_ANIMAL_FORM,
  createEntityId,
} from '../data/fosterHomesData'
import { CreateAnimalForm } from './CreateAnimalForm'
import { ConfirmDialog } from './ConfirmDialog'

export function RegisterRescuedAnimalPage({
  onBack,
  animals = [],
  onRegisterAnimal,
  onUpdateAnimal,
  onDeleteAnimal,
  onOpenFosterHomes,
  onOpenFairQr,
}) {
  const [formValue, setFormValue] = useState(INITIAL_ANIMAL_FORM)
  const [errorMessage, setErrorMessage] = useState('')
  const [isRegistering, setIsRegistering] = useState(false)
  const [createdAnimal, setCreatedAnimal] = useState(null)

  const [editingPet, setEditingPet] = useState(null)
  const [editFormValue, setEditFormValue] = useState(INITIAL_ANIMAL_FORM)
  const [editError, setEditError] = useState('')
  const [isEditing, setIsEditing] = useState(false)
  const [confirmDeletePet, setConfirmDeletePet] = useState(null)

  function handleOpenEditPet(pet) {
    setEditingPet(pet)
    setEditFormValue({
      photo: pet.photo ?? null,
      name: pet.name ?? '',
      species: pet.species ?? 'Cachorro',
      sex: pet.sex ?? 'Fêmea',
      size: pet.size ?? 'Porte médio',
      weight: pet.weight ?? '',
      story: pet.story ?? '',
      healthChecklist: Array.isArray(pet.healthChecklist)
        ? [...pet.healthChecklist]
        : [],
    })
    setEditError('')
  }

  async function handleEditSubmit(event) {
    event.preventDefault()
    if (!editingPet || isEditing) return
    const cleanName = editFormValue.name.trim()
    if (!cleanName) {
      setEditError('Informe o nome do animal.')
      return
    }
    const updated = {
      ...editingPet,
      photo: editFormValue.photo ?? null,
      name: cleanName,
      species: editFormValue.species,
      sex: editFormValue.sex,
      size: editFormValue.size,
      weight: (editFormValue.weight ?? '').trim(),
      story: editFormValue.story.trim(),
      healthChecklist: editFormValue.healthChecklist ?? [],
    }
    setIsEditing(true)
    setEditError('')
    try {
      await onUpdateAnimal?.(editingPet.id, updated)
      setEditingPet(null)
    } catch (err) {
      setEditError(
        err?.message || 'Não foi possível salvar as alterações do animal.',
      )
    } finally {
      setIsEditing(false)
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (isRegistering) return

    const cleanName = formValue.name.trim()
    if (!cleanName) {
      setErrorMessage('Informe o nome do animal resgatado.')
      return
    }

    const newAnimal = {
      id: createEntityId('pet'),
      photo: formValue.photo ?? null,
      name: cleanName,
      species: formValue.species,
      sex: formValue.sex,
      size: formValue.size,
      weight: (formValue.weight ?? '').trim(),
      story:
        formValue.story.trim() ||
        'Animal resgatado pela equipe da ONG e em acompanhamento sanitário.',
      healthChecklist: formValue.healthChecklist ?? [],
    }

    setIsRegistering(true)
    setErrorMessage('')
    try {
      const saved = await onRegisterAnimal?.(newAnimal)
      setCreatedAnimal(saved?.id ? saved : newAnimal)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (err) {
      setErrorMessage(
        err?.message || 'Não foi possível cadastrar o animal resgatado.',
      )
    } finally {
      setIsRegistering(false)
    }
  }

  function handleCreateAnother() {
    setFormValue(INITIAL_ANIMAL_FORM)
    setErrorMessage('')
    setCreatedAnimal(null)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div className="mx-auto flow-root min-h-dvh max-w-md">
      <div className="mx-[16px] my-[24px] pb-10 space-y-6">
        {/* Header da tela de Cadastrar Animal Resgatado */}
        <header className="flex h-10 items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-sm font-semibold text-stone-700 shadow-2xs transition-colors hover:bg-stone-100 active:scale-[0.98] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            <ArrowLeft className="h-4 w-4 text-brand" aria-hidden="true" />
            <span>Voltar</span>
          </button>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-border bg-brand-soft px-2.5 py-1 text-[11px] font-semibold text-brand tabular-nums">
            <PawPrint className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{animals.length} na base</span>
          </span>
        </header>

        <main className="space-y-6">
          <section
            aria-labelledby="register-animal-title"
            className="space-y-1.5"
          >
            <h1
              id="register-animal-title"
              className="text-[1.75rem] leading-[1.15] font-extrabold tracking-tight text-stone-900"
            >
              Cadastrar animal resgatado
            </h1>
            <p className="text-sm text-stone-600">
              Registre um novo resgate com foto, histórico e selo sanitário para
              alocar em Lar Temporário ou enviar para a feira.
            </p>
          </section>

          {createdAnimal ? (
            <section
              aria-label="Animal resgatado cadastrado com sucesso"
              className="space-y-4 rounded-2xl border border-stone-200/90 bg-white p-4 shadow-2xs"
            >
              <div className="space-y-2 rounded-xl border border-brand-border bg-brand-soft p-4 text-xs text-stone-800">
                <div className="flex items-center gap-2 text-sm font-bold text-brand">
                  <CheckCircle2
                    className="h-5 w-5 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{createdAnimal.name} cadastrado na base da ONG!</span>
                </div>
                <p className="leading-relaxed">
                  A ficha sanitária de <strong>{createdAnimal.name}</strong> já
                  está disponível para alocação nos Lares Temporários e nas
                  baias da feira com QR Code.
                </p>
              </div>

              {/* Resumo da ficha recém-criada */}
              <div className="flex items-center gap-3.5 rounded-xl border border-stone-200 bg-stone-50 p-3">
                <span className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-brand-soft text-brand">
                  {createdAnimal.photo ? (
                    <img
                      src={createdAnimal.photo}
                      alt={`Foto de ${createdAnimal.name}`}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <PawPrint className="h-6 w-6" aria-hidden="true" />
                  )}
                </span>

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-2">
                    <h2 className="truncate text-base font-bold text-stone-900">
                      {createdAnimal.name}
                    </h2>
                    <span className="rounded-full border border-stone-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-stone-700">
                      {createdAnimal.species}
                    </span>
                  </div>
                  <p className="text-xs font-medium text-stone-500 tabular-nums">
                    {createdAnimal.sex} · {createdAnimal.size}
                    {createdAnimal.weight ? ` · ${createdAnimal.weight}` : ''}
                  </p>
                  {createdAnimal.healthChecklist?.length > 0 && (
                    <p className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand">
                      <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {createdAnimal.healthChecklist.length}{' '}
                        {createdAnimal.healthChecklist.length === 1
                          ? 'item sanitário confirmado'
                          : 'itens sanitários confirmados'}
                      </span>
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-col gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleCreateAnother}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3 text-sm font-semibold text-white shadow-2xs transition-colors hover:bg-brand-hover cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                >
                  <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Cadastrar outro animal resgatado</span>
                </button>

                {onOpenFosterHomes && (
                  <button
                    type="button"
                    onClick={onOpenFosterHomes}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-xs font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer"
                  >
                    <Home className="h-4 w-4 text-brand" aria-hidden="true" />
                    <span>Ir para Lares Temporários (alocar animal)</span>
                  </button>
                )}

                {onOpenFairQr && (
                  <button
                    type="button"
                    onClick={onOpenFairQr}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-xs font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer"
                  >
                    <QrCode className="h-4 w-4 text-brand" aria-hidden="true" />
                    <span>Ir para Feiras e totens QR Code</span>
                  </button>
                )}
              </div>
            </section>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <CreateAnimalForm
                value={formValue}
                onChange={(nextVal) => {
                  setFormValue(nextVal)
                  setErrorMessage('')
                }}
                idPrefix="admin-rescue"
              />

              {errorMessage && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
                >
                  {errorMessage}
                </div>
              )}

              <button
                type="submit"
                disabled={isRegistering}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-brand px-4 py-3.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-brand-hover active:scale-[0.99] disabled:opacity-60 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              >
                <PawPrint className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  {isRegistering
                    ? 'Salvando animal...'
                    : 'Salvar animal resgatado na base'}
                </span>
              </button>
            </form>
          )}

          {/* Lista rápida dos animais atualmente registrados na base */}
          <section
            aria-labelledby="rescued-animals-base-title"
            className="space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <h2
                id="rescued-animals-base-title"
                className="text-base font-bold tracking-tight text-stone-900"
              >
                Animais registrados na base
              </h2>
              <span className="text-xs font-medium text-stone-500 tabular-nums">
                {animals.length} {animals.length === 1 ? 'registro' : 'registros'}
              </span>
            </div>

            <div className="space-y-2.5">
              {animals.map((pet) => (
                <article
                  key={pet.id}
                  className="flex items-center gap-3 rounded-2xl border border-stone-200/90 bg-white p-3 shadow-2xs"
                >
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-brand-soft text-brand">
                    {pet.photo ? (
                      <img
                        src={pet.photo}
                        alt={`Foto de ${pet.name}`}
                        className="h-full w-full object-cover"
                        loading="lazy"
                      />
                    ) : (
                      <PawPrint className="h-5 w-5" aria-hidden="true" />
                    )}
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="truncate text-sm font-bold text-stone-900">
                        {pet.name}
                      </h3>
                      <span className="shrink-0 rounded-full border border-stone-200 bg-stone-50 px-2 py-0.5 text-[10px] font-semibold text-stone-700">
                        {pet.species}
                      </span>
                    </div>
                    <p className="text-xs text-stone-500 tabular-nums">
                      {pet.sex} · {pet.size}
                      {pet.weight ? ` · ${pet.weight}` : ''}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleOpenEditPet(pet)}
                      aria-label={`Editar ${pet.name}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-600 hover:bg-stone-100 hover:text-brand cursor-pointer"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    {onDeleteAnimal && (
                      <button
                        type="button"
                        onClick={() => setConfirmDeletePet(pet)}
                        aria-label={`Excluir ${pet.name}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-500 hover:border-red-200 hover:bg-red-50 hover:text-red-700 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </section>
        </main>
      </div>

      <Dialog.Root
        open={Boolean(editingPet)}
        onOpenChange={(open) => {
          if (!open) setEditingPet(null)
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-stone-950/50 backdrop-blur-[2px]" />
          <Dialog.Content className="fixed top-1/2 left-1/2 z-50 max-h-[90dvh] w-[calc(100%-32px)] max-w-sm -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl bg-white p-6 shadow-xl ring-1 ring-stone-200">
            <div className="flex items-start justify-between gap-4">
              <div>
                <Dialog.Title className="text-lg font-bold text-stone-900">
                  Editar animal resgatado
                </Dialog.Title>
                <Dialog.Description className="mt-1 text-xs text-stone-500">
                  Atualize os dados e o checklist sanitário do animal.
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

            <form onSubmit={handleEditSubmit} className="mt-4 space-y-4" noValidate>
              <CreateAnimalForm
                value={editFormValue}
                onChange={(nextVal) => {
                  setEditFormValue(nextVal)
                  setEditError('')
                }}
                idPrefix="edit-rescue"
              />

              {editError && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
                >
                  {editError}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-1">
                <Dialog.Close asChild>
                  <button
                    type="button"
                    className="rounded-xl bg-stone-100 px-4 py-2 text-sm font-semibold text-stone-800 hover:bg-stone-200 cursor-pointer"
                  >
                    Cancelar
                  </button>
                </Dialog.Close>
                <button
                  type="submit"
                  disabled={isEditing}
                  className="rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand-hover disabled:opacity-60 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                >
                  {isEditing ? 'Salvando...' : 'Salvar alterações'}
                </button>
              </div>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      <ConfirmDialog
        open={Boolean(confirmDeletePet)}
        onOpenChange={(open) => {
          if (!open) setConfirmDeletePet(null)
        }}
        title={`Excluir ${confirmDeletePet?.name}?`}
        description="Este animal será removido do banco de dados da ONG, dos cercadinhos e de eventuais lares temporários."
        onConfirm={() => {
          if (confirmDeletePet) onDeleteAnimal?.(confirmDeletePet.id)
        }}
      />
    </div>
  )
}
