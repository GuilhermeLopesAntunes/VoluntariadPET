import { useState } from 'react'
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Home,
  MapPin,
  Sparkles,
} from 'lucide-react'
import {
  FOSTER_TAG_OPTIONS,
  createEntityId,
} from '../data/fosterHomesData'
import { DEFAULT_BRANDING_CONFIG } from '../data/brandingData'
import { DEFAULT_DDI } from '../data/staffLoginData'
import { BrandLogoIcon } from './BrandLogoIcon'
import { WhatsAppInput } from './WhatsAppInput'

const CAPACITY_QUICK_OPTIONS = ['1', '2', '3', '4']

export function BecomeFosterHomePage({
  onBack,
  onRegisterFosterHome,
  onOpenFosterHomesList,
  branding = DEFAULT_BRANDING_CONFIG,
}) {
  const [volunteerName, setVolunteerName] = useState('')
  const [homeTitle, setHomeTitle] = useState('')
  const [neighborhood, setNeighborhood] = useState('')
  const [ddi, setDdi] = useState(DEFAULT_DDI)
  const [phone, setPhone] = useState('')
  const [capacity, setCapacity] = useState('2')
  const [selectedTags, setSelectedTags] = useState([
    'Cachorros',
    'Porte pequeno',
  ])
  const [notes, setNotes] = useState('')
  const [acceptedCommitment, setAcceptedCommitment] = useState(true)
  const [formError, setFormError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [registeredHome, setRegisteredHome] = useState(null)

  function toggleTag(tagLabel) {
    setSelectedTags((prev) =>
      prev.includes(tagLabel)
        ? prev.filter((item) => item !== tagLabel)
        : [...prev, tagLabel],
    )
    setFormError('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (isSubmitting) return

    const cleanPersonName = volunteerName.trim()
    const cleanNeighborhood = neighborhood.trim()
    const capacityNum = Number.parseInt(capacity, 10)
    const phoneDigits = phone.replace(/\D/g, '')
    const ddiDigits = ddi.replace(/\D/g, '')

    if (!cleanPersonName) {
      setFormError('Informe seu nome completo para o registro do Lar Temporário.')
      return
    }

    if (!cleanNeighborhood) {
      setFormError('Informe o seu bairro para localizarmos o Lar Temporário.')
      return
    }

    if ((ddi === '+55' && phoneDigits.length < 10) || phoneDigits.length < 8) {
      setFormError('Informe um número de WhatsApp válido com DDD.')
      return
    }

    if (!Number.isFinite(capacityNum) || capacityNum < 1 || capacityNum > 20) {
      setFormError('Informe uma capacidade entre 1 e 20 vagas disponíveis.')
      return
    }

    if (selectedTags.length === 0) {
      setFormError(
        'Selecione pelo menos um perfil de animal que você pode acolher.',
      )
      return
    }

    if (!acceptedCommitment) {
      setFormError(
        'Confirme o termo de compromisso de Lar Temporário para concluir.',
      )
      return
    }

    const resolvedHomeName =
      homeTitle.trim() || `Lar de ${cleanPersonName}`

    const tags = FOSTER_TAG_OPTIONS.filter((option) =>
      selectedTags.includes(option.label),
    )

    const newFosterHome = {
      id: createEntityId('lar'),
      name: resolvedHomeName,
      volunteerName: cleanPersonName,
      neighborhood: cleanNeighborhood,
      occupied: 0,
      capacity: capacityNum,
      isSpecial: tags.some((tag) => tag.special),
      tags,
      phoneDisplay: ddi === '+55' ? phone : `${ddi} ${phone}`,
      whatsappNumber: `${ddiDigits}${phoneDigits}`,
      notes: notes.trim(),
      allocatedAnimals: [],
    }

    setIsSubmitting(true)
    setFormError('')
    try {
      await onRegisterFosterHome?.(newFosterHome)
      setRegisteredHome(newFosterHome)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (err) {
      setFormError(
        err?.message ||
          'Não foi possível salvar seu cadastro de Lar Temporário. Tente novamente.',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  function handleRegisterAnother() {
    setVolunteerName('')
    setHomeTitle('')
    setNeighborhood('')
    setDdi(DEFAULT_DDI)
    setPhone('')
    setCapacity('2')
    setSelectedTags(['Cachorros', 'Porte pequeno'])
    setNotes('')
    setAcceptedCommitment(true)
    setFormError('')
    setRegisteredHome(null)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div className="mx-auto flow-root min-h-dvh max-w-md">
      <div className="mx-[16px] my-[24px] pb-10 space-y-6">
        {/* Header da tela de Ser Lar Temporário */}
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
                Rede de Lares Temporários (LT)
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
          {/* Banner explicativo */}
          <section
            aria-labelledby="become-foster-heading"
            className="space-y-3 rounded-2xl border border-stone-200/90 bg-white p-4 shadow-2xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-border bg-brand-soft px-2.5 py-1 text-[11px] font-semibold text-brand">
                <Home className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Acolhimento temporário</span>
              </span>
            </div>

            <div className="space-y-1">
              <h1
                id="become-foster-heading"
                className="text-[1.5rem] leading-[1.15] font-extrabold tracking-tight text-stone-900"
              >
                Ser Lar Temporário
              </h1>
              <p className="text-xs leading-relaxed text-stone-600">
                Ofereça um cantinho seguro na sua casa para um animal resgatado
                até a adoção. Seu cadastro entra direto nos registros da ONG
                para acionamento quando precisarmos de vaga.
              </p>
            </div>
          </section>

          {/* TELA DE CONFIRMAÇÃO APÓS CADASTRO DO LT */}
          {registeredHome ? (
            <section
              aria-label="Lar Temporário registrado com sucesso"
              className="space-y-4 rounded-2xl border border-stone-200/90 bg-white p-4 shadow-2xs"
            >
              <div className="space-y-2 rounded-xl border border-brand-border bg-brand-soft p-4 text-xs text-stone-800">
                <div className="flex items-center gap-2 text-sm font-bold text-brand">
                  <CheckCircle2
                    className="h-5 w-5 shrink-0"
                    aria-hidden="true"
                  />
                  <span>Lar Temporário salvo nos registros da ONG!</span>
                </div>
                <p className="leading-relaxed">
                  Muito obrigado, <strong>{registeredHome.volunteerName}</strong>!
                  O <strong>{registeredHome.name}</strong> já está ativo na
                  listagem de Lares Temporários da equipe com{' '}
                  <strong>
                    {registeredHome.capacity}{' '}
                    {registeredHome.capacity === 1
                      ? 'vaga livre'
                      : 'vagas livres'}
                  </strong>
                  .
                </p>
              </div>

              {/* Resumo do registro que aparece na lista de LTs */}
              <div className="space-y-2.5 rounded-xl border border-stone-200 bg-stone-50 p-3.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-stone-900">
                    {registeredHome.name}
                  </span>
                  <span className="rounded-full border border-brand-border bg-brand-soft px-2.5 py-0.5 text-[11px] font-semibold text-brand tabular-nums">
                    {registeredHome.capacity}{' '}
                    {registeredHome.capacity === 1
                      ? 'vaga livre'
                      : 'vagas livres'}
                  </span>
                </div>

                <p className="inline-flex items-center gap-1 text-stone-600">
                  <MapPin
                    className="h-3.5 w-3.5 shrink-0 text-brand"
                    aria-hidden="true"
                  />
                  <span>
                    {registeredHome.neighborhood} · WhatsApp{' '}
                    {registeredHome.phoneDisplay}
                  </span>
                </p>

                <div className="flex flex-wrap gap-1.5 pt-1">
                  {registeredHome.tags.map((tag) => (
                    <span
                      key={tag.label}
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                        tag.special
                          ? 'border-amber-200 bg-amber-50 text-amber-800'
                          : 'border-stone-200 bg-white text-stone-700'
                      }`}
                    >
                      {tag.label}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-2 pt-1">
                {onOpenFosterHomesList && (
                  <button
                    type="button"
                    onClick={onOpenFosterHomesList}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3 text-sm font-semibold text-white shadow-2xs transition-colors hover:bg-brand-hover cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                  >
                    <Home className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Ver meu cadastro nos registros de LT</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={onBack}
                  className="w-full rounded-xl bg-stone-100 px-4 py-2.5 text-sm font-semibold text-stone-800 transition-colors hover:bg-stone-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                >
                  Voltar ao início
                </button>

                <button
                  type="button"
                  onClick={handleRegisterAnother}
                  className="w-full rounded-xl px-4 py-2 text-xs font-semibold text-stone-600 hover:bg-stone-100 cursor-pointer"
                >
                  Cadastrar outro Lar Temporário
                </button>
              </div>
            </section>
          ) : (
            /* FORMULÁRIO DE CADASTRO DO LAR TEMPORÁRIO */
            <section
              aria-labelledby="foster-form-title"
              className="space-y-4 rounded-2xl border border-stone-200/90 bg-white p-4 shadow-2xs"
            >
              <div className="space-y-1">
                <h2
                  id="foster-form-title"
                  className="text-base font-bold tracking-tight text-stone-900"
                >
                  Ficha de disponibilidade do seu lar
                </h2>
                <p className="text-xs text-stone-500">
                  Preencha seus dados e quais perfis de animais sua casa pode
                  receber.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
                <div className="space-y-1.5">
                  <label
                    htmlFor="foster-volunteer-name"
                    className="block text-xs font-semibold text-stone-700"
                  >
                    Seu nome completo
                  </label>
                  <input
                    id="foster-volunteer-name"
                    type="text"
                    required
                    value={volunteerName}
                    onChange={(e) => {
                      setVolunteerName(e.target.value)
                      setFormError('')
                    }}
                    placeholder="Ex: Juliana Rocha"
                    className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-brand focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="foster-home-title"
                      className="block text-xs font-semibold text-stone-700"
                    >
                      Nome do LT (opcional)
                    </label>
                    <input
                      id="foster-home-title"
                      type="text"
                      value={homeTitle}
                      onChange={(e) => setHomeTitle(e.target.value)}
                      placeholder={
                        volunteerName.trim()
                          ? `Lar de ${volunteerName.trim().split(' ')[0]}`
                          : 'Ex: Lar da Juliana'
                      }
                      className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-brand focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="foster-neighborhood"
                      className="block text-xs font-semibold text-stone-700"
                    >
                      Bairro
                    </label>
                    <input
                      id="foster-neighborhood"
                      type="text"
                      required
                      value={neighborhood}
                      onChange={(e) => {
                        setNeighborhood(e.target.value)
                        setFormError('')
                      }}
                      placeholder="Ex: Ibituruna"
                      className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-brand focus:outline-none"
                    />
                  </div>
                </div>

                <WhatsAppInput
                  id="foster-whatsapp"
                  label="WhatsApp para acionamento"
                  ddi={ddi}
                  onDdiChange={setDdi}
                  phone={phone}
                  onPhoneChange={(nextPhone) => {
                    setPhone(nextPhone)
                    setFormError('')
                  }}
                />

                {/* Quantidade de vagas oferecidas */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="foster-capacity"
                    className="block text-xs font-semibold text-stone-700"
                  >
                    Quantas vagas você pode oferecer?
                  </label>
                  <div className="flex items-center gap-2">
                    <div
                      role="group"
                      aria-label="Sugestões de capacidade"
                      className="grid flex-1 grid-cols-4 gap-1.5"
                    >
                      {CAPACITY_QUICK_OPTIONS.map((opt) => {
                        const isSelected = capacity === opt
                        return (
                          <button
                            key={opt}
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() => {
                              setCapacity(opt)
                              setFormError('')
                            }}
                            className={`rounded-xl border py-2 text-center text-xs font-bold tabular-nums transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                              isSelected
                                ? 'border-brand bg-brand text-white shadow-2xs'
                                : 'border-stone-200 bg-stone-50 text-stone-700 hover:bg-stone-100'
                            }`}
                          >
                            {opt} {opt === '1' ? 'vaga' : 'vagas'}
                          </button>
                        )
                      })}
                    </div>

                    <input
                      id="foster-capacity"
                      type="number"
                      min="1"
                      max="20"
                      required
                      value={capacity}
                      onChange={(e) => {
                        setCapacity(e.target.value)
                        setFormError('')
                      }}
                      className="w-16 rounded-xl border border-stone-300 bg-white px-2.5 py-2 text-center text-sm font-bold text-stone-900 tabular-nums focus:border-brand focus:outline-none"
                    />
                  </div>
                </div>

                {/* Tags de perfil de animais aceitos */}
                <div className="space-y-1.5">
                  <span className="block text-xs font-semibold text-stone-700">
                    Quais perfis de animais você pode acolher?
                  </span>
                  <p className="text-[11px] text-stone-500">
                    Toque nas opções abaixo (as tags laranjas indicam suporte a
                    cuidados especiais).
                  </p>
                  <div
                    role="group"
                    aria-label="Perfis de animais aceitos"
                    className="flex flex-wrap gap-1.5 pt-1"
                  >
                    {FOSTER_TAG_OPTIONS.map((tag) => {
                      const isSelected = selectedTags.includes(tag.label)
                      return (
                        <button
                          key={tag.label}
                          type="button"
                          aria-pressed={isSelected}
                          onClick={() => toggleTag(tag.label)}
                          className={`inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                            isSelected
                              ? tag.special
                                ? 'border-amber-400 bg-amber-100 text-amber-900 shadow-2xs'
                                : 'border-brand bg-brand text-white shadow-2xs'
                              : tag.special
                                ? 'border-amber-200 bg-amber-50/60 text-amber-800 hover:bg-amber-50'
                                : 'border-stone-200 bg-stone-50 text-stone-700 hover:bg-stone-100'
                          }`}
                        >
                          {isSelected && (
                            <Check
                              className="h-3 w-3 shrink-0"
                              aria-hidden="true"
                            />
                          )}
                          <span>{tag.label}</span>
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Observações opcionais sobre o espaço */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="foster-notes"
                    className="block text-xs font-semibold text-stone-700"
                  >
                    Estrutura do seu lar (opcional)
                  </label>
                  <textarea
                    id="foster-notes"
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Ex: Apartamento telado, sem outros pets, disponível para pós-operatório..."
                    className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-xs text-stone-900 placeholder:text-stone-400 focus:border-brand focus:outline-none"
                  />
                </div>

                {/* Compromisso de cuidado */}
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={acceptedCommitment}
                  onClick={() => {
                    setAcceptedCommitment((prev) => !prev)
                    setFormError('')
                  }}
                  className="flex w-full items-start gap-2.5 rounded-xl border border-brand-border bg-brand-soft/60 p-3 text-left text-xs text-stone-800 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                >
                  <span
                    className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-md border ${
                      acceptedCommitment
                        ? 'border-brand bg-brand text-white'
                        : 'border-stone-300 bg-white'
                    }`}
                    aria-hidden="true"
                  >
                    {acceptedCommitment && (
                      <Check className="h-3 w-3" aria-hidden="true" />
                    )}
                  </span>
                  <span className="leading-snug">
                    <strong className="font-bold text-brand">
                      Compromisso de Lar Temporário:
                    </strong>{' '}
                    Oferecerei abrigo seguro e cuidado responsável enquanto a
                    ONG conduz a divulgação e a busca pela adoção definitiva.
                  </span>
                </button>

                {formError && (
                  <div
                    role="alert"
                    className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
                  >
                    {formError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-brand px-4 py-3.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-brand-hover active:scale-[0.99] disabled:opacity-60 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                >
                  <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    {isSubmitting
                      ? 'Salvando cadastro...'
                      : 'Cadastrar meu Lar Temporário'}
                  </span>
                </button>
              </form>
            </section>
          )}
        </main>
      </div>
    </div>
  )
}
