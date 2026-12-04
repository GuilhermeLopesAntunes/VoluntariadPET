import { useState } from 'react'
import { Dialog } from 'radix-ui'
import {
  ArrowLeft,
  KeyRound,
  MessageCircle,
  UserPlus,
  X,
} from 'lucide-react'
import { DEFAULT_DDI } from '../data/staffLoginData'
import { DEFAULT_BRANDING_CONFIG } from '../data/brandingData'
import { api } from '../services/api'
import { BrandLogoIcon } from './BrandLogoIcon'
import { HelpActionItem } from './HelpActionItem'
import { PinInput } from './PinInput'
import { WhatsAppInput } from './WhatsAppInput'

const EMPTY_PIN = ['', '', '', '']

export function StaffLoginPage({
  onBack,
  onLoginSuccess,
  branding = DEFAULT_BRANDING_CONFIG,
}) {
  const [ddi, setDdi] = useState(DEFAULT_DDI)
  const [phone, setPhone] = useState('')
  const [pin, setPin] = useState(EMPTY_PIN)
  const [errorMessage, setErrorMessage] = useState('')
  const [isLoggingIn, setIsLoggingIn] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  const [activeDialog, setActiveDialog] = useState(null)
  const [dialogDdi, setDialogDdi] = useState(DEFAULT_DDI)
  const [dialogPhone, setDialogPhone] = useState('')
  const [dialogName, setDialogName] = useState('')
  const [dialogRole, setDialogRole] = useState('Voluntário(a) · Equipe')
  const [newPin, setNewPin] = useState(EMPTY_PIN)
  const [confirmPin, setConfirmPin] = useState(EMPTY_PIN)
  const [dialogError, setDialogError] = useState('')
  const [dialogSuccess, setDialogSuccess] = useState(false)
  const [isDialogSubmitting, setIsDialogSubmitting] = useState(false)

  function isValidPhone(formattedPhone, selectedDdi) {
    const digits = formattedPhone.replace(/\D/g, '')
    return selectedDdi === '+55' ? digits.length >= 10 : digits.length >= 8
  }

  async function handleLoginSubmit(event) {
    event.preventDefault()
    if (isLoggingIn) return
    const pinCode = pin.join('')

    if (!isValidPhone(phone, ddi)) {
      setSubmitted(false)
      setErrorMessage('Informe um número de WhatsApp válido com DDD.')
      return
    }

    if (pinCode.length < 4) {
      setSubmitted(false)
      setErrorMessage('Preencha os 4 números do seu PIN.')
      return
    }

    setErrorMessage('')
    setSubmitted(false)
    setIsLoggingIn(true)
    try {
      const resp = await api.loginStaff({ ddi, phone, pin: pinCode })
      setSubmitted(true)
      onLoginSuccess?.({
        staffId: resp.staffId,
        name: resp.name,
        roles: resp.roles,
        systemRole: resp.systemRole || 'VOLUNTEER',
        photo: resp.photoUrl,
        whatsapp: `${ddi} ${phone}`,
        token: resp.token,
      })
    } catch (err) {
      setSubmitted(false)
      setErrorMessage(
        err?.message ||
          'WhatsApp não autorizado ou PIN incorreto. Caso seja novo na equipe, solicite seu acesso abaixo.',
      )
    } finally {
      setIsLoggingIn(false)
    }
  }

  function openAuxiliaryDialog(type) {
    setDialogDdi(ddi)
    setDialogPhone(phone)
    setDialogName('')
    setDialogRole('Voluntário(a) · Equipe')
    setNewPin(EMPTY_PIN)
    setConfirmPin(EMPTY_PIN)
    setDialogError('')
    setDialogSuccess(false)
    setActiveDialog(type)
  }

  function closeAuxiliaryDialog() {
    setActiveDialog(null)
    setDialogError('')
    setDialogSuccess(false)
  }

  async function handleForgotSubmit(event) {
    event.preventDefault()
    if (isDialogSubmitting) return
    if (!isValidPhone(dialogPhone, dialogDdi)) {
      setDialogError('Informe um número de WhatsApp válido com DDD.')
      return
    }

    const pinCode = newPin.join('')
    const confirmCode = confirmPin.join('')

    if (pinCode.length < 4 || confirmCode.length < 4) {
      setDialogError('Defina e confirme o novo PIN numérico de 4 dígitos.')
      return
    }

    if (pinCode !== confirmCode) {
      setDialogError('Os PINs digitados não coincidem. Confira e tente novamente.')
      return
    }

    setIsDialogSubmitting(true)
    setDialogError('')
    try {
      await api.createAccessRequest({
        ddi: dialogDdi,
        phone: dialogPhone,
        newPin: pinCode,
        requestType: 'RECUPERACAO_PIN',
      })
      setDialogError('')
      setDialogSuccess(true)
    } catch (err) {
      setDialogError(
        err?.message ||
          'Não foi possível enviar a solicitação. Verifique a conexão e tente novamente.',
      )
    } finally {
      setIsDialogSubmitting(false)
    }
  }

  async function handleFirstAccessSubmit(event) {
    event.preventDefault()
    if (isDialogSubmitting) return
    if (!dialogName.trim()) {
      setDialogError('Informe seu nome completo para identificação pela coordenação.')
      return
    }
    if (!isValidPhone(dialogPhone, dialogDdi)) {
      setDialogError('Informe um WhatsApp válido com DDD.')
      return
    }

    const pinCode = newPin.join('')
    const confirmCode = confirmPin.join('')

    if (pinCode.length < 4 || confirmCode.length < 4) {
      setDialogError('Preencha os 4 números do PIN e a confirmação.')
      return
    }

    if (pinCode !== confirmCode) {
      setDialogError('Os PINs digitados não coincidem. Confira e tente novamente.')
      return
    }

    setIsDialogSubmitting(true)
    setDialogError('')
    try {
      await api.createAccessRequest({
        ddi: dialogDdi,
        phone: dialogPhone,
        name: dialogName.trim(),
        roles: dialogRole.trim() || 'Voluntário(a) · Equipe',
        requestType: 'PRIMEIRO_ACESSO',
        newPin: pinCode,
      })
      setDialogError('')
      setDialogSuccess(true)
    } catch (err) {
      setDialogError(err?.message || 'Não foi possível enviar a solicitação. Tente novamente.')
    } finally {
      setIsDialogSubmitting(false)
    }
  }

  return (
    <div className="mx-auto flow-root min-h-dvh max-w-md">
      <div className="mx-[16px] my-[24px] pb-8 space-y-7">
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

        <main className="space-y-6">
          <section
            aria-labelledby="staff-login-title"
            className="flex flex-col items-center text-center"
          >
            <span className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-2xl bg-brand text-white shadow-sm">
              <BrandLogoIcon
                iconName={branding?.iconName}
                customLogoUrl={branding?.customLogoUrl}
                className="h-7 w-7"
              />
            </span>

            <h1
              id="staff-login-title"
              className="mt-4 text-[1.75rem] leading-[1.15] font-extrabold tracking-tight text-stone-900"
            >
              Área da equipe
            </h1>

            <p className="mt-2 max-w-xs text-[0.95rem] leading-relaxed text-stone-600">
              <span className="font-semibold text-stone-800">
                {branding?.ongName || 'VoluntariadPET'}
              </span>
              {' · '}Entre com seu WhatsApp e um PIN de 4 números
            </p>
          </section>

          <section
            aria-label="Formulário de login da equipe"
            className="rounded-2xl border border-stone-200/90 bg-white p-5 shadow-2xs"
          >
            <form onSubmit={handleLoginSubmit} className="space-y-4" noValidate>
              <WhatsAppInput
                id="staff-whatsapp"
                ddi={ddi}
                onDdiChange={(nextDdi) => {
                  setDdi(nextDdi)
                  setSubmitted(false)
                }}
                phone={phone}
                onPhoneChange={(nextPhone) => {
                  setPhone(nextPhone)
                  setErrorMessage('')
                  setSubmitted(false)
                }}
              />

              <PinInput
                idPrefix="staff-pin"
                label="PIN de 4 números"
                value={pin}
                onChange={(nextPin) => {
                  setPin(nextPin)
                  setErrorMessage('')
                  setSubmitted(false)
                }}
              />

              {errorMessage && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
                >
                  {errorMessage}
                </div>
              )}

              {submitted && (
                <div
                  role="status"
                  className="rounded-xl border border-brand-border bg-brand-soft p-3.5 text-sm text-brand"
                >
                  Acesso autenticado para{' '}
                  <span className="font-semibold tabular-nums">
                    {ddi} {phone}
                  </span>
                  . Abrindo o painel da equipe...
                </div>
              )}

              <button
                type="submit"
                disabled={isLoggingIn}
                className="flex w-full items-center justify-center rounded-2xl bg-brand px-4 py-3.5 text-[0.95rem] font-semibold text-white shadow-sm transition-all hover:bg-brand-hover active:scale-[0.99] disabled:opacity-60 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              >
                {isLoggingIn ? 'Verificando acesso...' : 'Entrar'}
              </button>
            </form>
          </section>

          <section aria-label="Opções de acesso" className="space-y-2.5">
            <HelpActionItem
              icon={MessageCircle}
              title="Esqueci meu PIN"
              description="Receba um PIN pelo WhatsApp"
              onClick={() => openAuxiliaryDialog('forgot')}
            />

            <HelpActionItem
              icon={UserPlus}
              title="Primeiro acesso"
              description="Crie seu PIN de 4 números"
              onClick={() => openAuxiliaryDialog('first-access')}
            />
          </section>
        </main>
      </div>

      <Dialog.Root
        open={Boolean(activeDialog)}
        onOpenChange={(open) => {
          if (!open) closeAuxiliaryDialog()
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-stone-950/50 backdrop-blur-[2px]" />
          <Dialog.Content className="fixed top-1/2 left-1/2 z-50 max-h-[90dvh] w-[calc(100%-32px)] max-w-sm -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl bg-white p-6 shadow-xl ring-1 ring-stone-200">
            {activeDialog === 'forgot' && (
              <>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
                      <KeyRound className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <Dialog.Title className="text-base font-bold text-stone-900">
                        Esqueci meu PIN
                      </Dialog.Title>
                      <p className="text-xs text-stone-500">
                        Receba um PIN pelo WhatsApp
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

                <Dialog.Description className="mt-4 text-sm leading-relaxed text-stone-600">
                  Informe o WhatsApp cadastrado na equipe e defina um novo PIN de
                  4 números. A coordenação aprovará a troca no painel de membros.
                </Dialog.Description>

                {dialogSuccess ? (
                  <div className="mt-4 space-y-4">
                    <div
                      role="status"
                      className="rounded-xl border border-brand-border bg-brand-soft p-4 text-sm text-brand"
                    >
                      Solicitação de troca de PIN registrada para{' '}
                      <span className="font-semibold tabular-nums">
                        {dialogDdi} {dialogPhone}
                      </span>
                      . Assim que um administrador aprovar, seu novo PIN já funcionará para entrar.
                    </div>
                    <div className="flex justify-end">
                      <Dialog.Close asChild>
                        <button
                          type="button"
                          className="rounded-xl bg-stone-100 px-4 py-2 text-sm font-semibold text-stone-800 hover:bg-stone-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                        >
                          Fechar
                        </button>
                      </Dialog.Close>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleForgotSubmit} className="mt-4 space-y-3.5" noValidate>
                    <WhatsAppInput
                      id="forgot-whatsapp"
                      ddi={dialogDdi}
                      onDdiChange={setDialogDdi}
                      phone={dialogPhone}
                      onPhoneChange={(nextPhone) => {
                        setDialogPhone(nextPhone)
                        setDialogError('')
                      }}
                    />

                    <PinInput
                      idPrefix="forgot-new-pin"
                      label="Novo PIN de 4 números"
                      value={newPin}
                      onChange={(next) => {
                        setNewPin(next)
                        setDialogError('')
                      }}
                    />

                    <PinInput
                      idPrefix="forgot-confirm-pin"
                      label="Confirme o novo PIN"
                      value={confirmPin}
                      onChange={(next) => {
                        setConfirmPin(next)
                        setDialogError('')
                      }}
                    />

                    {dialogError && (
                      <div
                        role="alert"
                        className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
                      >
                        {dialogError}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={isDialogSubmitting}
                      className="w-full rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-hover disabled:opacity-60 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                    >
                      {isDialogSubmitting
                        ? 'Enviando solicitação...'
                        : 'Solicitar troca de PIN'}
                    </button>
                  </form>
                )}
              </>
            )}

            {activeDialog === 'first-access' && (
              <>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
                      <UserPlus className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <Dialog.Title className="text-base font-bold text-stone-900">
                        Primeiro acesso
                      </Dialog.Title>
                      <p className="text-xs text-stone-500">
                        Crie seu PIN de 4 números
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

                <Dialog.Description className="mt-4 text-sm leading-relaxed text-stone-600">
                  Informe seu WhatsApp autorizado pela ONG e defina um PIN pessoal de
                  4 números para entrar na área da equipe.
                </Dialog.Description>

                {dialogSuccess ? (
                  <div className="mt-4 space-y-4">
                    <div
                      role="status"
                      className="rounded-xl border border-brand-border bg-brand-soft p-4 text-sm text-brand"
                    >
                      Solicitação enviada para{' '}
                      <span className="font-semibold">{dialogName}</span> (
                      <span className="font-semibold tabular-nums">
                        {dialogDdi} {dialogPhone}
                      </span>
                      ). Assim que um administrador aprovar no painel da equipe, seu PIN já estará liberado para login.
                    </div>
                    <div className="flex justify-end">
                      <Dialog.Close asChild>
                        <button
                          type="button"
                          className="rounded-xl bg-stone-100 px-4 py-2 text-sm font-semibold text-stone-800 hover:bg-stone-200 cursor-pointer"
                        >
                          Fechar
                        </button>
                      </Dialog.Close>
                    </div>
                  </div>
                ) : (
                  <form
                    onSubmit={handleFirstAccessSubmit}
                    className="mt-4 space-y-3.5"
                    noValidate
                  >
                    <div className="space-y-1.5">
                      <label
                        htmlFor="first-access-name"
                        className="block text-xs font-semibold text-stone-700"
                      >
                        Seu nome completo
                      </label>
                      <input
                        id="first-access-name"
                        type="text"
                        value={dialogName}
                        onChange={(e) => {
                          setDialogName(e.target.value)
                          setDialogError('')
                        }}
                        placeholder="Ex.: Carlos Eduardo"
                        className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-brand focus:outline-none"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="first-access-role"
                        className="block text-xs font-semibold text-stone-700"
                      >
                        Atribuição na ONG
                      </label>
                      <input
                        id="first-access-role"
                        type="text"
                        value={dialogRole}
                        onChange={(e) => setDialogRole(e.target.value)}
                        placeholder="Ex.: Voluntário · Feira de Adoção"
                        className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-brand focus:outline-none"
                      />
                    </div>

                    <WhatsAppInput
                      id="first-access-whatsapp"
                      ddi={dialogDdi}
                      onDdiChange={setDialogDdi}
                      phone={dialogPhone}
                      onPhoneChange={(nextPhone) => {
                        setDialogPhone(nextPhone)
                        setDialogError('')
                      }}
                    />

                    <PinInput
                      idPrefix="new-pin"
                      label="Crie seu PIN de 4 números"
                      value={newPin}
                      onChange={(next) => {
                        setNewPin(next)
                        setDialogError('')
                      }}
                    />

                    <PinInput
                      idPrefix="confirm-pin"
                      label="Confirme seu PIN"
                      value={confirmPin}
                      onChange={(next) => {
                        setConfirmPin(next)
                        setDialogError('')
                      }}
                    />

                    {dialogError && (
                      <div
                        role="alert"
                        className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
                      >
                        {dialogError}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={isDialogSubmitting}
                      className="w-full rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-hover disabled:opacity-60 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                    >
                      {isDialogSubmitting
                        ? 'Enviando solicitação...'
                        : 'Criar meu PIN'}
                    </button>
                  </form>
                )}
              </>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  )
}
