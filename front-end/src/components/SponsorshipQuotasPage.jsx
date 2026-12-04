import { useState } from 'react'
import { Dialog } from 'radix-ui'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  FileCheck,
  Gift,
  Heart,
  Pencil,
  Plus,
  QrCode,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
  X,
} from 'lucide-react'
import {
  QUOTA_TITLE_SUGGESTIONS,
  SPONSORSHIP_CATEGORIES,
  SPONSORSHIP_FREQUENCY_OPTIONS,
} from '../data/sponsorshipQuotasData'
import { DEFAULT_DDI } from '../data/staffLoginData'
import { DEFAULT_BRANDING_CONFIG } from '../data/brandingData'
import {
  buildBrandingPixInfo,
  formatBrlCurrency,
} from '../data/transparencyData'
import { ConfirmDialog } from './ConfirmDialog'
import { BrandLogoIcon } from './BrandLogoIcon'
import { QrCodeSvg } from './QrCodeSvg'
import { WhatsAppInput } from './WhatsAppInput'

function DynamicPixQrSvg({ payload, beneficiary, className = 'h-40 w-40' }) {
  return (
    <QrCodeSvg
      payload={payload}
      className={className}
      ariaLabel={`QR Code Pix da cota de apadrinhamento para ${beneficiary}`}
    />
  )
}

export function SponsorshipQuotasPage({
  onBack,
  quotas = [],
  onSponsorQuota,
  onCreateQuota,
  onUpdateQuota,
  onDeleteQuota,
  onOpenAccountability,
  isStaffMode = false,
  branding = DEFAULT_BRANDING_CONFIG,
}) {
  const [activeCategory, setActiveCategory] = useState('todas')
  const [confirmDeleteQuota, setConfirmDeleteQuota] = useState(null)

  // Modal: Apadrinhar uma cota
  const [selectedQuota, setSelectedQuota] = useState(null)
  const [quantity, setQuantity] = useState(1)
  const [frequency, setFrequency] = useState(
    SPONSORSHIP_FREQUENCY_OPTIONS[0].id,
  )
  const [sponsorName, setSponsorName] = useState('')
  const [sponsorDdi, setSponsorDdi] = useState(DEFAULT_DDI)
  const [sponsorPhone, setSponsorPhone] = useState('')
  const [copiedPixKey, setCopiedPixKey] = useState(false)
  const [copiedBrCode, setCopiedBrCode] = useState(false)
  const [sponsorError, setSponsorError] = useState('')
  const [sponsorSuccess, setSponsorSuccess] = useState(false)
  const [isSponsorSubmitting, setIsSponsorSubmitting] = useState(false)

  // Modal: Criar ou Editar cota / campanha (para a equipe)
  const [createOpen, setCreateOpen] = useState(false)
  const [editingQuotaId, setEditingQuotaId] = useState(null)
  const [newTitle, setNewTitle] = useState('')
  const [newCategoryKey, setNewCategoryKey] = useState('racao')
  const [customCategoryLabel, setCustomCategoryLabel] = useState('')
  const [newImpact, setNewImpact] = useState('')
  const [newDescription, setNewDescription] = useState('')
  const [newQuotaValue, setNewQuotaValue] = useState('90')
  const [newTotalQuotas, setNewTotalQuotas] = useState('15')
  const [createError, setCreateError] = useState('')
  const [isQuotaSubmitting, setIsQuotaSubmitting] = useState(false)

  function resetQuotaForm() {
    setEditingQuotaId(null)
    setNewTitle('')
    setCustomCategoryLabel('')
    setNewCategoryKey('racao')
    setNewImpact('')
    setNewDescription('')
    setNewQuotaValue('90')
    setNewTotalQuotas('15')
    setCreateError('')
  }

  function handleOpenCreateQuota() {
    resetQuotaForm()
    setCreateOpen(true)
  }

  function handleOpenEditQuota(quota) {
    setEditingQuotaId(quota.id)
    setNewTitle(quota.title ?? '')
    const isKnownCat = SPONSORSHIP_CATEGORIES.some(
      (c) => c.id !== 'todas' && c.id === quota.categoryKey,
    )
    if (isKnownCat) {
      setNewCategoryKey(quota.categoryKey)
      setCustomCategoryLabel('')
    } else {
      setNewCategoryKey('personalizada')
      setCustomCategoryLabel(quota.categoryLabel ?? '')
    }
    setNewImpact(quota.impactSummary ?? '')
    setNewDescription(quota.description ?? '')
    setNewQuotaValue(String(quota.quotaValue ?? 90))
    setNewTotalQuotas(String(quota.totalQuotas ?? 15))
    setCreateError('')
    setCreateOpen(true)
  }

  // Categorias dinâmicas (padrão + categorias personalizadas criadas)
  const customCategories = Array.from(
    new Map(
      quotas
        .filter(
          (q) =>
            !SPONSORSHIP_CATEGORIES.some((base) => base.id === q.categoryKey),
        )
        .map((q) => [
          q.categoryKey,
          { id: q.categoryKey, label: q.categoryLabel },
        ]),
    ).values(),
  )
  const allCategories = [...SPONSORSHIP_CATEGORIES, ...customCategories]

  const filteredQuotas =
    activeCategory === 'todas'
      ? quotas
      : quotas.filter((item) => item.categoryKey === activeCategory)

  const totalQuotasCount = quotas.reduce(
    (sum, item) => sum + item.totalQuotas,
    0,
  )
  const totalSponsoredCount = quotas.reduce(
    (sum, item) => sum + item.sponsoredQuotas,
    0,
  )
  const totalRaisedAmount = quotas.reduce(
    (sum, item) => sum + item.sponsoredQuotas * item.quotaValue,
    0,
  )

  const selectedTotalAmount = selectedQuota
    ? selectedQuota.quotaValue * quantity
    : 0

  const selectedPixInfo = buildBrandingPixInfo(branding, {
    txid: selectedQuota
      ? `${selectedQuota.txidPrefix || 'COTAPET'}${quantity}X`
      : 'COTAPET',
    amount: selectedTotalAmount,
  })
  const selectedPixBrCode = selectedQuota ? selectedPixInfo.brCode : ''

  function handleOpenSponsorModal(quota) {
    setSelectedQuota(quota)
    setQuantity(1)
    setFrequency(SPONSORSHIP_FREQUENCY_OPTIONS[0].id)
    setCopiedPixKey(false)
    setCopiedBrCode(false)
    setSponsorError('')
    setSponsorSuccess(false)
  }

  async function handleCopyPixKey() {
    try {
      await navigator.clipboard.writeText(selectedPixInfo.pixKeyDisplay)
      setCopiedPixKey(true)
      setTimeout(() => setCopiedPixKey(false), 2000)
    } catch {
      setCopiedPixKey(false)
    }
  }

  async function handleCopyPixBrCode() {
    try {
      await navigator.clipboard.writeText(selectedPixBrCode)
      setCopiedBrCode(true)
      setTimeout(() => setCopiedBrCode(false), 2000)
    } catch {
      setCopiedBrCode(false)
    }
  }

  async function handleConfirmSponsorship(event) {
    event.preventDefault()
    if (!selectedQuota || isSponsorSubmitting) return

    const cleanName = sponsorName.trim()
    const phoneDigits = sponsorPhone.replace(/\D/g, '')
    const availableQuotas = Math.max(
      0,
      (selectedQuota.totalQuotas ?? 0) - (selectedQuota.sponsoredQuotas ?? 0),
    )

    if (availableQuotas <= 0) {
      setSponsorError('Esta campanha já atingiu 100% da meta de cotas.')
      return
    }

    if (quantity > availableQuotas) {
      setSponsorError(
        `Restam apenas ${availableQuotas} ${availableQuotas === 1 ? 'cota disponível' : 'cotas disponíveis'} nesta campanha.`,
      )
      return
    }

    if (!cleanName) {
      setSponsorError(
        'Informe seu nome (ou apelido) para registrarmos o apadrinhamento.',
      )
      return
    }

    if (
      frequency === 'mensal' &&
      ((sponsorDdi === '+55' && phoneDigits.length < 10) ||
        phoneDigits.length < 8)
    ) {
      setSponsorError(
        'Para apadrinhamento mensal, informe um WhatsApp válido com DDD.',
      )
      return
    }

    const freqObj =
      SPONSORSHIP_FREQUENCY_OPTIONS.find((f) => f.id === frequency) ??
      SPONSORSHIP_FREQUENCY_OPTIONS[0]

    setIsSponsorSubmitting(true)
    setSponsorError('')
    try {
      await onSponsorQuota?.(selectedQuota.id, {
        id: `sp-${Date.now()}`,
        name: cleanName,
        quantity,
        frequency: freqObj.label,
        phone: sponsorPhone ? `${sponsorDdi} ${sponsorPhone}` : '',
        date: 'Agora mesmo',
      })
      setSponsorSuccess(true)
    } catch (err) {
      setSponsorError(
        err?.message ||
          'Não foi possível registrar o apadrinhamento. Tente novamente.',
      )
    } finally {
      setIsSponsorSubmitting(false)
    }
  }

  function handleSelectPresetTitle(preset) {
    setNewTitle(preset.title)
    setNewCategoryKey(preset.categoryKey)
    setCustomCategoryLabel('')
    setNewQuotaValue(preset.defaultValue)
    if (!newImpact.trim()) {
      setNewImpact(preset.defaultImpact)
    }
    setCreateError('')
  }

  async function handleCreateQuotaSubmit(event) {
    event.preventDefault()
    if (isQuotaSubmitting) return
    const cleanTitle = newTitle.trim()
    const cleanImpact = newImpact.trim()
    const cleanCustomCat = customCategoryLabel.trim()
    const valNum = Number.parseFloat(String(newQuotaValue).replace(',', '.'))
    const totalNum = Number.parseInt(newTotalQuotas, 10)

    if (!cleanTitle || !cleanImpact) {
      setCreateError('Informe o nome/título da cota e o resumo do impacto.')
      return
    }

    if (newCategoryKey === 'personalizada' && !cleanCustomCat) {
      setCreateError(
        'Digite o nome da nova categoria personalizada ou escolha uma das opções padrão.',
      )
      return
    }

    if (!Number.isFinite(valNum) || valNum <= 0) {
      setCreateError('Informe um valor válido maior que zero para a cota.')
      return
    }

    if (!Number.isFinite(totalNum) || totalNum < 1) {
      setCreateError('Informe uma meta de pelo menos 1 cota.')
      return
    }

    const catObj =
      SPONSORSHIP_CATEGORIES.find((c) => c.id === newCategoryKey) ??
      SPONSORSHIP_CATEGORIES[1]

    const normalizedSlug = cleanCustomCat
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')

    const resolvedCategoryKey =
      newCategoryKey === 'personalizada'
        ? `cat-${normalizedSlug || 'personalizada'}`
        : newCategoryKey

    const resolvedCategoryLabel =
      newCategoryKey === 'personalizada' ? cleanCustomCat : catObj.label

    setIsQuotaSubmitting(true)
    setCreateError('')
    try {
      if (editingQuotaId) {
        const updatedPayload = {
          id: editingQuotaId,
          categoryKey: resolvedCategoryKey,
          categoryLabel: resolvedCategoryLabel,
          title: cleanTitle,
          impactSummary: cleanImpact,
          description:
            newDescription.trim() ||
            'Campanha de apadrinhamento direto com prestação de contas integral.',
          quotaValue: valNum,
          totalQuotas: totalNum,
        }
        await onUpdateQuota?.(editingQuotaId, updatedPayload)
      } else {
        const created = {
          id: `cota-${Date.now()}`,
          categoryKey: resolvedCategoryKey,
          categoryLabel: resolvedCategoryLabel,
          title: cleanTitle,
          impactSummary: cleanImpact,
          description:
            newDescription.trim() ||
            'Campanha de apadrinhamento direto com prestação de contas integral.',
          quotaValue: valNum,
          totalQuotas: totalNum,
          sponsoredQuotas: 0,
          txidPrefix: 'COTAPET2026',
          sponsors: [],
        }
        await onCreateQuota?.(created)
      }
      resetQuotaForm()
      setCreateOpen(false)
    } catch (err) {
      setCreateError(
        err?.message || 'Não foi possível salvar a campanha de cotas.',
      )
    } finally {
      setIsQuotaSubmitting(false)
    }
  }

  return (
    <div className="mx-auto flow-root min-h-dvh max-w-md">
      <div className="mx-[16px] my-[24px] pb-10 space-y-6">
        {/* Topo com identidade da ONG e botão Voltar */}
        <header className="flex h-10 items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-brand text-white shadow-xs">
              <BrandLogoIcon
                iconName={branding?.iconName}
                customLogoUrl={branding?.customLogoUrl}
                className="h-5 w-5"
              />
            </span>
            <div>
              <p className="text-sm font-extrabold tracking-tight text-stone-900">
                {branding?.ongName || 'VoluntariadPET'}
              </p>
              <p className="text-[11px] font-medium text-stone-500">
                {isStaffMode
                  ? 'Gestão de cotas e padrinhos'
                  : 'Apadrinhamento de cotas'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs font-semibold text-stone-700 shadow-2xs transition-colors hover:bg-stone-100 active:scale-[0.98] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
            <span>Voltar</span>
          </button>
        </header>

        <main className="space-y-6">
          {/* Banner principal e resumo de metas atingidas */}
          <section
            aria-labelledby="sponsorship-page-heading"
            className="space-y-3.5 rounded-2xl border border-stone-200/90 bg-white p-4 shadow-2xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-border bg-brand-soft px-2.5 py-1 text-[11px] font-semibold text-brand">
                <Gift className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Ração, vacinas e campanhas</span>
              </span>

              <span className="text-[11px] font-semibold text-stone-500 tabular-nums">
                {totalSponsoredCount} de {totalQuotasCount} cotas apadrinhadas
              </span>
            </div>

            <div className="space-y-1">
              <h1
                id="sponsorship-page-heading"
                className="text-[1.5rem] leading-[1.15] font-extrabold tracking-tight text-stone-900"
              >
                Apadrinhar uma Cota
              </h1>
              <p className="text-xs leading-relaxed text-stone-600">
                Não pode adotar ou ser lar temporário agora? Apadrinhe uma cota
                de ração, vacina ou castração e ajude a manter os animais
                resgatados saudáveis.
              </p>
            </div>

            {/* Resumo das campanhas ativas */}
            <div className="grid grid-cols-2 gap-2.5 pt-0.5">
              <div className="rounded-xl border border-brand-border bg-brand-soft p-3">
                <span className="block text-[11px] font-semibold text-brand">
                  Já financiado por padrinhos
                </span>
                <p className="mt-0.5 text-base font-extrabold text-brand tabular-nums">
                  {formatBrlCurrency(totalRaisedAmount)}
                </p>
              </div>

              <div className="rounded-xl border border-stone-200 bg-stone-50 p-3">
                <span className="block text-[11px] font-semibold text-stone-600">
                  Destino garantido
                </span>
                <p className="mt-0.5 text-xs font-bold text-stone-900">
                  100% com nota fiscal e taxa R$ 0,00
                </p>
              </div>
            </div>

            {isStaffMode && (
              <button
                type="button"
                onClick={handleOpenCreateQuota}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-brand-border bg-brand-soft px-4 py-2.5 text-xs font-bold text-brand transition-colors hover:bg-stone-100 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              >
                <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Criar nova campanha de cota</span>
              </button>
            )}
          </section>

          {/* Filtros de categoria e lista de cotas */}
          <section
            aria-labelledby="quotas-list-heading"
            className="space-y-3.5"
          >
            <div className="flex items-center justify-between gap-2">
              <h2
                id="quotas-list-heading"
                className="text-base font-bold tracking-tight text-stone-900"
              >
                Cotas disponíveis este mês
              </h2>
              <span className="text-xs font-medium text-stone-500 tabular-nums">
                {filteredQuotas.length}{' '}
                {filteredQuotas.length === 1 ? 'campanha' : 'campanhas'}
              </span>
            </div>

            {/* Pílulas de filtro */}
            <div
              role="group"
              aria-label="Filtrar cotas por categoria"
              className="flex flex-wrap gap-1.5"
            >
              {allCategories.map((cat) => {
                const isActive = activeCategory === cat.id
                return (
                  <button
                    key={cat.id}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setActiveCategory(cat.id)}
                    className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                      isActive
                        ? 'border-brand bg-brand text-white'
                        : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-100'
                    }`}
                  >
                    {cat.label}
                  </button>
                )
              })}
            </div>

            {/* Cards das cotas */}
            <div className="space-y-3.5">
              {filteredQuotas.map((quota) => {
                const remaining = Math.max(
                  0,
                  quota.totalQuotas - quota.sponsoredQuotas,
                )
                const progressPercent =
                  quota.totalQuotas > 0
                    ? Math.min(
                        100,
                        Math.round(
                          (quota.sponsoredQuotas / quota.totalQuotas) * 100,
                        ),
                      )
                    : 0

                return (
                  <article
                    key={quota.id}
                    className="space-y-3.5 rounded-2xl border border-stone-200/90 bg-white p-4 shadow-2xs"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <span className="inline-flex items-center gap-1 rounded-full border border-brand-border bg-brand-soft px-2.5 py-0.5 text-[11px] font-semibold text-brand">
                          {quota.categoryLabel}
                        </span>
                        <h3 className="text-base font-bold leading-snug text-stone-900">
                          {quota.title}
                        </h3>
                      </div>

                      <div className="flex shrink-0 items-start gap-1.5">
                        {isStaffMode && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleOpenEditQuota(quota)}
                              aria-label={`Editar campanha ${quota.title}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-stone-200 bg-white text-stone-600 shadow-2xs transition-colors hover:bg-stone-100 hover:text-brand cursor-pointer"
                            >
                              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteQuota(quota)}
                              aria-label={`Excluir campanha ${quota.title}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-stone-200 bg-white text-stone-500 shadow-2xs transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </>
                        )}
                        <div className="rounded-xl border border-stone-200 bg-stone-50 px-2.5 py-1.5 text-right">
                          <span className="block text-[10px] font-medium text-stone-500">
                            1 cota
                          </span>
                          <span className="text-sm font-extrabold text-brand tabular-nums">
                            {formatBrlCurrency(quota.quotaValue)}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Impacto direto da cota */}
                    <div className="flex items-start gap-2 rounded-xl border border-brand-border bg-brand-soft/60 p-2.5 text-xs">
                      <Sparkles
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand"
                        aria-hidden="true"
                      />
                      <p className="leading-snug text-stone-800">
                        <strong className="font-bold text-brand">
                          Impacto direto:
                        </strong>{' '}
                        {quota.impactSummary}
                      </p>
                    </div>

                    <p className="text-xs leading-relaxed text-stone-600">
                      {quota.description}
                    </p>

                    {/* Barra de progresso da meta de cotas */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-stone-700 tabular-nums">
                          {quota.sponsoredQuotas} de {quota.totalQuotas} cotas
                          apadrinhadas ({progressPercent}%)
                        </span>
                        <span className="font-bold text-brand tabular-nums">
                          {remaining === 0
                            ? 'Meta batida!'
                            : `Faltam ${remaining}`}
                        </span>
                      </div>

                      <div
                        role="progressbar"
                        aria-label={`Progresso da cota ${quota.title}`}
                        aria-valuenow={quota.sponsoredQuotas}
                        aria-valuemin={0}
                        aria-valuemax={quota.totalQuotas}
                        className="h-2 w-full overflow-hidden rounded-full bg-stone-100"
                      >
                        <div
                          className="h-full rounded-full bg-brand transition-all"
                          style={{ width: `${progressPercent}%` }}
                        />
                      </div>
                    </div>

                    {/* Últimos padrinhos desta cota */}
                    {quota.sponsors?.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 border-t border-stone-200/80 pt-2.5 text-[11px] text-stone-500">
                        <Users
                          className="h-3.5 w-3.5 shrink-0 text-brand"
                          aria-hidden="true"
                        />
                        <span>Padrinhos recentes:</span>
                        {quota.sponsors.slice(0, 2).map((sp) => (
                          <span
                            key={sp.id}
                            className="rounded-full border border-stone-200 bg-stone-50 px-2 py-0.5 font-semibold text-stone-700 tabular-nums"
                          >
                            {sp.name} ({sp.quantity}x)
                          </span>
                        ))}
                      </div>
                    )}

                    <button
                      type="button"
                      disabled={remaining === 0}
                      onClick={() => handleOpenSponsorModal(quota)}
                      className={`flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold shadow-2xs transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                        remaining === 0
                          ? 'bg-stone-100 text-stone-500 cursor-not-allowed'
                          : 'bg-brand text-white hover:bg-brand-hover active:scale-[0.99] cursor-pointer'
                      }`}
                    >
                      <Heart className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>
                        {remaining === 0
                          ? 'Meta concluída (100% apadrinhada)'
                          : `Apadrinhar esta cota (${formatBrlCurrency(quota.quotaValue)})`}
                      </span>
                      {remaining > 0 && (
                        <ArrowRight
                          className="h-4 w-4 shrink-0"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  </article>
                )
              })}
            </div>
          </section>

          {/* Atalho para ver a prestação de contas das cotas */}
          {onOpenAccountability && (
            <section aria-label="Transparência das cotas">
              <button
                type="button"
                onClick={onOpenAccountability}
                className="flex w-full items-center justify-center gap-2 rounded-2xl border border-brand-border bg-brand-soft px-4 py-3.5 text-xs font-bold text-brand shadow-2xs transition-colors hover:bg-stone-100 active:scale-[0.99] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              >
                <FileCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Ver prestação de contas e notas fiscais do mês</span>
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </button>
            </section>
          )}
        </main>
      </div>

      {/* Modal: Apadrinhar Cota (Escolha de quantidade + frequência + QR Code Pix com valor exato) */}
      <Dialog.Root
        open={Boolean(selectedQuota)}
        onOpenChange={(open) => {
          if (!open) setSelectedQuota(null)
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-stone-950/50 backdrop-blur-[2px]" />
          <Dialog.Content className="fixed top-1/2 left-1/2 z-50 max-h-[92dvh] w-[calc(100%-24px)] max-w-sm -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl bg-white p-5 shadow-xl ring-1 ring-stone-200">
            {selectedQuota && (
              <>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
                      <Gift className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <Dialog.Title className="text-base font-bold text-stone-900">
                        {sponsorSuccess
                          ? 'Apadrinhamento Registrado!'
                          : 'Apadrinhar Cota'}
                      </Dialog.Title>
                      <Dialog.Description className="text-xs text-stone-500">
                        {selectedQuota.title}
                      </Dialog.Description>
                    </div>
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

                {!sponsorSuccess ? (
                  <form
                    onSubmit={handleConfirmSponsorship}
                    className="mt-4 space-y-3.5"
                    noValidate
                  >
                    {/* Mensagem 100% direto para ração e remédios */}
                    <div className="rounded-xl border border-brand-border bg-brand-soft p-3 text-xs font-semibold leading-relaxed text-brand">
                      100% da sua cota vai direto para ração, vacinas e
                      castração. Sem intermediários, sem taxas bancárias!
                    </div>

                    {/* Quantidade de cotas */}
                    <div className="space-y-1.5">
                      <span className="block text-xs font-semibold text-stone-700">
                        Quantas cotas deseja apadrinhar?
                      </span>
                      <div
                        role="group"
                        aria-label="Quantidade de cotas"
                        className="grid grid-cols-4 gap-1.5"
                      >
                        {[1, 2, 3, 5].map((q) => {
                          const maxAvail = Math.max(
                            0,
                            (selectedQuota.totalQuotas ?? 0) -
                              (selectedQuota.sponsoredQuotas ?? 0),
                          )
                          const isDisabled = q > maxAvail
                          const isSelected = quantity === q
                          return (
                            <button
                              key={q}
                              type="button"
                              disabled={isDisabled}
                              aria-pressed={isSelected}
                              onClick={() => {
                                setQuantity(q)
                                setSponsorError('')
                              }}
                              className={`rounded-xl border py-2 text-center transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                                isDisabled
                                  ? 'border-stone-200 bg-stone-50 text-stone-400 opacity-50 cursor-not-allowed'
                                  : isSelected
                                    ? 'border-brand bg-brand text-white shadow-2xs cursor-pointer'
                                    : 'border-stone-200 bg-stone-50 text-stone-700 hover:bg-stone-100 cursor-pointer'
                              }`}
                            >
                              <span className="block text-xs font-extrabold tabular-nums">
                                {q} {q === 1 ? 'cota' : 'cotas'}
                              </span>
                              <span
                                className={`block text-[10px] tabular-nums ${
                                  isSelected ? 'text-white/90' : 'text-stone-500'
                                }`}
                              >
                                {formatBrlCurrency(
                                  selectedQuota.quotaValue * q,
                                )}
                              </span>
                            </button>
                          )
                        })}
                      </div>
                    </div>

                    {/* Modalidade: Cota única vs Padrinho mensal */}
                    <div className="space-y-1.5">
                      <span className="block text-xs font-semibold text-stone-700">
                        Modalidade de apoio
                      </span>
                      <div
                        role="group"
                        aria-label="Modalidade de apadrinhamento"
                        className="grid grid-cols-2 gap-1.5"
                      >
                        {SPONSORSHIP_FREQUENCY_OPTIONS.map((opt) => {
                          const isSelected = frequency === opt.id
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              aria-pressed={isSelected}
                              onClick={() => {
                                setFrequency(opt.id)
                                setSponsorError('')
                              }}
                              className={`rounded-xl border p-2.5 text-left transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                                isSelected
                                  ? 'border-brand-border bg-brand-soft text-brand shadow-2xs'
                                  : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
                              }`}
                            >
                              <span className="block text-xs font-bold">
                                {opt.label}
                              </span>
                              <span className="mt-0.5 block text-[10px] leading-snug text-stone-500">
                                {opt.helper}
                              </span>
                            </button>
                          )
                        })}
                      </div>
                    </div>

                    {/* Dados do padrinho */}
                    <div className="space-y-1.5">
                      <label
                        htmlFor="sponsor-name"
                        className="block text-xs font-semibold text-stone-700"
                      >
                        Seu nome (ou como quer aparecer como padrinho)
                      </label>
                      <input
                        id="sponsor-name"
                        type="text"
                        required
                        value={sponsorName}
                        onChange={(e) => {
                          setSponsorName(e.target.value)
                          setSponsorError('')
                        }}
                        placeholder="Ex: Fernanda Oliveira"
                        className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-brand focus:outline-none"
                      />
                    </div>

                    <WhatsAppInput
                      id="sponsor-whatsapp"
                      label={
                        frequency === 'mensal'
                          ? 'WhatsApp (para lembrete mensal e comprovantes)'
                          : 'WhatsApp (opcional, para receber foto do lote)'
                      }
                      ddi={sponsorDdi}
                      onDdiChange={setSponsorDdi}
                      phone={sponsorPhone}
                      onPhoneChange={(nextPhone) => {
                        setSponsorPhone(nextPhone)
                        setSponsorError('')
                      }}
                      required={frequency === 'mensal'}
                    />

                    {/* QR Code Pix da Cota com valor exato codificado */}
                    <div className="space-y-2.5 rounded-2xl border border-stone-200/90 bg-stone-50/70 p-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-stone-800">
                          <QrCode
                            className="h-3.5 w-3.5 text-brand"
                            aria-hidden="true"
                          />
                          <span>Pix da Cota ({quantity}x)</span>
                        </span>
                        <span className="rounded-full border border-brand-border bg-brand-soft px-2.5 py-0.5 text-xs font-extrabold text-brand tabular-nums">
                          {formatBrlCurrency(selectedTotalAmount)}
                        </span>
                      </div>

                      <div className="flex flex-col items-center">
                        <div className="my-1 rounded-xl border border-stone-200 bg-white p-2 shadow-2xs">
                          <DynamicPixQrSvg
                            payload={selectedPixBrCode}
                            beneficiary={selectedPixInfo.beneficiaryDisplay}
                            className="h-36 w-36"
                          />
                        </div>

                        <div className="mt-2 flex w-full flex-col gap-1.5">
                          <button
                            type="button"
                            onClick={handleCopyPixBrCode}
                            className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 shadow-2xs transition-colors hover:bg-stone-100 cursor-pointer"
                          >
                            {copiedBrCode ? (
                              <>
                                <Check
                                  className="h-3.5 w-3.5 text-brand"
                                  aria-hidden="true"
                                />
                                <span className="text-brand">
                                  Pix Copia e Cola copiado!
                                </span>
                              </>
                            ) : (
                              <>
                                <Copy
                                  className="h-3.5 w-3.5 text-brand"
                                  aria-hidden="true"
                                />
                                <span>
                                  Copiar Pix Copia e Cola (
                                  {formatBrlCurrency(selectedTotalAmount)})
                                </span>
                              </>
                            )}
                          </button>

                          <div className="flex items-center justify-between gap-2 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-[11px]">
                            <span className="min-w-0 flex-1 break-all font-mono font-semibold text-stone-700">
                              Chave Pix: {selectedPixInfo.pixKeyDisplay}
                            </span>
                            <button
                              type="button"
                              onClick={handleCopyPixKey}
                              className="inline-flex shrink-0 items-center gap-1 font-bold text-brand hover:underline cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                            >
                              {copiedPixKey ? (
                                <>
                                  <Check
                                    className="h-3 w-3"
                                    aria-hidden="true"
                                  />
                                  <span>Copiado</span>
                                </>
                              ) : (
                                <>
                                  <Copy
                                    className="h-3 w-3"
                                    aria-hidden="true"
                                  />
                                  <span>Copiar chave</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>

                    {sponsorError && (
                      <div
                        role="alert"
                        className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
                      >
                        {sponsorError}
                      </div>
                    )}

                    <div className="flex justify-end gap-2 pt-1">
                      <Dialog.Close asChild>
                        <button
                          type="button"
                          className="rounded-xl bg-stone-100 px-3.5 py-2.5 text-xs font-semibold text-stone-800 hover:bg-stone-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                        >
                          Cancelar
                        </button>
                      </Dialog.Close>

                      <button
                        type="submit"
                        disabled={isSponsorSubmitting}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-brand px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-brand-hover disabled:opacity-60 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                      >
                        <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                        <span>
                          {isSponsorSubmitting
                            ? 'Confirmando...'
                            : 'Já fiz o Pix · Confirmar cota'}
                        </span>
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="mt-4 space-y-4">
                    <div className="space-y-2 rounded-xl border border-brand-border bg-brand-soft p-4 text-xs text-stone-800">
                      <div className="flex items-center gap-2 text-sm font-bold text-brand">
                        <CheckCircle2
                          className="h-5 w-5 shrink-0"
                          aria-hidden="true"
                        />
                        <span>Muito obrigado por apadrinhar!</span>
                      </div>
                      <p className="leading-relaxed">
                        <strong>{sponsorName}</strong>, seu apadrinhamento de{' '}
                        <strong>
                          {quantity} {quantity === 1 ? 'cota' : 'cotas'} (
                          {formatBrlCurrency(selectedTotalAmount)})
                        </strong>{' '}
                        em <strong>{selectedQuota.title}</strong> já atualizou a
                        meta da campanha!
                      </p>
                    </div>

                    {onOpenAccountability && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedQuota(null)
                          onOpenAccountability()
                        }}
                        className="flex w-full items-center justify-center gap-2 rounded-xl border border-brand-border bg-brand-soft px-4 py-2.5 text-xs font-bold text-brand hover:bg-stone-100 cursor-pointer"
                      >
                        <FileCheck className="h-4 w-4" aria-hidden="true" />
                        <span>Ver prestação de contas do mês</span>
                      </button>
                    )}

                    <Dialog.Close asChild>
                      <button
                        type="button"
                        className="w-full rounded-xl bg-brand px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-brand-hover cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                      >
                        Concluir
                      </button>
                    </Dialog.Close>
                  </div>
                )}
              </>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* Modal: Criar nova campanha de cota (Equipe) */}
      <Dialog.Root open={createOpen} onOpenChange={setCreateOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-stone-950/50 backdrop-blur-[2px]" />
          <Dialog.Content className="fixed top-1/2 left-1/2 z-50 max-h-[92dvh] w-[calc(100%-24px)] max-w-sm -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl bg-white p-5 shadow-xl ring-1 ring-stone-200">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
                  <Plus className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <Dialog.Title className="text-base font-bold text-stone-900">
                    {editingQuotaId
                      ? 'Editar Campanha de Cota'
                      : 'Nova Cota de Apadrinhamento'}
                  </Dialog.Title>
                  <Dialog.Description className="text-xs text-stone-500">
                    {editingQuotaId
                      ? 'Atualize os dados, valor ou meta desta campanha'
                      : 'Crie uma meta de ração, vacina ou campanha'}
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

            <form
              onSubmit={handleCreateQuotaSubmit}
              className="mt-4 space-y-3.5"
              noValidate
            >
              {/* Nome da Cota: Sugestões padrão + Campo livre para criar qualquer nome */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="new-quota-title"
                    className="block text-xs font-semibold text-stone-700"
                  >
                    Nome da cota (escolha um padrão ou digite o seu)
                  </label>
                </div>

                {/* Pílulas de nomes padrão para preenchimento rápido */}
                <div
                  role="group"
                  aria-label="Sugestões de nomes padrão de cota"
                  className="flex flex-wrap gap-1.5"
                >
                  {QUOTA_TITLE_SUGGESTIONS.map((preset) => {
                    const isSelected = newTitle === preset.title
                    return (
                      <button
                        key={preset.title}
                        type="button"
                        onClick={() => handleSelectPresetTitle(preset)}
                        className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                          isSelected
                            ? 'border-brand bg-brand text-white'
                            : 'border-stone-200 bg-stone-50 text-stone-700 hover:bg-stone-100'
                        }`}
                      >
                        {preset.title}
                      </button>
                    )
                  })}
                </div>

                <input
                  id="new-quota-title"
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => {
                    setNewTitle(e.target.value)
                    setCreateError('')
                  }}
                  placeholder="Ou digite um nome personalizado (ex: Cirurgia do Thor)..."
                  className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-brand focus:outline-none"
                />
              </div>

              {/* Categoria: Padrões + Botão para criar categoria personalizada */}
              <div className="space-y-2">
                <span className="block text-xs font-semibold text-stone-700">
                  Categoria da cota (padrão ou personalizada)
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  {SPONSORSHIP_CATEGORIES.filter((c) => c.id !== 'todas').map(
                    (cat) => {
                      const active = newCategoryKey === cat.id
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => {
                            setNewCategoryKey(cat.id)
                            setCreateError('')
                          }}
                          className={`rounded-xl border px-2.5 py-2 text-center text-[11px] font-semibold cursor-pointer ${
                            active
                              ? 'border-brand bg-brand text-white'
                              : 'border-stone-200 bg-stone-50 text-stone-700 hover:bg-stone-100'
                          }`}
                        >
                          {cat.label}
                        </button>
                      )
                    },
                  )}

                  <button
                    type="button"
                    aria-pressed={newCategoryKey === 'personalizada'}
                    onClick={() => {
                      setNewCategoryKey('personalizada')
                      setCreateError('')
                    }}
                    className={`inline-flex items-center justify-center gap-1 rounded-xl border px-2.5 py-2 text-center text-[11px] font-semibold cursor-pointer ${
                      newCategoryKey === 'personalizada'
                        ? 'border-brand bg-brand text-white'
                        : 'border-dashed border-stone-300 bg-white text-brand hover:bg-brand-soft/40'
                    }`}
                  >
                    <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Criar outro nome</span>
                  </button>
                </div>

                {newCategoryKey === 'personalizada' && (
                  <div className="pt-1">
                    <label
                      htmlFor="custom-category-label"
                      className="sr-only"
                    >
                      Nome da nova categoria personalizada
                    </label>
                    <input
                      id="custom-category-label"
                      type="text"
                      required
                      value={customCategoryLabel}
                      onChange={(e) => {
                        setCustomCategoryLabel(e.target.value)
                        setCreateError('')
                      }}
                      placeholder="Digite o nome da categoria (ex: Internação e UTI, Abrigo, Transporte...)"
                      className="w-full rounded-xl border border-brand bg-brand-soft/30 px-3.5 py-2 text-xs font-semibold text-stone-900 placeholder:font-normal placeholder:text-stone-400 focus:border-brand focus:bg-white focus:outline-none"
                    />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1.5">
                  <label
                    htmlFor="new-quota-value"
                    className="block text-xs font-semibold text-stone-700"
                  >
                    Valor de 1 cota (R$)
                  </label>
                  <input
                    id="new-quota-value"
                    type="number"
                    min="5"
                    step="5"
                    required
                    value={newQuotaValue}
                    onChange={(e) => setNewQuotaValue(e.target.value)}
                    className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 tabular-nums focus:border-brand focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="new-quota-total"
                    className="block text-xs font-semibold text-stone-700"
                  >
                    Meta de cotas
                  </label>
                  <input
                    id="new-quota-total"
                    type="number"
                    min="1"
                    max="200"
                    required
                    value={newTotalQuotas}
                    onChange={(e) => setNewTotalQuotas(e.target.value)}
                    className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 tabular-nums focus:border-brand focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="new-quota-impact"
                  className="block text-xs font-semibold text-stone-700"
                >
                  Impacto direto de cada cota
                </label>
                <input
                  id="new-quota-impact"
                  type="text"
                  required
                  value={newImpact}
                  onChange={(e) => {
                    setNewImpact(e.target.value)
                    setCreateError('')
                  }}
                  placeholder="Ex: Alimenta 5 filhotes resgatados por 2 semanas"
                  className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-brand focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="new-quota-desc"
                  className="block text-xs font-semibold text-stone-700"
                >
                  Descrição detalhada (opcional)
                </label>
                <textarea
                  id="new-quota-desc"
                  rows={2}
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  placeholder="Detalhes sobre a destinação da cota..."
                  className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-xs text-stone-900 placeholder:text-stone-400 focus:border-brand focus:outline-none"
                />
              </div>

              {createError && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
                >
                  {createError}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-1">
                <Dialog.Close asChild>
                  <button
                    type="button"
                    className="rounded-xl bg-stone-100 px-3.5 py-2.5 text-xs font-semibold text-stone-800 hover:bg-stone-200 cursor-pointer"
                  >
                    Cancelar
                  </button>
                </Dialog.Close>
                <button
                  type="submit"
                  disabled={isQuotaSubmitting}
                  className="rounded-xl bg-brand px-4 py-2.5 text-xs font-bold text-white hover:bg-brand-hover disabled:opacity-60 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                >
                  {isQuotaSubmitting
                    ? 'Salvando...'
                    : editingQuotaId
                      ? 'Salvar alterações'
                      : 'Publicar cota'}
                </button>
              </div>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      <ConfirmDialog
        open={Boolean(confirmDeleteQuota)}
        onOpenChange={(open) => {
          if (!open) setConfirmDeleteQuota(null)
        }}
        title={`Excluir campanha "${confirmDeleteQuota?.title}"?`}
        description="Esta campanha de apadrinhamento será removida permanentemente do banco de dados."
        onConfirm={() => {
          if (confirmDeleteQuota) onDeleteQuota?.(confirmDeleteQuota.id)
        }}
      />
    </div>
  )
}
