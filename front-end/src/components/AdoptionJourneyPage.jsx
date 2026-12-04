import { useState } from 'react'
import { Dialog } from 'radix-ui'
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  ExternalLink,
  HeartHandshake,
  HelpCircle,
  LifeBuoy,
  MessageCircle,
  Send,
  ShieldCheck,
  Sparkles,
  TriangleAlert,
  X,
} from 'lucide-react'
import {
  ADOPTION_FAQ_ITEMS,
  ADOPTION_JOURNEY_PHASES,
  PET_CHECKIN_HIGHLIGHTS,
  PET_CHECKIN_MILESTONES,
  PET_CHECKIN_STATUS_OPTIONS,
  PRE_RETURN_CRISIS_GUIDES,
  buildPreReturnSosWhatsAppUrl,
} from '../data/adoptionJourneyData'
import { compressImageFile } from '../utils/imageCompressor'
import { BrandLogoIcon } from './BrandLogoIcon'

export function AdoptionJourneyPage({
  onBack,
  initialPetName = '',
  onSubmitPetCheckIn,
  onTriggerRealSos,
  branding,
}) {
  const [activePhaseId, setActivePhaseId] = useState(
    ADOPTION_JOURNEY_PHASES[0].id,
  )
  const [completedTasks, setCompletedTasks] = useState({})

  // Modal: Dúvidas Frequentes (FAQ)
  const [faqOpen, setFaqOpen] = useState(false)
  const [expandedFaqId, setExpandedFaqId] = useState(ADOPTION_FAQ_ITEMS[0].id)

  // Modal / Fluxo: Pré-Socorro Automatizado -> SOS Real
  const [sosModalOpen, setSosModalOpen] = useState(false)
  // 'select-crisis' | 'automated-guidance' | 'real-sos-form' | 'real-sos-sent'
  const [sosStep, setSosStep] = useState('select-crisis')
  const [selectedCrisis, setSelectedCrisis] = useState(
    PRE_RETURN_CRISIS_GUIDES[0],
  )
  const [triedAutomatedTips, setTriedAutomatedTips] = useState(false)

  // Dados para acionamento do SOS real
  const [sosPetName, setSosPetName] = useState(initialPetName || '')
  const [sosTutorName, setSosTutorName] = useState('')
  const [sosTutorPhone, setSosTutorPhone] = useState('')
  const [sosAdoptionDay, setSosAdoptionDay] = useState('3')
  const [sosNotes, setSosNotes] = useState('')
  const [sosError, setSosError] = useState('')
  const [isSosSubmitting, setIsSosSubmitting] = useState(false)

  // Modal e Estados do Pet Check-in Periódico
  const [checkInOpen, setCheckInOpen] = useState(false)
  const [checkInPetName, setCheckInPetName] = useState(initialPetName || '')
  const [checkInTutorName, setCheckInTutorName] = useState('')
  const [checkInDay, setCheckInDay] = useState(PET_CHECKIN_MILESTONES[2].day)
  const [checkInStatusId, setCheckInStatusId] = useState(
    PET_CHECKIN_STATUS_OPTIONS[0].id,
  )
  const [checkInHighlights, setCheckInHighlights] = useState([
    PET_CHECKIN_HIGHLIGHTS[0],
    PET_CHECKIN_HIGHLIGHTS[2],
  ])
  const [checkInPhoto, setCheckInPhoto] = useState(null)
  const [checkInNote, setCheckInNote] = useState('')
  const [checkInError, setCheckInError] = useState('')
  const [checkInSuccess, setCheckInSuccess] = useState(false)
  const [isCheckInSubmitting, setIsCheckInSubmitting] = useState(false)

  const activePhase =
    ADOPTION_JOURNEY_PHASES.find((phase) => phase.id === activePhaseId) ??
    ADOPTION_JOURNEY_PHASES[0]

  function toggleTask(taskId) {
    setCompletedTasks((prev) => ({
      ...prev,
      [taskId]: !prev[taskId],
    }))
  }

  function handleOpenPreReturnHelp() {
    setSosStep('select-crisis')
    setSelectedCrisis(PRE_RETURN_CRISIS_GUIDES[0])
    setTriedAutomatedTips(false)
    setSosError('')
    setSosModalOpen(true)
  }

  function handleChooseCrisis(crisis) {
    setSelectedCrisis(crisis)
    setTriedAutomatedTips(false)
    setSosStep('automated-guidance')
  }

  function handleEscalateToRealSos() {
    setSosError('')
    setSosStep('real-sos-form')
  }

  async function handleSendRealSos(event) {
    event.preventDefault()
    if (isSosSubmitting) return
    const cleanPet = sosPetName.trim()
    const cleanTutor = sosTutorName.trim()
    const cleanPhone = sosTutorPhone.trim()

    if (!cleanPet) {
      setSosError('Informe o nome do pet adotado para identificarmos a ficha.')
      return
    }
    if (!cleanTutor) {
      setSosError('Informe o seu nome para que nossa equipe chame você.')
      return
    }
    if (cleanPhone.replace(/\D/g, '').length < 10) {
      setSosError('Informe um WhatsApp válido com DDD para contato imediato.')
      return
    }

    setIsSosSubmitting(true)
    setSosError('')
    try {
      await onTriggerRealSos?.({
        petName: cleanPet,
        tutorName: cleanTutor,
        phoneDisplay: cleanPhone,
        adoptionDay: Number(sosAdoptionDay) || 3,
        crisisCategory: selectedCrisis?.badge || 'SOS Pré-Devolução',
        triedAutomatedGuidance: Boolean(triedAutomatedTips),
        reason: `${selectedCrisis.title}${sosNotes.trim() ? ` — ${sosNotes.trim()}` : ''}`,
      })
      setSosStep('real-sos-sent')
    } catch (err) {
      setSosError(
        err?.message ||
          'Não foi possível registrar o alerta SOS. Tente novamente ou chame pelo WhatsApp.',
      )
    } finally {
      setIsSosSubmitting(false)
    }
  }

  function handleOpenPetCheckInModal(defaultDay = 15) {
    setCheckInPetName((prev) => prev || initialPetName || '')
    setCheckInDay(defaultDay)
    setCheckInError('')
    setCheckInSuccess(false)
    setCheckInOpen(true)
  }

  async function handleCheckInPhotoChange(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    try {
      const compressed = await compressImageFile(file, {
        maxDimension: 1200,
        maxBytes: 200 * 1024,
      })
      if (compressed) {
        setCheckInPhoto(compressed)
        setCheckInError('')
      }
    } catch (err) {
      setCheckInError(
        err?.message || 'Não foi possível processar a foto do check-in.',
      )
    }
  }

  function toggleCheckInHighlight(item) {
    setCheckInHighlights((prev) =>
      prev.includes(item)
        ? prev.filter((entry) => entry !== item)
        : [...prev, item],
    )
  }

  async function handlePetCheckInSubmit(event) {
    event.preventDefault()
    if (isCheckInSubmitting) return
    const cleanPet = checkInPetName.trim()
    const cleanTutor = checkInTutorName.trim()

    if (!cleanPet) {
      setCheckInError('Informe o nome do pet adotado.')
      return
    }

    if (!cleanTutor) {
      setCheckInError('Informe o seu nome para registrar o Pet Check-in.')
      return
    }

    const selectedStatus =
      PET_CHECKIN_STATUS_OPTIONS.find((opt) => opt.id === checkInStatusId) ??
      PET_CHECKIN_STATUS_OPTIONS[0]

    const highlightsSummary =
      checkInHighlights.length > 0
        ? `Destaques: ${checkInHighlights.join(', ')}.`
        : ''

    const finalNote = [
      checkInNote.trim() || selectedStatus.defaultNote,
      highlightsSummary,
    ]
      .filter(Boolean)
      .join(' ')

    const newCheckRecord = {
      id: `check-${Date.now()}`,
      petName: cleanPet,
      tutorName: cleanTutor,
      adoptionDay: Number(checkInDay) || 15,
      statusBadge: selectedStatus.badge,
      isAttention: !selectedStatus.isPositive,
      highlights: [...checkInHighlights],
      photo: checkInPhoto,
      note: finalNote,
      sentAt: 'Agora mesmo',
    }

    setIsCheckInSubmitting(true)
    setCheckInError('')
    try {
      await onSubmitPetCheckIn?.(newCheckRecord)
      setCheckInSuccess(true)
    } catch (err) {
      setCheckInError(
        err?.message ||
          'Não foi possível enviar o Pet Check-in. Tente novamente.',
      )
    } finally {
      setIsCheckInSubmitting(false)
    }
  }

  const phaseCompletedCount = activePhase.checklist.filter((item) =>
    Boolean(completedTasks[item.id]),
  ).length

  return (
    <div className="mx-auto flow-root min-h-dvh max-w-md">
      <div className="mx-[16px] my-[24px] pb-10 space-y-6">
        {/* Header da tela de Jornada de Adoção */}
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
                {branding?.ongName || 'VoluntariadPET'}
              </p>
              <p className="text-[11px] font-medium text-stone-500">
                Guia e acolhimento pós-adoção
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
          {/* Título e boas-vindas ao adotante */}
          <section
            aria-labelledby="adoption-journey-heading"
            className="space-y-3 rounded-2xl border border-stone-200/90 bg-white p-4 shadow-2xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-border bg-brand-soft px-2.5 py-1 text-[11px] font-semibold text-brand">
                <HeartHandshake className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Primeiros 15 dias no novo lar</span>
              </span>

              {initialPetName && (
                <span className="rounded-full border border-stone-200 bg-stone-50 px-2.5 py-0.5 text-[11px] font-bold text-stone-800">
                  Pet: {initialPetName}
                </span>
              )}
            </div>

            <div className="space-y-1">
              <h1
                id="adoption-journey-heading"
                className="text-[1.5rem] leading-[1.15] font-extrabold tracking-tight text-stone-900"
              >
                Jornada de Adaptação
              </h1>
              <p className="text-xs leading-relaxed text-stone-600">
                Saiba exatamente o que fazer em cada fase para que a chegada do
                seu novo companheiro seja tranquila, segura e cheia de afeto.
              </p>
            </div>
          </section>

          {/* Seletor das 3 Fases: Dia 1 ao 3 | Dia 4 ao 7 | Dia 8 a 15 */}
          <section
            aria-labelledby="journey-phases-title"
            className="space-y-3.5"
          >
            <div className="flex items-center justify-between gap-2">
              <h2
                id="journey-phases-title"
                className="text-base font-bold tracking-tight text-stone-900"
              >
                Passo a passo por período
              </h2>
              <span className="text-xs font-medium text-stone-500 tabular-nums">
                Toque no período
              </span>
            </div>

            <div
              role="tablist"
              aria-label="Fases da jornada de adoção"
              className="grid grid-cols-3 gap-2"
            >
              {ADOPTION_JOURNEY_PHASES.map((phase) => {
                const isSelected = phase.id === activePhase.id
                return (
                  <button
                    key={phase.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setActivePhaseId(phase.id)}
                    className={`flex flex-col items-center justify-center gap-1 rounded-2xl border px-2.5 py-3 text-center transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                      isSelected
                        ? 'border-brand bg-brand text-white shadow-xs'
                        : 'border-stone-200/90 bg-white text-stone-700 hover:border-stone-300 hover:bg-stone-50'
                    }`}
                  >
                    <Calendar
                      className={`h-4 w-4 ${isSelected ? 'text-white' : 'text-brand'}`}
                      aria-hidden="true"
                    />
                    <span className="text-xs font-extrabold tabular-nums">
                      {phase.rangeBadge}
                    </span>
                  </button>
                )
              })}
            </div>

            {/* Card detalhado da fase ativa */}
            <article className="space-y-4 rounded-2xl border border-stone-200/90 bg-white p-4 shadow-2xs">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-border bg-brand-soft px-2.5 py-0.5 text-[11px] font-bold text-brand tabular-nums">
                    {activePhase.rangeBadge}
                  </span>
                  <h3 className="text-base font-extrabold text-stone-900">
                    {activePhase.title}
                  </h3>
                </div>

                <span className="shrink-0 rounded-full border border-stone-200 bg-stone-50 px-2.5 py-1 text-[11px] font-semibold text-stone-700 tabular-nums">
                  {phaseCompletedCount}/{activePhase.checklist.length} concluídos
                </span>
              </div>

              <p className="text-xs leading-relaxed text-stone-600">
                {activePhase.subtitle}
              </p>

              {/* Regra de ouro da fase */}
              <div className="flex items-start gap-2 rounded-xl border border-brand-border bg-brand-soft p-3 text-xs">
                <Sparkles
                  className="mt-0.5 h-4 w-4 shrink-0 text-brand"
                  aria-hidden="true"
                />
                <p className="leading-snug text-stone-800">
                  <strong className="font-bold text-brand">
                    Dica de ouro ({activePhase.rangeBadge}):
                  </strong>{' '}
                  {activePhase.goldenRule}
                </p>
              </div>

              {/* Checklist interativo do que fazer */}
              <div className="space-y-2.5">
                <p className="text-xs font-bold tracking-wide text-stone-700 uppercase">
                  O que fazer neste período:
                </p>

                <ul className="space-y-2.5">
                  {activePhase.checklist.map((item) => {
                    const isChecked = Boolean(completedTasks[item.id])
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          role="checkbox"
                          aria-checked={isChecked}
                          onClick={() => toggleTask(item.id)}
                          className={`flex w-full items-start gap-3 rounded-xl border p-3 text-left transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                            isChecked
                              ? 'border-brand-border bg-brand-soft/60'
                              : 'border-stone-200/90 bg-stone-50/60 hover:border-stone-300 hover:bg-stone-50'
                          }`}
                        >
                          <span
                            className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                              isChecked
                                ? 'border-brand bg-brand text-white'
                                : 'border-stone-300 bg-white'
                            }`}
                            aria-hidden="true"
                          >
                            {isChecked && (
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                          </span>

                          <span className="min-w-0 flex-1 space-y-1">
                            <span
                              className={`block text-xs font-bold leading-snug ${
                                isChecked
                                  ? 'text-brand'
                                  : 'text-stone-900'
                              }`}
                            >
                              {item.task}
                            </span>
                            <span className="block text-xs leading-relaxed text-stone-600">
                              {item.detail}
                            </span>
                          </span>
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </div>
            </article>
          </section>

          {/* Botão: Fazer Pet Check-in Pós-Adoção */}
          <section aria-label="Pet Check-in Pós-Adoção">
            <button
              type="button"
              onClick={() =>
                handleOpenPetCheckInModal(
                  activePhase.id === 'days-1-3'
                    ? 3
                    : activePhase.id === 'days-4-7'
                      ? 7
                      : 15,
                )
              }
              className="group flex w-full items-center justify-between gap-3.5 rounded-2xl border border-stone-200/90 bg-white p-4 text-left shadow-2xs transition-all hover:border-stone-300 hover:bg-stone-50/70 active:scale-[0.99] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              <div className="flex min-w-0 flex-1 items-center gap-3.5">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
                  <ClipboardCheck className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <span className="block text-[0.95rem] font-bold leading-snug text-stone-900">
                    Fazer Pet Check-in
                  </span>
                  <span className="mt-0.5 block text-xs leading-snug text-stone-500">
                    Envie notícias, foto e como está a adaptação no novo lar
                  </span>
                </div>
              </div>

              <ArrowRight
                className="h-5 w-5 shrink-0 text-stone-400 transition-transform group-hover:translate-x-0.5 group-hover:text-brand"
                aria-hidden="true"
              />
            </button>
          </section>

          {/* Botão para consultar Dúvidas Frequentes do processo */}
          <section aria-label="Dúvidas frequentes da adaptação">
            <button
              type="button"
              onClick={() => setFaqOpen(true)}
              className="group flex w-full items-center justify-between gap-3.5 rounded-2xl border border-stone-200/90 bg-white p-4 text-left shadow-2xs transition-all hover:border-stone-300 hover:bg-stone-50/70 active:scale-[0.99] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              <div className="flex items-center gap-3.5 min-w-0 flex-1">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
                  <HelpCircle className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <span className="block text-[0.95rem] font-bold leading-snug text-stone-900">
                    Consultar dúvidas frequentes
                  </span>
                  <span className="mt-0.5 block text-xs leading-snug text-stone-500">
                    Choro noturno, apetite, xixi no lugar certo, banho e Regra 3-3-3
                  </span>
                </div>
              </div>

              <ArrowRight
                className="h-5 w-5 shrink-0 text-stone-400 transition-transform group-hover:translate-x-0.5 group-hover:text-brand"
                aria-hidden="true"
              />
            </button>
          </section>

          {/* Card e Botão de Socorro Pré-Devolução com a mensagem solicitada */}
          <section
            aria-labelledby="pre-return-sos-heading"
            className="space-y-3.5 rounded-2xl border border-amber-200 bg-amber-50 p-4 shadow-xs"
          >
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-600 text-white shadow-2xs">
                <LifeBuoy className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="space-y-1">
                <span className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-white px-2.5 py-0.5 text-[10px] font-extrabold tracking-wide text-red-700 uppercase">
                  Apoio imediato ao adotante
                </span>
                <h2
                  id="pre-return-sos-heading"
                  className="text-sm font-extrabold leading-snug text-stone-900"
                >
                  PENSANDO EM DEVOLVER? NÃO FAÇA ISSO SOZINHO!
                </h2>
              </div>
            </div>

            <p className="text-xs font-medium leading-relaxed text-stone-800">
              Quase toda crise de adaptação se resolve com 1 ou 2 orientações
              simples. Chame nossa equipe agora.
            </p>

            <button
              type="button"
              onClick={handleOpenPreReturnHelp}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition-all hover:bg-red-700 active:scale-[0.99] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
            >
              <TriangleAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Acionar socorro pré-devolução</span>
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </button>
          </section>
        </main>
      </div>

      {/* Modal: Consultar Dúvidas Frequentes (FAQ da Adaptação) */}
      <Dialog.Root open={faqOpen} onOpenChange={setFaqOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-stone-950/50 backdrop-blur-[2px]" />
          <Dialog.Content className="fixed top-1/2 left-1/2 z-50 max-h-[90dvh] w-[calc(100%-24px)] max-w-sm -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl bg-white p-5 shadow-xl ring-1 ring-stone-200">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
                  <HelpCircle className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <Dialog.Title className="text-base font-bold text-stone-900">
                    Dúvidas Frequentes
                  </Dialog.Title>
                  <Dialog.Description className="text-xs text-stone-500">
                    Respostas práticas para os primeiros 15 dias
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

            <div className="mt-4 space-y-2.5">
              {ADOPTION_FAQ_ITEMS.map((faq) => {
                const isOpen = expandedFaqId === faq.id
                return (
                  <div
                    key={faq.id}
                    className="overflow-hidden rounded-xl border border-stone-200/90 bg-stone-50/60"
                  >
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() =>
                        setExpandedFaqId(isOpen ? '' : faq.id)
                      }
                      className="flex w-full items-center justify-between gap-3 p-3.5 text-left text-xs font-bold text-stone-900 transition-colors hover:bg-stone-100/80 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                    >
                      <span className="leading-snug">{faq.question}</span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-brand transition-transform ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>

                    {isOpen && (
                      <div className="border-t border-stone-200/80 bg-white p-3.5 text-xs leading-relaxed text-stone-600">
                        {faq.answer}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>

            <div className="mt-5 flex justify-end">
              <Dialog.Close asChild>
                <button
                  type="button"
                  className="rounded-xl bg-stone-100 px-4 py-2 text-sm font-semibold text-stone-800 hover:bg-stone-200 cursor-pointer"
                >
                  Fechar dúvidas
                </button>
              </Dialog.Close>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* Modal: Enviar Pet Check-in Pós-Adoção */}
      <Dialog.Root open={checkInOpen} onOpenChange={setCheckInOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-stone-950/50 backdrop-blur-[2px]" />
          <Dialog.Content className="fixed top-1/2 left-1/2 z-50 max-h-[92dvh] w-[calc(100%-24px)] max-w-sm -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl bg-white p-5 shadow-xl ring-1 ring-stone-200">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
                  <ClipboardCheck className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <Dialog.Title className="text-base font-bold text-stone-900">
                    {checkInSuccess
                      ? 'Pet Check-in Enviado!'
                      : 'Realizar Pet Check-in'}
                  </Dialog.Title>
                  <Dialog.Description className="text-xs text-stone-500">
                    {checkInSuccess
                      ? 'Acompanhamento registrado no painel pós-adoção'
                      : 'Conte para nossa equipe como o pet está no novo lar'}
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

            {!checkInSuccess ? (
              <form
                onSubmit={handlePetCheckInSubmit}
                className="mt-4 space-y-3.5"
                noValidate
              >
                {/* Seleção do marco de dias da adoção */}
                <div className="space-y-1.5">
                  <span className="block text-xs font-semibold text-stone-700">
                    Período da adoção
                  </span>
                  <div
                    role="group"
                    aria-label="Marco de dias da adoção"
                    className="grid grid-cols-4 gap-1.5"
                  >
                    {PET_CHECKIN_MILESTONES.map((milestone) => {
                      const isActive = Number(checkInDay) === milestone.day
                      return (
                        <button
                          key={milestone.id}
                          type="button"
                          aria-pressed={isActive}
                          onClick={() => setCheckInDay(milestone.day)}
                          className={`rounded-xl border px-2 py-2 text-center transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                            isActive
                              ? 'border-brand bg-brand text-white shadow-2xs'
                              : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
                          }`}
                        >
                          <span className="block text-xs font-extrabold tabular-nums">
                            {milestone.label}
                          </span>
                          <span
                            className={`block text-[10px] ${
                              isActive ? 'text-white/90' : 'text-stone-500'
                            }`}
                          >
                            {milestone.subtitle}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Nome do pet e Nome do tutor */}
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="checkin-pet-name"
                      className="block text-xs font-semibold text-stone-700"
                    >
                      Nome do pet
                    </label>
                    <input
                      id="checkin-pet-name"
                      type="text"
                      required
                      value={checkInPetName}
                      onChange={(e) => {
                        setCheckInPetName(e.target.value)
                        setCheckInError('')
                      }}
                      placeholder="Ex: Pipoca"
                      className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-brand focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="checkin-tutor-name"
                      className="block text-xs font-semibold text-stone-700"
                    >
                      Seu nome
                    </label>
                    <input
                      id="checkin-tutor-name"
                      type="text"
                      required
                      value={checkInTutorName}
                      onChange={(e) => {
                        setCheckInTutorName(e.target.value)
                        setCheckInError('')
                      }}
                      placeholder="Ex: Camila Ferreira"
                      className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-brand focus:outline-none"
                    />
                  </div>
                </div>

                {/* Como está a adaptação? */}
                <div className="space-y-1.5">
                  <span className="block text-xs font-semibold text-stone-700">
                    Como está a adaptação hoje?
                  </span>
                  <div
                    role="group"
                    aria-label="Status da adaptação"
                    className="space-y-1.5"
                  >
                    {PET_CHECKIN_STATUS_OPTIONS.map((option) => {
                      const isActive = checkInStatusId === option.id
                      return (
                        <button
                          key={option.id}
                          type="button"
                          aria-pressed={isActive}
                          onClick={() => setCheckInStatusId(option.id)}
                          className={`flex w-full items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                            isActive
                              ? option.isPositive
                                ? 'border-brand-border bg-brand-soft text-brand shadow-2xs'
                                : 'border-amber-300 bg-amber-50 text-amber-900 shadow-2xs'
                              : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
                          }`}
                        >
                          <span
                            className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                              isActive
                                ? option.isPositive
                                  ? 'border-brand bg-brand text-white'
                                  : 'border-amber-700 bg-amber-700 text-white'
                                : 'border-stone-300 bg-white'
                            }`}
                            aria-hidden="true"
                          >
                            {isActive && (
                              <Check
                                className="h-2.5 w-2.5"
                                aria-hidden="true"
                              />
                            )}
                          </span>
                          <span>{option.label}</span>
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Checklist rápido de bem-estar */}
                <div className="space-y-1.5">
                  <span className="block text-xs font-semibold text-stone-700">
                    O que já está indo bem? (toque para marcar)
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {PET_CHECKIN_HIGHLIGHTS.map((item) => {
                      const isSelected = checkInHighlights.includes(item)
                      return (
                        <button
                          key={item}
                          type="button"
                          aria-pressed={isSelected}
                          onClick={() => toggleCheckInHighlight(item)}
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                            isSelected
                              ? 'border-brand-border bg-brand-soft text-brand'
                              : 'border-stone-200 bg-stone-50 text-stone-600 hover:bg-stone-100'
                          }`}
                        >
                          {isSelected && (
                            <Check className="h-3 w-3 shrink-0" aria-hidden="true" />
                          )}
                          <span>{item}</span>
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Foto opcional do pet no novo lar */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="checkin-photo-input"
                    className="block text-xs font-semibold text-stone-700"
                  >
                    Foto do pet no novo lar (opcional)
                  </label>
                  <div className="flex items-center gap-3">
                    {checkInPhoto ? (
                      <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-stone-200 bg-stone-100">
                        <img
                          src={checkInPhoto}
                          alt="Prévia da foto do Pet Check-in"
                          className="h-full w-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => setCheckInPhoto(null)}
                          aria-label="Remover foto"
                          className="absolute top-0.5 right-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-stone-900/75 text-white cursor-pointer"
                        >
                          <X className="h-3 w-3" aria-hidden="true" />
                        </button>
                      </div>
                    ) : (
                      <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-dashed border-stone-300 bg-stone-50 text-stone-400">
                        <Camera className="h-5 w-5" aria-hidden="true" />
                      </span>
                    )}

                    <label
                      htmlFor="checkin-photo-input"
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 px-3 py-2.5 text-xs font-semibold text-stone-700 transition-colors hover:bg-stone-100 cursor-pointer"
                    >
                      <Camera className="h-4 w-4 text-brand" aria-hidden="true" />
                      <span>
                        {checkInPhoto ? 'Trocar foto' : 'Anexar foto do pet'}
                      </span>
                    </label>
                    <input
                      id="checkin-photo-input"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleCheckInPhotoChange}
                      className="sr-only"
                    />
                  </div>
                </div>

                {/* Relato livre */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="checkin-note"
                    className="block text-xs font-semibold text-stone-700"
                  >
                    Como ele está se comportando? (relato rápido)
                  </label>
                  <textarea
                    id="checkin-note"
                    rows={2}
                    value={checkInNote}
                    onChange={(e) => setCheckInNote(e.target.value)}
                    placeholder="Conte como estão os passeios, sonecas ou alguma dúvida..."
                    className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900 placeholder:text-stone-400 focus:border-brand focus:outline-none"
                  />
                </div>

                {checkInError && (
                  <div
                    role="alert"
                    className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
                  >
                    {checkInError}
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
                    disabled={isCheckInSubmitting}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-brand-hover disabled:opacity-60 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                  >
                    <Send className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {isCheckInSubmitting
                        ? 'Enviando...'
                        : 'Enviar Pet Check-in'}
                    </span>
                  </button>
                </div>
              </form>
            ) : (
              <div className="mt-4 space-y-4">
                <div className="space-y-2 rounded-xl border border-brand-border bg-brand-soft p-4 text-xs text-stone-800">
                  <div className="flex items-center gap-2 text-sm font-bold text-brand">
                    <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
                    <span>
                      Check-in do Dia {checkInDay} de {checkInPetName} recebido!
                    </span>
                  </div>
                  <p className="leading-relaxed">
                    Obrigado pelo cuidado e carinho,{' '}
                    <strong>{checkInTutorName}</strong>! Nossa equipe de
                    pós-adoção já recebeu sua atualização no painel da ONG.
                  </p>
                </div>

                {checkInStatusId === 'atencao' && (
                  <div className="space-y-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                    <p className="font-bold">
                      Notamos que você marcou dificuldade na adaptação:
                    </p>
                    <p className="leading-relaxed">
                      Se precisar de ajuda imediata, você também pode abrir
                      nosso Pré-Socorro Automatizado ou falar direto com a
                      equipe.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setCheckInOpen(false)
                        handleOpenPreReturnHelp()
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-red-700 cursor-pointer"
                    >
                      <LifeBuoy className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Abrir pré-socorro agora</span>
                    </button>
                  </div>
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
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* Modal: Fluxo em 2 níveis -> 1) Pré-Socorro Automatizado -> 2) Chamar o SOS Real */}
      <Dialog.Root open={sosModalOpen} onOpenChange={setSosModalOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-stone-950/50 backdrop-blur-[2px]" />
          <Dialog.Content className="fixed top-1/2 left-1/2 z-50 max-h-[92dvh] w-[calc(100%-24px)] max-w-sm -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl bg-white p-5 shadow-xl ring-1 ring-stone-200">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <span
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                    sosStep === 'real-sos-form' || sosStep === 'real-sos-sent'
                      ? 'bg-red-50 text-red-600'
                      : 'bg-brand-soft text-brand'
                  }`}
                >
                  {sosStep === 'real-sos-form' ||
                  sosStep === 'real-sos-sent' ? (
                    <TriangleAlert className="h-5 w-5" aria-hidden="true" />
                  ) : (
                    <LifeBuoy className="h-5 w-5" aria-hidden="true" />
                  )}
                </span>
                <div>
                  <Dialog.Title className="text-base font-bold text-stone-900">
                    {sosStep === 'select-crisis' &&
                      'Pré-Socorro Automatizado'}
                    {sosStep === 'automated-guidance' &&
                      'Orientação Imediata (1 e 2)'}
                    {sosStep === 'real-sos-form' &&
                      'Acionar SOS da Equipe'}
                    {sosStep === 'real-sos-sent' &&
                      'SOS Enviado para a Equipe!'}
                  </Dialog.Title>
                  <Dialog.Description className="text-xs text-stone-500">
                    {sosStep === 'select-crisis' &&
                      'Passo 1 de 2 · Qual dificuldade está acontecendo hoje?'}
                    {sosStep === 'automated-guidance' &&
                      'Teste estas 2 ações práticas antes de desistir'}
                    {sosStep === 'real-sos-form' &&
                      'Passo 2 de 2 · Fale agora com um voluntário experiente'}
                    {sosStep === 'real-sos-sent' &&
                      'Nossa equipe de pós-adoção já recebeu seu alerta'}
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

            {/* ETAPA 1 DO SOCORRO: Escolher o motivo da crise para receber o pré-socorro */}
            {sosStep === 'select-crisis' && (
              <div className="mt-4 space-y-3.5">
                <div className="rounded-xl border border-brand-border bg-brand-soft p-3 text-xs leading-relaxed text-stone-800">
                  <strong className="font-bold text-brand">
                    Respire fundo, você não está sozinho:
                  </strong>{' '}
                  Selecione abaixo o que está acontecendo para ver o protocolo
                  rápido de resolução imediata.
                </div>

                <div className="space-y-2">
                  {PRE_RETURN_CRISIS_GUIDES.map((crisis) => (
                    <button
                      key={crisis.id}
                      type="button"
                      onClick={() => handleChooseCrisis(crisis)}
                      className="group flex w-full items-center justify-between gap-3 rounded-xl border border-stone-200/90 bg-stone-50/70 p-3 text-left transition-all hover:border-brand-border hover:bg-brand-soft/50 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                    >
                      <div className="space-y-0.5 min-w-0 flex-1">
                        <span className="inline-block rounded-full border border-stone-200 bg-white px-2 py-0.5 text-[10px] font-bold text-brand">
                          {crisis.badge}
                        </span>
                        <p className="text-xs font-bold leading-snug text-stone-900">
                          {crisis.title}
                        </p>
                      </div>
                      <ArrowRight
                        className="h-4 w-4 shrink-0 text-stone-400 transition-transform group-hover:translate-x-0.5 group-hover:text-brand"
                        aria-hidden="true"
                      />
                    </button>
                  ))}
                </div>

                <div className="border-t border-stone-200/80 pt-3">
                  <button
                    type="button"
                    onClick={handleEscalateToRealSos}
                    className="w-full rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-bold text-red-700 transition-colors hover:bg-red-100 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
                  >
                    É uma emergência grave · Pular para o SOS humano agora
                  </button>
                </div>
              </div>
            )}

            {/* ETAPA 2 DO SOCORRO: Pré-socorro automatizado com 2 orientações práticas */}
            {sosStep === 'automated-guidance' && selectedCrisis && (
              <div className="mt-4 space-y-3.5">
                <div className="space-y-1.5 rounded-xl border border-stone-200 bg-stone-50 p-3 text-xs">
                  <span className="inline-block rounded-full border border-brand-border bg-brand-soft px-2 py-0.5 text-[10px] font-bold text-brand">
                    {selectedCrisis.badge}
                  </span>
                  <p className="font-bold text-stone-900">
                    {selectedCrisis.title}
                  </p>
                  <p className="leading-relaxed text-stone-600">
                    <strong className="text-stone-800">Por que acontece:</strong>{' '}
                    {selectedCrisis.whyItHappens}
                  </p>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-bold text-stone-800">
                    Aplique estas 2 orientações simples hoje:
                  </p>
                  <ol className="space-y-2">
                    {selectedCrisis.immediateActions.map((action, index) => (
                      <li
                        key={action}
                        className="flex items-start gap-2.5 rounded-xl border border-brand-border bg-brand-soft/60 p-3 text-xs leading-relaxed text-stone-800"
                      >
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand text-[11px] font-extrabold text-white tabular-nums">
                          {index + 1}
                        </span>
                        <span>{action}</span>
                      </li>
                    ))}
                  </ol>
                </div>

                <div className="flex items-start gap-2 rounded-xl border border-stone-200 bg-stone-50 p-2.5 text-[11px] text-stone-600">
                  <ShieldCheck
                    className="mt-0.5 h-4 w-4 shrink-0 text-brand"
                    aria-hidden="true"
                  />
                  <span>{selectedCrisis.expectedResult}</span>
                </div>

                {/* Confirmação se resolveu ou se precisa chamar o SOS mesmo */}
                <div className="space-y-2 pt-1">
                  <Dialog.Close asChild>
                    <button
                      type="button"
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-brand-hover cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                    >
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      <span>Vou testar essas 2 orientações primeiro!</span>
                    </button>
                  </Dialog.Close>

                  <button
                    type="button"
                    onClick={() => {
                      setTriedAutomatedTips(true)
                      handleEscalateToRealSos()
                    }}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-bold text-red-700 transition-colors hover:bg-red-100 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
                  >
                    <TriangleAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Já tentei / Não funcionou · Chamar o SOS mesmo</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSosStep('select-crisis')}
                    className="w-full rounded-xl bg-stone-100 px-3 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-200 cursor-pointer"
                  >
                    Ver outro motivo de dificuldade
                  </button>
                </div>
              </div>
            )}

            {/* ETAPA 3 DO SOCORRO: Caso o pré-socorro não funcione, chamar o SOS real da equipe */}
            {sosStep === 'real-sos-form' && (
              <form
                onSubmit={handleSendRealSos}
                className="mt-4 space-y-3.5"
                noValidate
              >
                <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs leading-relaxed text-red-800">
                  <strong className="font-bold">
                    SOS Pré-Devolução Prioritário:
                  </strong>{' '}
                  {triedAutomatedTips
                    ? 'Como o pré-socorro automatizado não resolveu, nossa equipe humana vai assumir seu caso agora.'
                    : 'Preencha abaixo para acionar imediatamente a equipe de acolhimento pós-adoção.'}
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div className="col-span-2 space-y-1.5">
                    <label
                      htmlFor="sos-pet-name"
                      className="block text-xs font-semibold text-stone-700"
                    >
                      Nome do pet
                    </label>
                    <input
                      id="sos-pet-name"
                      type="text"
                      required
                      value={sosPetName}
                      onChange={(e) => {
                        setSosPetName(e.target.value)
                        setSosError('')
                      }}
                      placeholder="Ex: Pipoca"
                      className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-brand focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="sos-adoption-day"
                      className="block text-xs font-semibold text-stone-700"
                    >
                      Dia atual
                    </label>
                    <input
                      id="sos-adoption-day"
                      type="number"
                      min="1"
                      max="365"
                      value={sosAdoptionDay}
                      onChange={(e) => setSosAdoptionDay(e.target.value)}
                      className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 tabular-nums focus:border-brand focus:outline-none"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="sos-tutor-name"
                    className="block text-xs font-semibold text-stone-700"
                  >
                    Seu nome
                  </label>
                  <input
                    id="sos-tutor-name"
                    type="text"
                    required
                    value={sosTutorName}
                    onChange={(e) => {
                      setSosTutorName(e.target.value)
                      setSosError('')
                    }}
                    placeholder="Ex: Mariana Souza"
                    className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-brand focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="sos-tutor-phone"
                    className="block text-xs font-semibold text-stone-700"
                  >
                    Seu WhatsApp com DDD
                  </label>
                  <input
                    id="sos-tutor-phone"
                    type="tel"
                    required
                    value={sosTutorPhone}
                    onChange={(e) => {
                      setSosTutorPhone(e.target.value)
                      setSosError('')
                    }}
                    placeholder="(38) 99999-0000"
                    className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 tabular-nums placeholder:text-stone-400 focus:border-brand focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="sos-notes"
                    className="block text-xs font-semibold text-stone-700"
                  >
                    Conte rapidamente o que está acontecendo
                  </label>
                  <textarea
                    id="sos-notes"
                    rows={2}
                    value={sosNotes}
                    onChange={(e) => setSosNotes(e.target.value)}
                    placeholder={`Motivo: ${selectedCrisis?.title ?? 'Crise de adaptação'}`}
                    className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900 placeholder:text-stone-400 focus:border-brand focus:outline-none"
                  />
                </div>

                {sosError && (
                  <div
                    role="alert"
                    className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
                  >
                    {sosError}
                  </div>
                )}

                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setSosStep('automated-guidance')}
                    className="rounded-xl bg-stone-100 px-3.5 py-2.5 text-xs font-semibold text-stone-800 hover:bg-stone-200 cursor-pointer"
                  >
                    Voltar
                  </button>
                  <button
                    type="submit"
                    disabled={isSosSubmitting}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-red-600 px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-red-700 disabled:opacity-60 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
                  >
                    <TriangleAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>
                      {isSosSubmitting
                        ? 'Enviando SOS...'
                        : 'Disparar SOS para a equipe'}
                    </span>
                  </button>
                </div>
              </form>
            )}

            {/* ETAPA 4 DO SOCORRO: Confirmação do SOS enviado + Link direto para WhatsApp da equipe */}
            {sosStep === 'real-sos-sent' && (
              <div className="mt-4 space-y-4">
                <div className="space-y-2 rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-900">
                  <div className="flex items-center gap-2 text-sm font-bold text-red-700">
                    <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
                    <span>Alerta SOS registrado com prioridade máxima!</span>
                  </div>
                  <p className="leading-relaxed">
                    Nossa equipe de comportamento e pós-adoção já recebeu o
                    alerta sobre <strong>{sosPetName}</strong> e entrará em
                    contato no WhatsApp <strong>{sosTutorPhone}</strong>.
                  </p>
                </div>

                <a
                  href={buildPreReturnSosWhatsAppUrl({
                    petName: sosPetName,
                    adoptionDay: sosAdoptionDay,
                    crisisTitle: selectedCrisis?.title,
                    tutorNote: sosNotes,
                    ongName: branding?.ongName,
                  })}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3 text-xs font-bold text-white shadow-2xs transition-colors hover:bg-brand-hover active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                >
                  <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Abrir conversa no WhatsApp da Equipe agora</span>
                  <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                </a>

                <Dialog.Close asChild>
                  <button
                    type="button"
                    className="w-full rounded-xl bg-stone-100 px-4 py-2.5 text-xs font-semibold text-stone-800 hover:bg-stone-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                  >
                    Concluir e voltar à jornada
                  </button>
                </Dialog.Close>
              </div>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  )
}
