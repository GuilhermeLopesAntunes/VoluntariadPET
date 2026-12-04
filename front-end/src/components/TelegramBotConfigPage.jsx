import { useEffect, useState } from 'react'
import {
  ArrowLeft,
  Bot,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  Plus,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react'
import { formatBrlCurrency } from '../data/transparencyData'
import { api } from '../services/api'

export function TelegramBotConfigPage({
  onBack,
  onSimulateBotExpense,
  onOpenAccountability,
}) {
  const [botUsername, setBotUsername] = useState('')
  const [botToken, setBotToken] = useState('')
  const [showToken, setShowToken] = useState(false)
  const [groupChatId, setGroupChatId] = useState('')
  const [webhookUrl, setWebhookUrl] = useState('')
  const [autoOcrEnabled, setAutoOcrEnabled] = useState(true)
  const [autoPublishTransparency, setAutoPublishTransparency] = useState(true)
  const [requireCnpjMatch, setRequireCnpjMatch] = useState(true)
  const [defaultCategoryKey, setDefaultCategoryKey] = useState('racao')

  const [authorizedUsers, setAuthorizedUsers] = useState([])
  const [newUserName, setNewUserName] = useState('')
  const [newTelegramHandle, setNewTelegramHandle] = useState('')

  const [copiedCommand, setCopiedCommand] = useState(false)
  const [savedBanner, setSavedBanner] = useState(false)
  const [configError, setConfigError] = useState('')
  const [senderError, setSenderError] = useState('')
  const [simulateError, setSimulateError] = useState('')
  const [isSavingConfig, setIsSavingConfig] = useState(false)
  const [isAddingSender, setIsAddingSender] = useState(false)
  const [isSimulating, setIsSimulating] = useState(false)
  const [isBotConfigured, setIsBotConfigured] = useState(false)
  const [webhookStatus, setWebhookStatus] = useState(
    'Aguardando verificação de configuração do bot',
  )
  const [simulatedReceiptSent, setSimulatedReceiptSent] = useState(false)
  const [pairingCommand, setPairingCommand] = useState(
    '/vincular VOLUNTARIAD-2026-FIN',
  )

  useEffect(() => {
    let cancelled = false
    api
      .getTelegramBotConfig()
      .then((cfg) => {
        if (cancelled || !cfg) return
        setIsBotConfigured(Boolean(cfg.botUsername || cfg.webhookUrl))
        setWebhookStatus(
          cfg.webhookUrl
            ? 'Webhook configurado no servidor'
            : 'Webhook ainda não configurado',
        )
        if (cfg.botUsername) setBotUsername(cfg.botUsername)
        if (cfg.botToken) setBotToken(cfg.botToken)
        if (cfg.groupChatId) setGroupChatId(cfg.groupChatId)
        if (cfg.webhookUrl) setWebhookUrl(cfg.webhookUrl)
        if (cfg.pairingCommandCode) setPairingCommand(cfg.pairingCommandCode)
        if (typeof cfg.autoOcrEnabled === 'boolean') {
          setAutoOcrEnabled(cfg.autoOcrEnabled)
        }
        if (typeof cfg.autoPublishTransparency === 'boolean') {
          setAutoPublishTransparency(cfg.autoPublishTransparency)
        }
        if (typeof cfg.requireSefazKeyValidation === 'boolean') {
          setRequireCnpjMatch(cfg.requireSefazKeyValidation)
        }
        if (cfg.defaultCategoryKey) {
          setDefaultCategoryKey(cfg.defaultCategoryKey)
        }
        if (Array.isArray(cfg.authorizedUsers)) {
          setAuthorizedUsers(cfg.authorizedUsers)
        }
      })
      .catch((err) => {
        if (cancelled) return
        setIsBotConfigured(false)
        setWebhookStatus('Bot ainda não configurado ou indisponível')
        setConfigError(
          err?.message ||
            'Não foi possível carregar as configurações do bot do Telegram.',
        )
      })
    return () => {
      cancelled = true
    }
  }, [])

  async function handleCopyCommand() {
    try {
      await navigator.clipboard.writeText(pairingCommand)
      setCopiedCommand(true)
      setTimeout(() => setCopiedCommand(false), 2000)
    } catch {
      setCopiedCommand(false)
    }
  }

  async function handleSaveConfig(event) {
    event.preventDefault()
    if (isSavingConfig) return
    setIsSavingConfig(true)
    setConfigError('')
    setSavedBanner(false)

    try {
      const saved = await api.updateTelegramBotConfig({
        botUsername,
        botToken,
        groupChatId,
        webhookUrl,
        autoOcrEnabled,
        autoPublishTransparency,
        requireSefazKeyValidation: requireCnpjMatch,
        defaultCategoryKey,
        pairingCommandCode: pairingCommand,
      })
      if (saved?.pairingCommandCode) {
        setPairingCommand(saved.pairingCommandCode)
      }
      setIsBotConfigured(Boolean(botUsername.trim() || webhookUrl.trim()))
      setSavedBanner(true)
      setTimeout(() => setSavedBanner(false), 3500)
    } catch (err) {
      setConfigError(
        err?.message ||
          'Não foi possível salvar as configurações do bot do Telegram.',
      )
    } finally {
      setIsSavingConfig(false)
    }
  }

  function handleTestWebhook() {
    const trimmedUrl = webhookUrl.trim()
    if (!trimmedUrl || !/^https:\/\/.+/.test(trimmedUrl)) {
      setWebhookStatus(
        'Informe uma URL HTTPS válida para o webhook antes de verificar.',
      )
      return
    }
    setWebhookStatus(
      'Formato da URL HTTPS válido · Salve as configurações e envie uma mensagem ao bot para testar em tempo real.',
    )
  }

  async function handleAddAuthorizedUser(event) {
    event.preventDefault()
    if (isAddingSender) return
    const cleanName = newUserName.trim()
    const cleanHandle = newTelegramHandle.trim()
    if (!cleanName || !cleanHandle) {
      setSenderError('Informe o nome e o @usuário do Telegram para autorizar.')
      return
    }

    const formattedHandle = cleanHandle.startsWith('@')
      ? cleanHandle
      : `@${cleanHandle}`

    setIsAddingSender(true)
    setSenderError('')
    try {
      const cfg = await api.addTelegramSender({
        name: cleanName,
        telegramUser: formattedHandle,
      })
      if (Array.isArray(cfg?.authorizedUsers)) {
        setAuthorizedUsers(cfg.authorizedUsers)
      }
      setNewUserName('')
      setNewTelegramHandle('')
    } catch (err) {
      setSenderError(
        err?.message || 'Não foi possível autorizar este voluntário no bot.',
      )
    } finally {
      setIsAddingSender(false)
    }
  }

  async function handleRemoveAuthorizedUser(id) {
    setSenderError('')
    try {
      const cfg = await api.removeTelegramSender(id)
      if (Array.isArray(cfg?.authorizedUsers)) {
        setAuthorizedUsers(cfg.authorizedUsers)
      } else {
        setAuthorizedUsers((prev) => prev.filter((item) => item.id !== id))
      }
    } catch (err) {
      setSenderError(
        err?.message || 'Não foi possível remover o remetente autorizado.',
      )
    }
  }

  async function handleSimulateTelegramReceipt() {
    if (isSimulating) return
    const todayFormatted = new Date().toLocaleDateString('pt-BR')
    const activeSender =
      authorizedUsers[0]?.telegramUser || '@coordenacao_pet'
    const simulatedExpense = {
      id: `exp-tg-${Date.now()}`,
      date: todayFormatted,
      category:
        defaultCategoryKey === 'medicamentos'
          ? 'Medicamentos e Vacinas'
          : defaultCategoryKey === 'veterinario'
            ? 'Clínica e Castração'
            : 'Ração e Nutrição',
      categoryKey: defaultCategoryKey,
      title:
        'Cupom Fiscal via Telegram Bot · 6 sacos Ração 15kg + Sachês Resgate',
      supplier: 'AgroPet Norte Distribuidora LTDA',
      supplierCnpj: '24.819.302/0001-44',
      invoiceCode: `NFC-e #TG-${Math.floor(10000 + Math.random() * 89999)}`,
      destination: `Extraído automaticamente via OCR do Bot do Telegram (${activeSender})`,
      amount: 840.0,
      verifiedBy: `${botUsername || 'Bot da ONG'} · OCR Automático`,
      receiptItems: [
        '6x Ração Super Premium 15kg — R$ 750,00',
        '30x Sachês úmidos recuperação — R$ 90,00',
      ],
    }

    setIsSimulating(true)
    setSimulateError('')
    setSimulatedReceiptSent(false)
    try {
      await onSimulateBotExpense?.('', simulatedExpense, true)
      setSimulatedReceiptSent(true)
    } catch (err) {
      setSimulateError(
        err?.message ||
          'Simulação indisponível neste ambiente ou sem permissão.',
      )
    } finally {
      setIsSimulating(false)
    }
  }

  return (
    <div className="mx-auto flow-root min-h-dvh max-w-md">
      <div className="mx-[16px] my-[24px] pb-10 space-y-6">
        {/* Header */}
        <header className="flex h-10 items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-sm font-semibold text-stone-700 shadow-2xs transition-colors hover:bg-stone-100 active:scale-[0.98] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            <ArrowLeft className="h-4 w-4 text-brand" aria-hidden="true" />
            <span>Voltar</span>
          </button>

          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
              isBotConfigured
                ? 'border-brand-border bg-brand-soft text-brand'
                : 'border-amber-200 bg-amber-50 text-amber-800'
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                isBotConfigured ? 'bg-brand' : 'bg-amber-600'
              }`}
              aria-hidden="true"
            />
            <span>{isBotConfigured ? 'Bot configurado' : 'Pendente'}</span>
          </span>
        </header>

        <main className="space-y-6">
          <section
            aria-labelledby="telegram-bot-config-title"
            className="space-y-1.5"
          >
            <h1
              id="telegram-bot-config-title"
              className="text-[1.75rem] leading-[1.15] font-extrabold tracking-tight text-stone-900"
            >
              Despesas pelo Telegram
            </h1>
            <p className="text-sm text-stone-600">
              Configure o bot oficial da ONG para leitura automática de cupons
              fiscais (QR Code NFC-e / OCR) enviados pelo celular.
            </p>
          </section>

          {/* Configuração de Credenciais e Webhook do Bot */}
          <section
            aria-labelledby="bot-credentials-heading"
            className="space-y-4 rounded-2xl border border-stone-200/90 bg-white p-4 shadow-2xs"
          >
            <div className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
                <Bot className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2
                  id="bot-credentials-heading"
                  className="text-base font-bold text-stone-900"
                >
                  Configuração do Bot (BotFather)
                </h2>
                <p className="text-xs text-stone-500">
                  Credenciais de integração e leitura de notas fiscais
                </p>
              </div>
            </div>

            <form onSubmit={handleSaveConfig} className="space-y-3.5" noValidate>
              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1.5">
                  <label
                    htmlFor="tg-bot-username"
                    className="block text-xs font-semibold text-stone-700"
                  >
                    Usuário do Bot
                  </label>
                  <input
                    id="tg-bot-username"
                    type="text"
                    value={botUsername}
                    onChange={(e) => setBotUsername(e.target.value)}
                    className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 font-mono text-xs text-stone-900 focus:border-brand focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="tg-group-chat-id"
                    className="block text-xs font-semibold text-stone-700"
                  >
                    Chat ID do Grupo Financeiro
                  </label>
                  <input
                    id="tg-group-chat-id"
                    type="text"
                    value={groupChatId}
                    onChange={(e) => setGroupChatId(e.target.value)}
                    className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 font-mono text-xs text-stone-900 tabular-nums focus:border-brand focus:outline-none"
                  />
                </div>
              </div>

              {/* Token HTTP API do BotFather */}
              <div className="space-y-1.5">
                <label
                  htmlFor="tg-bot-token"
                  className="block text-xs font-semibold text-stone-700"
                >
                  Token HTTP API (Telegram BotFather)
                </label>
                <div className="flex items-center gap-1.5">
                  <div className="relative flex-1">
                    <input
                      id="tg-bot-token"
                      type={showToken ? 'text' : 'password'}
                      value={botToken}
                      onChange={(e) => setBotToken(e.target.value)}
                      className="w-full rounded-xl border border-stone-300 bg-white py-2 pr-9 pl-3 font-mono text-xs text-stone-900 focus:border-brand focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowToken((prev) => !prev)}
                      aria-label={
                        showToken ? 'Ocultar token do bot' : 'Mostrar token do bot'
                      }
                      className="absolute top-1/2 right-2.5 -translate-y-1/2 text-stone-500 hover:text-stone-800 cursor-pointer"
                    >
                      {showToken ? (
                        <EyeOff className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {/* URL do Webhook */}
              <div className="space-y-1.5">
                <label
                  htmlFor="tg-webhook-url"
                  className="block text-xs font-semibold text-stone-700"
                >
                  Endpoint do Webhook de Recebimento
                </label>
                <input
                  id="tg-webhook-url"
                  type="url"
                  value={webhookUrl}
                  onChange={(e) => setWebhookUrl(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 font-mono text-xs text-stone-900 focus:border-brand focus:outline-none"
                />
                <div className="flex items-center justify-between gap-2 pt-0.5 text-[11px]">
                  <span className="font-medium text-brand">
                    {webhookStatus}
                  </span>
                  <button
                    type="button"
                    onClick={handleTestWebhook}
                    className="inline-flex shrink-0 items-center gap-1 font-bold text-stone-700 hover:text-brand cursor-pointer"
                  >
                    <RefreshCw className="h-3 w-3" aria-hidden="true" />
                    <span>Testar conexão</span>
                  </button>
                </div>
              </div>

              {/* Regras de automação e OCR */}
              <div className="space-y-2 border-t border-stone-200/80 pt-3">
                <span className="block text-xs font-bold text-stone-800">
                  Regras de processamento automático:
                </span>

                <button
                  type="button"
                  role="checkbox"
                  aria-checked={autoOcrEnabled}
                  onClick={() => setAutoOcrEnabled((p) => !p)}
                  className="flex w-full items-start gap-2.5 rounded-xl border border-stone-200 bg-stone-50/70 p-2.5 text-left text-xs cursor-pointer"
                >
                  <span
                    className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-md border ${
                      autoOcrEnabled
                        ? 'border-brand bg-brand text-white'
                        : 'border-stone-300 bg-white'
                    }`}
                    aria-hidden="true"
                  >
                    {autoOcrEnabled && <Check className="h-3 w-3" />}
                  </span>
                  <span>
                    <strong className="font-semibold text-stone-900">
                      Extração automática via OCR e QR Code NFC-e:
                    </strong>{' '}
                    <span className="text-stone-600">
                      Ler CNPJ, data, itens e valor total diretamente da foto do
                      cupom enviada no chat.
                    </span>
                  </span>
                </button>

                <button
                  type="button"
                  role="checkbox"
                  aria-checked={autoPublishTransparency}
                  onClick={() => setAutoPublishTransparency((p) => !p)}
                  className="flex w-full items-start gap-2.5 rounded-xl border border-stone-200 bg-stone-50/70 p-2.5 text-left text-xs cursor-pointer"
                >
                  <span
                    className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-md border ${
                      autoPublishTransparency
                        ? 'border-brand bg-brand text-white'
                        : 'border-stone-300 bg-white'
                    }`}
                    aria-hidden="true"
                  >
                    {autoPublishTransparency && <Check className="h-3 w-3" />}
                  </span>
                  <span>
                    <strong className="font-semibold text-stone-900">
                      Publicar direto no Painel da Transparência:
                    </strong>{' '}
                    <span className="text-stone-600">
                      Lançar automaticamente no mês atual quando enviado por
                      voluntário autorizado.
                    </span>
                  </span>
                </button>

                <button
                  type="button"
                  role="checkbox"
                  aria-checked={requireCnpjMatch}
                  onClick={() => setRequireCnpjMatch((p) => !p)}
                  className="flex w-full items-start gap-2.5 rounded-xl border border-stone-200 bg-stone-50/70 p-2.5 text-left text-xs cursor-pointer"
                >
                  <span
                    className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-md border ${
                      requireCnpjMatch
                        ? 'border-brand bg-brand text-white'
                        : 'border-stone-300 bg-white'
                    }`}
                    aria-hidden="true"
                  >
                    {requireCnpjMatch && <Check className="h-3 w-3" />}
                  </span>
                  <span>
                    <strong className="font-semibold text-stone-900">
                      Validar chave de acesso SEFAZ (44 dígitos):
                    </strong>{' '}
                    <span className="text-stone-600">
                      Impedir cupons duplicados na prestação de contas.
                    </span>
                  </span>
                </button>
              </div>

              {/* Categoria padrão caso o bot não identifique pela legenda */}
              <div className="space-y-1.5">
                <span className="block text-xs font-semibold text-stone-700">
                  Categoria padrão para cupons sem hashtag (#racao, #vet)
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { id: 'racao', label: 'Ração e nutrição' },
                    { id: 'medicamentos', label: 'Remédios e vacinas' },
                    { id: 'veterinario', label: 'Clínica e castração' },
                  ].map((cat) => {
                    const active = defaultCategoryKey === cat.id
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setDefaultCategoryKey(cat.id)}
                        className={`rounded-xl border px-2 py-2 text-center text-[11px] font-semibold cursor-pointer ${
                          active
                            ? 'border-brand bg-brand text-white'
                            : 'border-stone-200 bg-stone-50 text-stone-700 hover:bg-stone-100'
                        }`}
                      >
                        {cat.label}
                      </button>
                    )
                  })}
                </div>
              </div>

              {configError && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
                >
                  {configError}
                </div>
              )}

              {savedBanner && (
                <div className="flex items-center gap-2 rounded-xl border border-brand-border bg-brand-soft px-3.5 py-2.5 text-xs font-semibold text-brand">
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Configurações do Bot do Telegram salvas com sucesso!</span>
                </div>
              )}

              <button
                type="submit"
                disabled={isSavingConfig}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3 text-sm font-semibold text-white shadow-2xs transition-colors hover:bg-brand-hover disabled:opacity-60 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              >
                <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  {isSavingConfig
                    ? 'Salvando configuração...'
                    : 'Salvar configuração do Bot'}
                </span>
              </button>
            </form>
          </section>

          {/* Comando de vinculação rápida e voluntários autorizados */}
          <section
            aria-labelledby="telegram-authorized-users-title"
            className="space-y-3.5 rounded-2xl border border-stone-200/90 bg-white p-4 shadow-2xs"
          >
            <div className="space-y-1">
              <h2
                id="telegram-authorized-users-title"
                className="text-base font-bold tracking-tight text-stone-900"
              >
                Voluntários autorizados a enviar cupons
              </h2>
              <p className="text-xs text-stone-500">
                Envie o comando abaixo para o bot{' '}
                <span className="font-mono font-semibold text-stone-700">
                  {botUsername}
                </span>{' '}
                ou adicione o `@usuario` da equipe.
              </p>
            </div>

            {/* Caixa copiável do comando de vínculo */}
            <div className="flex items-center justify-between gap-2 rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5">
              <div className="min-w-0 flex-1">
                <span className="block text-[11px] font-medium text-stone-500">
                  Comando de vínculo no Telegram
                </span>
                <span className="block break-all font-mono text-xs font-bold text-stone-900">
                  {pairingCommand}
                </span>
              </div>
              <button
                type="button"
                onClick={handleCopyCommand}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-brand px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-hover cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              >
                {copiedCommand ? (
                  <>
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Copiado</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Copiar</span>
                  </>
                )}
              </button>
            </div>

            {/* Lista de remetentes autorizados */}
            <div className="space-y-2">
              {authorizedUsers.map((user) => (
                <div
                  key={user.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-stone-200/90 bg-stone-50/70 px-3 py-2 text-xs"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold text-stone-900">
                      {user.name}
                    </p>
                    <p className="font-mono text-[11px] text-brand">
                      {user.telegramUser} · Chat ID {user.chatId}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveAuthorizedUser(user.id)}
                    aria-label={`Remover ${user.name}`}
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-stone-400 hover:bg-red-50 hover:text-red-600 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>

            {/* Adicionar novo @usuario autorizado */}
            <form
              onSubmit={handleAddAuthorizedUser}
              className="grid grid-cols-5 gap-2 pt-1"
            >
              <input
                type="text"
                value={newUserName}
                onChange={(e) => setNewUserName(e.target.value)}
                placeholder="Nome do voluntário"
                aria-label="Nome do voluntário"
                className="col-span-2 rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900 placeholder:text-stone-400 focus:border-brand focus:outline-none"
              />
              <input
                type="text"
                value={newTelegramHandle}
                onChange={(e) => setNewTelegramHandle(e.target.value)}
                placeholder="@usuario_tg"
                aria-label="Usuário do Telegram"
                className="col-span-2 rounded-xl border border-stone-300 bg-white px-3 py-2 font-mono text-xs text-stone-900 placeholder:text-stone-400 focus:border-brand focus:outline-none"
              />
              <button
                type="submit"
                disabled={isAddingSender}
                aria-label="Autorizar remetente no Telegram"
                className="inline-flex items-center justify-center rounded-xl bg-stone-100 px-2.5 py-2 text-xs font-bold text-stone-800 hover:bg-stone-200 disabled:opacity-60 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              >
                <Plus className="h-4 w-4 text-brand" aria-hidden="true" />
              </button>
            </form>
            {senderError && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
              >
                {senderError}
              </div>
            )}
          </section>

          {/* Simulador de envio de cupom pelo Bot do Telegram */}
          <section
            aria-labelledby="simulate-bot-receipt-title"
            className="space-y-3 rounded-2xl border border-brand-border bg-brand-soft/60 p-4 shadow-2xs"
          >
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand text-white">
                <Send className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <h2
                  id="simulate-bot-receipt-title"
                  className="text-sm font-bold text-stone-900"
                >
                  Testar recebimento de cupom pelo Bot
                </h2>
                <p className="text-xs leading-relaxed text-stone-600">
                  Simule agora o envio de uma foto de nota fiscal ({formatBrlCurrency(840)})
                  no chat do Telegram para ver o lançamento entrar
                  automaticamente na Transparência.
                </p>
              </div>
            </div>

            {simulateError && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
              >
                {simulateError}
              </div>
            )}

            {simulatedReceiptSent && (
              <div className="space-y-2 rounded-xl border border-brand-border bg-white p-3 text-xs text-stone-800">
                <p className="font-bold text-brand">
                  Cupom recebido via {botUsername || 'Bot da ONG'} e lançado no mês atual!
                </p>
                <p className="text-stone-600">
                  R$ 840,00 (6x Ração 15kg + 30x Sachês) adicionado ao Painel da
                  Transparência.
                </p>
                {onOpenAccountability && (
                  <button
                    type="button"
                    onClick={onOpenAccountability}
                    className="inline-flex items-center gap-1.5 font-bold text-brand hover:underline cursor-pointer"
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Conferir agora no Painel da Transparência</span>
                  </button>
                )}
              </div>
            )}

            <button
              type="button"
              disabled={isSimulating}
              onClick={handleSimulateTelegramReceipt}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-xs font-bold text-white shadow-2xs transition-colors hover:bg-brand-hover disabled:opacity-60 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                {isSimulating
                  ? 'Simulando recebimento...'
                  : 'Simular envio de cupom fiscal pelo Bot'}
              </span>
            </button>
          </section>
        </main>
      </div>
    </div>
  )
}
