import { useEffect, useState } from 'react'
import { Dialog } from 'radix-ui'
import {
  Camera,
  Check,
  CheckCircle2,
  ChevronRight,
  Eye,
  Gift,
  Home,
  LogOut,
  Palette,
  PawPrint,
  Pencil,
  QrCode,
  Receipt,
  RotateCcw,
  Send,
  Trash2,
  TriangleAlert,
  User,
  UserCheck,
  X,
} from 'lucide-react'
import {
  FINANCIAL_ITEMS,
  OPERATIONS_ITEMS,
  PUBLIC_ITEMS,
} from '../data/staffMenuData'
import { api } from '../services/api'
import { compressImageFile } from '../utils/imageCompressor'
import { ConfirmDialog } from './ConfirmDialog'
import { HelpActionItem } from './HelpActionItem'

const ICON_MAP = {
  home: Home,
  paw: PawPrint,
  qrcode: QrCode,
  alert: TriangleAlert,
  receipt: Receipt,
  gift: Gift,
  send: Send,
  eye: Eye,
}

function getInitials(name) {
  return String(name ?? '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
}

export function StaffMenuPage({
  profile,
  staffRole = 'VOLUNTEER',
  onUpdateProfile,
  onOpenFosterHomes,
  onOpenRegisterAnimal,
  onOpenFairQr,
  onOpenPostAdoptionAlerts,
  onOpenLaunchExpense,
  onOpenTelegramBotConfig,
  onOpenAccountability,
  onOpenSponsorshipQuotas,
  onOpenBranding,
  onBackHome,
  onLogout,
  sosAlertsCount,
  onResetDemoData,
}) {
  const isAdmin = staffRole === 'ADMIN'
  const [selectedItem, setSelectedItem] = useState(null)
  const [editOpen, setEditOpen] = useState(false)
  const [accessRequestsOpen, setAccessRequestsOpen] = useState(false)
  const [accessTab, setAccessTab] = useState('requests') // 'requests' | 'members'
  const [accessRequests, setAccessRequests] = useState([])
  const [staffMembers, setStaffMembers] = useState([])
  const [editingMember, setEditingMember] = useState(null)
  const [memberDraftName, setMemberDraftName] = useState('')
  const [memberDraftRoles, setMemberDraftRoles] = useState('')
  const [memberDraftSystemRole, setMemberDraftSystemRole] =
    useState('VOLUNTEER')
  const [memberDraftPin, setMemberDraftPin] = useState('')
  const [memberError, setMemberError] = useState('')
  const [confirmDeleteMember, setConfirmDeleteMember] = useState(null)
  const [confirmResetOpen, setConfirmResetOpen] = useState(false)
  const [resetDone, setResetDone] = useState(false)
  const [draftName, setDraftName] = useState(profile?.name ?? '')
  const [draftRoles, setDraftRoles] = useState(profile?.roles ?? '')
  const [draftPhoto, setDraftPhoto] = useState(profile?.photo ?? null)
  const [profileError, setProfileError] = useState('')
  const [isProfileSaving, setIsProfileSaving] = useState(false)

  function refreshTeamData() {
    if (!isAdmin) return
    api
      .listAccessRequests()
      .then((list) => {
        if (Array.isArray(list)) setAccessRequests(list)
      })
      .catch(() => {})
    api
      .listStaffMembers()
      .then((list) => {
        if (Array.isArray(list)) setStaffMembers(list)
      })
      .catch(() => {})
  }

  useEffect(() => {
    if (!isAdmin) return
    let cancelled = false
    Promise.all([
      api.listAccessRequests().catch(() => null),
      api.listStaffMembers().catch(() => null),
    ]).then(([reqs, members]) => {
      if (cancelled) return
      if (Array.isArray(reqs)) setAccessRequests(reqs)
      if (Array.isArray(members)) setStaffMembers(members)
    })
    return () => {
      cancelled = true
    }
  }, [isAdmin])

  async function handleApproveRequest(reqId) {
    setMemberError('')
    try {
      const updated = await api.approveAccessRequest(reqId)
      setAccessRequests((prev) =>
        prev.map((item) => (item.id === reqId ? updated : item)),
      )
      refreshTeamData()
    } catch (err) {
      setMemberError(
        err?.message || 'Não foi possível aprovar a solicitação de acesso.',
      )
    }
  }

  async function handleRejectRequest(reqId) {
    setMemberError('')
    try {
      const updated = await api.rejectAccessRequest(reqId)
      setAccessRequests((prev) =>
        prev.map((item) => (item.id === reqId ? updated : item)),
      )
    } catch (err) {
      setMemberError(
        err?.message || 'Não foi possível recusar a solicitação de acesso.',
      )
    }
  }

  function handleStartEditMember(member) {
    setEditingMember(member)
    setMemberDraftName(member.name || '')
    setMemberDraftRoles(member.roles || '')
    setMemberDraftSystemRole(member.systemRole || 'VOLUNTEER')
    setMemberDraftPin('')
    setMemberError('')
  }

  async function handleSaveMemberEdit(event) {
    event.preventDefault()
    if (!editingMember) return
    const pinClean = memberDraftPin.trim()
    if (pinClean && !/^\d{4}$/.test(pinClean)) {
      setMemberError('O novo PIN deve conter exatamente 4 dígitos numéricos.')
      return
    }
    try {
      const saved = await api.updateStaffMember(editingMember.id, {
        name: memberDraftName.trim(),
        roles: memberDraftRoles.trim(),
        systemRole: memberDraftSystemRole,
        newPin: pinClean || null,
        isActive: editingMember.isActive,
      })
      setStaffMembers((prev) =>
        prev.map((m) => (m.id === saved.id ? saved : m)),
      )
      setEditingMember(null)
      setMemberError('')
    } catch (err) {
      setMemberError(err?.message || 'Erro ao atualizar membro.')
    }
  }

  async function handleDeleteMember(memberId) {
    try {
      await api.deleteStaffMember(memberId)
      setStaffMembers((prev) => prev.filter((m) => m.id !== memberId))
      setMemberError('')
    } catch (err) {
      setMemberError(err?.message || 'Não foi possível remover o membro.')
    }
  }

  const pendingAccessCount = accessRequests.filter(
    (item) => item.status === 'PENDENTE',
  ).length

  function handleOpenEdit() {
    setDraftName(profile?.name ?? '')
    setDraftRoles(profile?.roles ?? '')
    setDraftPhoto(profile?.photo ?? null)
    setProfileError('')
    setEditOpen(true)
  }

  async function handlePhotoChange(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    try {
      const compressed = await compressImageFile(file, {
        maxDimension: 512,
        maxBytes: 120 * 1024,
      })
      if (compressed) {
        setDraftPhoto(compressed)
        setProfileError('')
      }
    } catch (err) {
      setProfileError(
        err?.message ||
          'Formato de foto não suportado. Use JPG, PNG ou WEBP.',
      )
    }
  }

  async function handleSaveProfile(event) {
    event.preventDefault()
    if (isProfileSaving) return
    const cleanName = draftName.trim() || profile?.name || ''
    const cleanRoles = draftRoles.trim() || profile?.roles || ''

    setIsProfileSaving(true)
    setProfileError('')
    try {
      await onUpdateProfile?.({
        ...profile,
        name: cleanName,
        roles: cleanRoles,
        photo: draftPhoto,
      })
      setEditOpen(false)
    } catch (err) {
      setProfileError(
        err?.message || 'Não foi possível salvar seu perfil. Tente novamente.',
      )
    } finally {
      setIsProfileSaving(false)
    }
  }

  const SelectedIcon = selectedItem ? ICON_MAP[selectedItem.iconName] : null

  return (
    <div className="mx-auto flow-root min-h-dvh max-w-md">
      <div className="mx-[16px] my-[24px] pb-8 space-y-7">
        <header className="flex h-10 items-center justify-between gap-3">
          <h1 className="text-[1.75rem] leading-[1.15] font-extrabold tracking-tight text-stone-900">
            Equipe
          </h1>

          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-sm font-semibold text-stone-700 shadow-2xs transition-colors hover:bg-stone-100 active:scale-[0.98] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            <Home className="h-4 w-4 text-brand" aria-hidden="true" />
            <span>Início</span>
          </button>
        </header>

        <main className="space-y-8">
          <section aria-label="Perfil do voluntário">
            <button
              type="button"
              onClick={handleOpenEdit}
              className="group flex w-full items-center gap-3.5 rounded-2xl border border-stone-200/90 bg-white p-4 text-left shadow-2xs transition-all hover:border-stone-300 hover:bg-stone-50/70 active:scale-[0.99] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand-soft text-base font-bold text-brand ring-2 ring-brand-border">
                {profile.photo ? (
                  <img
                    src={profile.photo}
                    alt={`Foto de ${profile.name}`}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span aria-hidden="true">
                    {getInitials(profile.name) || (
                      <User className="h-6 w-6" aria-hidden="true" />
                    )}
                  </span>
                )}
              </span>

              <span className="min-w-0 flex-1 space-y-1">
                <span className="block truncate text-base font-bold leading-snug text-stone-900">
                  {profile.name}
                </span>
                <span className="block truncate text-xs font-medium text-stone-500">
                  {profile.roles}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-border bg-brand-soft px-2.5 py-0.5 text-[11px] font-semibold text-brand">
                  <span
                    className="h-1.5 w-1.5 rounded-full bg-brand"
                    aria-hidden="true"
                  />
                  Sessão ativa
                </span>
              </span>

              <ChevronRight
                className="h-5 w-5 shrink-0 text-stone-400 transition-transform group-hover:translate-x-0.5 group-hover:text-stone-600"
                aria-hidden="true"
              />
            </button>
          </section>

          <section
            aria-labelledby="operations-section-title"
            className="space-y-3"
          >
            <h2
              id="operations-section-title"
              className="text-base font-bold tracking-tight text-stone-900"
            >
              Operações
            </h2>

            <div className="space-y-2.5">
              {isAdmin && (
                <HelpActionItem
                  icon={UserCheck}
                  title="Membros e solicitações de acesso"
                  description="Aprove pedidos, redefina PIN ou gerencie a equipe"
                  iconContainerClass={
                    pendingAccessCount > 0
                      ? 'bg-amber-50 text-amber-800'
                      : 'bg-brand-soft text-brand'
                  }
                  cardClassName={
                    pendingAccessCount > 0
                      ? 'border-amber-200 hover:border-amber-300 hover:bg-amber-50/40'
                      : 'border-stone-200/90 hover:border-stone-300 hover:bg-stone-50/70'
                  }
                  badge={
                    pendingAccessCount > 0 ? (
                      <span
                        aria-label={`${pendingAccessCount} solicitações pendentes`}
                        className="inline-flex min-w-6 shrink-0 items-center justify-center rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-bold text-amber-800 tabular-nums"
                      >
                        {pendingAccessCount}
                      </span>
                    ) : (
                      <span
                        aria-label="0 solicitações pendentes"
                        className="inline-flex min-w-6 shrink-0 items-center justify-center rounded-full border border-brand-border bg-brand-soft px-2 py-0.5 text-xs font-bold text-brand tabular-nums"
                      >
                        0
                      </span>
                    )
                  }
                  onClick={() => {
                    refreshTeamData()
                    setEditingMember(null)
                    setMemberError('')
                    setAccessRequestsOpen(true)
                  }}
                />
              )}

              {OPERATIONS_ITEMS.map((item) => {
                const Icon = ICON_MAP[item.iconName]
                const isPostAdoptionItem = item.id === 'alertas-pos-adocao'
                const dynamicAlertCount = isPostAdoptionItem
                  ? typeof sosAlertsCount === 'number'
                    ? sosAlertsCount
                    : item.alertCount
                  : item.alertCount
                const hasActiveAlerts =
                  item.isAlert &&
                  typeof dynamicAlertCount === 'number' &&
                  dynamicAlertCount > 0

                return (
                  <HelpActionItem
                    key={item.id}
                    icon={Icon}
                    title={item.title}
                    description={item.description}
                    iconContainerClass={
                      hasActiveAlerts
                        ? 'bg-red-50 text-red-600'
                        : 'bg-brand-soft text-brand'
                    }
                    cardClassName={
                      hasActiveAlerts
                        ? 'border-red-200 hover:border-red-300 hover:bg-red-50/40'
                        : 'border-stone-200/90 hover:border-stone-300 hover:bg-stone-50/70'
                    }
                    titleClassName={
                      hasActiveAlerts ? 'text-red-700' : 'text-stone-900'
                    }
                    badge={
                      item.isAlert && typeof dynamicAlertCount === 'number' ? (
                        hasActiveAlerts ? (
                          <span
                            aria-label={`${dynamicAlertCount} casos`}
                            className="inline-flex min-w-6 shrink-0 items-center justify-center rounded-full bg-red-600 px-2 py-0.5 text-xs font-bold text-white tabular-nums"
                          >
                            {dynamicAlertCount}
                          </span>
                        ) : (
                          <span
                            aria-label="0 casos pendentes"
                            className="inline-flex min-w-6 shrink-0 items-center justify-center rounded-full border border-brand-border bg-brand-soft px-2 py-0.5 text-xs font-bold text-brand tabular-nums"
                          >
                            0
                          </span>
                        )
                      ) : null
                    }
                    onClick={() => {
                      if (item.id === 'lares-temporarios') {
                        onOpenFosterHomes?.()
                        return
                      }
                      if (item.id === 'cadastrar-animal') {
                        onOpenRegisterAnimal?.()
                        return
                      }
                      if (item.id === 'feiras-qrcode') {
                        onOpenFairQr?.()
                        return
                      }
                      if (item.id === 'alertas-pos-adocao') {
                        onOpenPostAdoptionAlerts?.()
                        return
                      }
                      if (item.id === 'lancar-despesa') {
                        onOpenLaunchExpense?.()
                        return
                      }
                      if (item.id === 'despesas-telegram') {
                        onOpenTelegramBotConfig?.()
                        return
                      }
                      if (item.id === 'painel-transparencia') {
                        onOpenAccountability?.()
                        return
                      }
                      if (item.id === 'cotas-apadrinhamento') {
                        onOpenSponsorshipQuotas?.()
                        return
                      }
                      setSelectedItem(item)
                    }}
                  />
                )
              })}
            </div>
          </section>

          <section
            aria-labelledby="financial-section-title"
            className="space-y-3"
          >
            <h2
              id="financial-section-title"
              className="text-base font-bold tracking-tight text-stone-900"
            >
              Financeiro
            </h2>

            <div className="space-y-2.5">
              {FINANCIAL_ITEMS.filter(
                (item) =>
                  isAdmin ||
                  (item.id !== 'lancar-despesa' &&
                    item.id !== 'despesas-telegram'),
              ).map((item) => {
                const Icon = ICON_MAP[item.iconName]
                return (
                  <HelpActionItem
                    key={item.id}
                    icon={Icon}
                    title={item.title}
                    description={item.description}
                    onClick={() => {
                      if (item.id === 'lares-temporarios') {
                        onOpenFosterHomes?.()
                        return
                      }
                      if (item.id === 'cadastrar-animal') {
                        onOpenRegisterAnimal?.()
                        return
                      }
                      if (item.id === 'feiras-qrcode') {
                        onOpenFairQr?.()
                        return
                      }
                      if (item.id === 'alertas-pos-adocao') {
                        onOpenPostAdoptionAlerts?.()
                        return
                      }
                      if (item.id === 'lancar-despesa') {
                        onOpenLaunchExpense?.()
                        return
                      }
                      if (item.id === 'despesas-telegram') {
                        onOpenTelegramBotConfig?.()
                        return
                      }
                      if (item.id === 'painel-transparencia') {
                        onOpenAccountability?.()
                        return
                      }
                      if (item.id === 'cotas-apadrinhamento') {
                        onOpenSponsorshipQuotas?.()
                        return
                      }
                      setSelectedItem(item)
                    }}
                  />
                )
              })}
            </div>
          </section>

          <section aria-labelledby="public-section-title" className="space-y-3">
            <h2
              id="public-section-title"
              className="text-base font-bold tracking-tight text-stone-900"
            >
              Público e Identidade
            </h2>

            <div className="space-y-2.5">
              {isAdmin && (
                <HelpActionItem
                  icon={Palette}
                  title="Personalizar site da ONG"
                  description="Paleta de cores, nome, ícone e textos da capa"
                  onClick={() => onOpenBranding?.()}
                />
              )}

              {PUBLIC_ITEMS.map((item) => {
                const Icon = ICON_MAP[item.iconName]
                return (
                  <HelpActionItem
                    key={item.id}
                    icon={Icon}
                    title={item.title}
                    description={item.description}
                    onClick={() => {
                      if (item.id === 'lares-temporarios') {
                        onOpenFosterHomes?.()
                        return
                      }
                      if (item.id === 'cadastrar-animal') {
                        onOpenRegisterAnimal?.()
                        return
                      }
                      if (item.id === 'feiras-qrcode') {
                        onOpenFairQr?.()
                        return
                      }
                      if (item.id === 'alertas-pos-adocao') {
                        onOpenPostAdoptionAlerts?.()
                        return
                      }
                      if (item.id === 'lancar-despesa') {
                        onOpenLaunchExpense?.()
                        return
                      }
                      if (item.id === 'despesas-telegram') {
                        onOpenTelegramBotConfig?.()
                        return
                      }
                      if (item.id === 'painel-transparencia') {
                        onOpenAccountability?.()
                        return
                      }
                      if (item.id === 'cotas-apadrinhamento') {
                        onOpenSponsorshipQuotas?.()
                        return
                      }
                      setSelectedItem(item)
                    }}
                  />
                )
              })}
            </div>
          </section>

          <div className="space-y-3 pt-1">
            <button
              type="button"
              onClick={onLogout}
              className="flex w-full items-center justify-center gap-2 rounded-2xl border border-red-200 bg-white px-4 py-3.5 text-[0.95rem] font-semibold text-red-700 shadow-2xs transition-all hover:border-red-300 hover:bg-red-50 active:scale-[0.99] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>Sair</span>
            </button>

            {isAdmin && (
              <button
                type="button"
                onClick={() => setConfirmResetOpen(true)}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs font-semibold text-stone-600 transition-colors hover:border-stone-300 hover:bg-stone-100 hover:text-stone-800 active:scale-[0.99] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              >
                {resetDone ? (
                  <>
                    <CheckCircle2
                      className="h-3.5 w-3.5 text-brand"
                      aria-hidden="true"
                    />
                    <span className="text-brand">
                      Dados de demonstração restaurados!
                    </span>
                  </>
                ) : (
                  <>
                    <RotateCcw
                      className="h-3.5 w-3.5 text-stone-500"
                      aria-hidden="true"
                    />
                    <span>Restaurar dados iniciais de demonstração</span>
                  </>
                )}
              </button>
            )}
          </div>
        </main>
      </div>

      <Dialog.Root open={editOpen} onOpenChange={setEditOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-stone-950/50 backdrop-blur-[2px]" />
          <Dialog.Content className="fixed top-1/2 left-1/2 z-50 max-h-[90dvh] w-[calc(100%-32px)] max-w-sm -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl bg-white p-6 shadow-xl ring-1 ring-stone-200">
            <div className="flex items-start justify-between gap-4">
              <div>
                <Dialog.Title className="text-lg font-bold text-stone-900">
                  Editar perfil
                </Dialog.Title>
                <Dialog.Description className="mt-1 text-sm text-stone-600">
                  Atualize sua foto, nome e atribuições na equipe.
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

            <form onSubmit={handleSaveProfile} className="mt-5 space-y-4">
              <div className="flex items-center gap-4">
                <span className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand-soft text-lg font-bold text-brand ring-2 ring-brand-border">
                  {draftPhoto ? (
                    <img
                      src={draftPhoto}
                      alt={`Prévia da foto de ${draftName}`}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span aria-hidden="true">
                      {getInitials(draftName) || (
                        <User className="h-6 w-6" aria-hidden="true" />
                      )}
                    </span>
                  )}
                </span>

                <div className="space-y-1">
                  <label
                    htmlFor="staff-profile-photo"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-stone-700 shadow-2xs transition-colors hover:bg-stone-100 cursor-pointer"
                  >
                    <Camera className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
                    <span>Alterar foto</span>
                  </label>
                  <input
                    id="staff-profile-photo"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handlePhotoChange}
                    className="sr-only"
                  />
                  {draftPhoto && (
                    <button
                      type="button"
                      onClick={() => setDraftPhoto(null)}
                      className="block text-xs font-medium text-stone-500 hover:text-red-700 cursor-pointer"
                    >
                      Remover foto
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="staff-profile-name"
                  className="block text-xs font-semibold text-stone-700"
                >
                  Nome
                </label>
                <input
                  id="staff-profile-name"
                  type="text"
                  required
                  value={draftName}
                  onChange={(event) => setDraftName(event.target.value)}
                  className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-brand focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="staff-profile-roles"
                  className="block text-xs font-semibold text-stone-700"
                >
                  Atribuições
                </label>
                <input
                  id="staff-profile-roles"
                  type="text"
                  required
                  value={draftRoles}
                  onChange={(event) => setDraftRoles(event.target.value)}
                  placeholder="Ex: Voluntária · Lar temporário"
                  className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-brand focus:outline-none"
                />
              </div>

              {profileError && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
                >
                  {profileError}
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
                  disabled={isProfileSaving}
                  className="rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand-hover disabled:opacity-60 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                >
                  {isProfileSaving ? 'Salvando...' : 'Salvar'}
                </button>
              </div>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      <Dialog.Root
        open={Boolean(selectedItem)}
        onOpenChange={(open) => {
          if (!open) setSelectedItem(null)
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-stone-950/50 backdrop-blur-[2px]" />
          <Dialog.Content className="fixed top-1/2 left-1/2 z-50 max-h-[90dvh] w-[calc(100%-32px)] max-w-sm -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl bg-white p-6 shadow-xl ring-1 ring-stone-200">
            {selectedItem && SelectedIcon && (
              <>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <span
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                        selectedItem.isAlert
                          ? 'bg-red-50 text-red-600'
                          : 'bg-brand-soft text-brand'
                      }`}
                    >
                      <SelectedIcon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <Dialog.Title
                        className={`text-base font-bold ${
                          selectedItem.isAlert
                            ? 'text-red-700'
                            : 'text-stone-900'
                        }`}
                      >
                        {selectedItem.title}
                      </Dialog.Title>
                      <p className="text-xs text-stone-500">
                        {selectedItem.description}
                      </p>
                    </div>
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

                {selectedItem.isAlert &&
                  typeof selectedItem.alertCount === 'number' && (
                    <div className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-3 py-1 text-xs font-semibold text-red-700 tabular-nums">
                      <span>{selectedItem.alertCount} casos aguardando ação</span>
                    </div>
                  )}

                <Dialog.Description className="mt-4 text-sm leading-relaxed text-stone-600">
                  {selectedItem.modalDetails}
                </Dialog.Description>

                <div className="mt-5 flex justify-end">
                  <Dialog.Close asChild>
                    <button
                      type="button"
                      className="rounded-xl bg-stone-100 px-4 py-2 text-sm font-semibold text-stone-800 hover:bg-stone-200 cursor-pointer"
                    >
                      Fechar
                    </button>
                  </Dialog.Close>
                </div>
              </>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
      <Dialog.Root
        open={accessRequestsOpen}
        onOpenChange={setAccessRequestsOpen}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-stone-950/50 backdrop-blur-[2px]" />
          <Dialog.Content className="fixed top-1/2 left-1/2 z-50 max-h-[85dvh] w-[calc(100%-32px)] max-w-sm -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl bg-white p-6 shadow-xl ring-1 ring-stone-200">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
                  <UserCheck className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <Dialog.Title className="text-base font-bold text-stone-900">
                    Equipe e acessos
                  </Dialog.Title>
                  <Dialog.Description className="text-xs text-stone-500">
                    Aprove solicitações ou gerencie membros ativos
                  </Dialog.Description>
                </div>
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

            <div className="mt-4 grid grid-cols-2 gap-1.5 rounded-xl border border-stone-200 bg-stone-100 p-1">
              <button
                type="button"
                onClick={() => {
                  setAccessTab('requests')
                  setEditingMember(null)
                }}
                className={`rounded-lg px-2.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  accessTab === 'requests'
                    ? 'bg-white text-brand shadow-2xs'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                Solicitações ({pendingAccessCount})
              </button>
              <button
                type="button"
                onClick={() => {
                  setAccessTab('members')
                  setEditingMember(null)
                }}
                className={`rounded-lg px-2.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  accessTab === 'members'
                    ? 'bg-white text-brand shadow-2xs'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                Membros ativos ({staffMembers.length})
              </button>
            </div>

            {memberError && (
              <div
                role="alert"
                className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
              >
                {memberError}
              </div>
            )}

            <div className="mt-4 space-y-3">
              {accessTab === 'requests' ? (
                accessRequests.length === 0 ? (
                  <div className="rounded-xl border border-stone-200 bg-stone-50 p-4 text-center text-xs font-medium text-stone-500">
                    Nenhuma solicitação de primeiro acesso registrada no momento.
                  </div>
                ) : (
                  accessRequests.map((req) => (
                    <article
                      key={req.id}
                      className="space-y-2.5 rounded-2xl border border-stone-200/90 bg-white p-3.5 shadow-2xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <h3 className="truncate text-sm font-bold text-stone-900">
                            {req.volunteerName || 'Novo Voluntário(a)'}
                          </h3>
                          <p className="truncate text-xs font-medium text-stone-500">
                            {req.requestedRole || 'Voluntário(a) · Equipe'}
                          </p>
                          <p className="mt-0.5 text-xs font-semibold text-brand tabular-nums">
                            {req.ddi} {req.phone}
                          </p>
                        </div>

                        {req.status === 'PENDENTE' && (
                          <span className="inline-flex shrink-0 items-center rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                            Pendente
                          </span>
                        )}
                        {req.status === 'APROVADO' && (
                          <span className="inline-flex shrink-0 items-center rounded-full border border-brand-border bg-brand-soft px-2.5 py-0.5 text-[11px] font-semibold text-brand">
                            Aprovado
                          </span>
                        )}
                        {(req.status === 'RECUSADO' ||
                          req.status === 'REJEITADO') && (
                          <span className="inline-flex shrink-0 items-center rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-[11px] font-semibold text-red-700">
                            Recusado
                          </span>
                        )}
                      </div>

                      {req.status === 'PENDENTE' && (
                        <div className="flex items-center gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => handleApproveRequest(req.id)}
                            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-brand px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-brand-hover cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                          >
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Aceitar como membro</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleRejectRequest(req.id)}
                            className="inline-flex items-center justify-center rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 transition-colors hover:bg-red-100 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                          >
                            <span>Recusar</span>
                          </button>
                        </div>
                      )}
                    </article>
                  ))
                )
              ) : editingMember ? (
                <form
                  onSubmit={handleSaveMemberEdit}
                  className="space-y-3 rounded-2xl border border-stone-200 bg-stone-50 p-3.5"
                >
                  <p className="text-xs font-bold text-stone-900">
                    Editando: {editingMember.name}
                  </p>
                  <div className="space-y-1">
                    <label
                      htmlFor="edit-member-name"
                      className="block text-[11px] font-semibold text-stone-700"
                    >
                      Nome
                    </label>
                    <input
                      id="edit-member-name"
                      type="text"
                      required
                      value={memberDraftName}
                      onChange={(e) => setMemberDraftName(e.target.value)}
                      className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900 focus:border-brand focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label
                      htmlFor="edit-member-roles"
                      className="block text-[11px] font-semibold text-stone-700"
                    >
                      Atribuição
                    </label>
                    <input
                      id="edit-member-roles"
                      type="text"
                      required
                      value={memberDraftRoles}
                      onChange={(e) => setMemberDraftRoles(e.target.value)}
                      className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900 focus:border-brand focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <span className="block text-[11px] font-semibold text-stone-700">
                      Nível de permissão
                    </span>
                    <div className="grid grid-cols-2 gap-1.5">
                      {[
                        { id: 'VOLUNTEER', label: 'Voluntário' },
                        { id: 'ADMIN', label: 'Administrador' },
                      ].map((roleOpt) => {
                        const active = memberDraftSystemRole === roleOpt.id
                        return (
                          <button
                            key={roleOpt.id}
                            type="button"
                            aria-pressed={active}
                            onClick={() =>
                              setMemberDraftSystemRole(roleOpt.id)
                            }
                            className={`rounded-xl border py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                              active
                                ? 'border-brand bg-brand text-white'
                                : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
                            }`}
                          >
                            {roleOpt.label}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label
                      htmlFor="edit-member-pin"
                      className="block text-[11px] font-semibold text-stone-700"
                    >
                      Redefinir PIN (4 dígitos — deixe vazio para manter)
                    </label>
                    <input
                      id="edit-member-pin"
                      type="password"
                      maxLength={4}
                      inputMode="numeric"
                      value={memberDraftPin}
                      onChange={(e) => setMemberDraftPin(e.target.value)}
                      placeholder="••••"
                      className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 font-mono text-xs text-stone-900 focus:border-brand focus:outline-none"
                    />
                  </div>
                  <div className="flex justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setEditingMember(null)}
                      className="rounded-xl bg-stone-200 px-3 py-1.5 text-xs font-semibold text-stone-800 hover:bg-stone-300 cursor-pointer"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      className="rounded-xl bg-brand px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-hover cursor-pointer"
                    >
                      Salvar membro
                    </button>
                  </div>
                </form>
              ) : staffMembers.length === 0 ? (
                <div className="rounded-xl border border-stone-200 bg-stone-50 p-4 text-center text-xs font-medium text-stone-500">
                  Nenhum membro carregado.
                </div>
              ) : (
                staffMembers.map((member) => {
                  const isSelf = member.id === profile.id
                  return (
                    <article
                      key={member.id}
                      className="flex items-center justify-between gap-2.5 rounded-2xl border border-stone-200/90 bg-white p-3.5 shadow-2xs"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <h3 className="truncate text-sm font-bold text-stone-900">
                            {member.name}
                          </h3>
                          {isSelf && (
                            <span className="rounded-full border border-brand-border bg-brand-soft px-2 py-0.5 text-[10px] font-semibold text-brand">
                              Você
                            </span>
                          )}
                        </div>
                        <p className="truncate text-xs text-stone-500">
                          {member.roles}
                        </p>
                        <p className="mt-0.5 text-xs font-semibold text-brand tabular-nums">
                          {member.ddi} {member.phone}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleStartEditMember(member)}
                          aria-label={`Editar ${member.name}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-600 hover:bg-stone-100 hover:text-brand cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        {!isSelf && (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteMember(member)}
                            aria-label={`Remover ${member.name}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-500 hover:border-red-200 hover:bg-red-50 hover:text-red-700 cursor-pointer"
                          >
                            <Trash2
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                          </button>
                        )}
                      </div>
                    </article>
                  )
                })
              )}
            </div>

            <div className="mt-5 flex justify-end">
              <Dialog.Close asChild>
                <button
                  type="button"
                  className="rounded-xl bg-stone-100 px-4 py-2 text-sm font-semibold text-stone-800 hover:bg-stone-200 cursor-pointer"
                >
                  Fechar
                </button>
              </Dialog.Close>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      <ConfirmDialog
        open={Boolean(confirmDeleteMember)}
        onOpenChange={(open) => {
          if (!open) setConfirmDeleteMember(null)
        }}
        title={`Remover ${confirmDeleteMember?.name} da equipe?`}
        description="Esta pessoa perderá imediatamente o acesso à Área da Equipe."
        confirmLabel="Sim, remover acesso"
        onConfirm={() => {
          if (confirmDeleteMember) handleDeleteMember(confirmDeleteMember.id)
        }}
      />

      <ConfirmDialog
        open={confirmResetOpen}
        onOpenChange={setConfirmResetOpen}
        title="Restaurar dados iniciais de demonstração?"
        description="ATENÇÃO: Esta ação apagará todos os cadastros atuais no MySQL e restaurará os dados de demonstração. Deseja continuar?"
        confirmLabel="Sim, restaurar tudo"
        onConfirm={async () => {
          try {
            await onResetDemoData?.()
            setResetDone(true)
            setTimeout(() => setResetDone(false), 3000)
          } catch {
            // erro já exibido via ToastBanner
          }
        }}
      />
    </div>
  )
}
