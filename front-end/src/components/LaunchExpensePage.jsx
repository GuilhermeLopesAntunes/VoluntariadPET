import { useState } from 'react'
import { Dialog } from 'radix-ui'
import {
  ArrowDownLeft,
  ArrowLeft,
  ArrowUpRight,
  CalendarPlus,
  Camera,
  Check,
  CheckCircle2,
  Eye,
  FileCheck,
  Pencil,
  Plus,
  Receipt,
  Trash2,
  X,
} from 'lucide-react'
import { formatBrlCurrency } from '../data/transparencyData'
import { parseBrlAmount } from '../utils/formatters'
import { compressImageFile } from '../utils/imageCompressor'
import { ConfirmDialog } from './ConfirmDialog'

const EXPENSE_CATEGORIES = [
  {
    key: 'racao',
    label: 'Ração e Nutrição',
    shortLabel: 'Ração e nutrição',
  },
  {
    key: 'medicamentos',
    label: 'Medicamentos e Vacinas',
    shortLabel: 'Remédios e vacinas',
  },
  {
    key: 'veterinario',
    label: 'Clínica e Castração',
    shortLabel: 'Clínica e castração',
  },
]

const MONTH_NAMES_PT = [
  { short: 'Jan', full: 'Janeiro' },
  { short: 'Fev', full: 'Fevereiro' },
  { short: 'Mar', full: 'Março' },
  { short: 'Abr', full: 'Abril' },
  { short: 'Mai', full: 'Maio' },
  { short: 'Jun', full: 'Junho' },
  { short: 'Jul', full: 'Julho' },
  { short: 'Ago', full: 'Agosto' },
  { short: 'Set', full: 'Setembro' },
  { short: 'Out', full: 'Outubro' },
  { short: 'Nov', full: 'Novembro' },
  { short: 'Dez', full: 'Dezembro' },
]

function getTodayFormattedBr() {
  return new Date().toLocaleDateString('pt-BR')
}

function getCurrentYearMonth() {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  return `${year}-${month}`
}

function buildMonthLabels(yearMonth) {
  const [yearStr, monthStr] = String(yearMonth || '').split('-')
  const monthIndex = Number.parseInt(monthStr, 10) - 1
  const entry = MONTH_NAMES_PT[monthIndex]
  if (!entry || !yearStr) {
    return { shortLabel: yearMonth, monthLabel: yearMonth }
  }
  return {
    shortLabel: `${entry.short}/${yearStr}`,
    monthLabel: `${entry.full} de ${yearStr}`,
  }
}

export function LaunchExpensePage({
  onBack,
  reports = [],
  staffName = 'Coordenação da ONG',
  onCreateMonth,
  onAddExpense,
  onUpdateExpense,
  onDeleteExpense,
  onAddIncome,
  onUpdateIncome,
  onDeleteIncome,
  onOpenAccountability,
}) {
  const [activeMode, setActiveMode] = useState('expenses')
  const [selectedMonthId, setSelectedMonthId] = useState(
    () => reports[0]?.id ?? '',
  )

  // Resolve o mês ativo mesmo quando reports carrega de forma assíncrona
  const resolvedMonthId = reports.some((r) => r.id === selectedMonthId)
    ? selectedMonthId
    : (reports[0]?.id ?? selectedMonthId)

  const currentMonthReport =
    reports.find((r) => r.id === resolvedMonthId) ?? reports[0]

  // Estado do formulário de Despesas
  const [editingExpenseId, setEditingExpenseId] = useState(null)
  const [categoryKey, setCategoryKey] = useState('racao')
  const [title, setTitle] = useState('')
  const [amountText, setAmountText] = useState('')
  const [dateText, setDateText] = useState(() => getTodayFormattedBr())
  const [supplier, setSupplier] = useState('')
  const [supplierCnpj, setSupplierCnpj] = useState('')
  const [invoiceCode, setInvoiceCode] = useState('')
  const [destination, setDestination] = useState('')
  const [receiptItemsText, setReceiptItemsText] = useState('')
  const [receiptPhoto, setReceiptPhoto] = useState(null)
  const [formError, setFormError] = useState('')
  const [createdExpense, setCreatedExpense] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Estado do formulário de Entradas / Doações
  const [editingIncomeId, setEditingIncomeId] = useState(null)
  const [incomeSource, setIncomeSource] = useState('')
  const [incomeAmountText, setIncomeAmountText] = useState('')
  const [incomeDateText, setIncomeDateText] = useState(() =>
    getTodayFormattedBr(),
  )
  const [incomeNote, setIncomeNote] = useState('')
  const [incomeError, setIncomeError] = useState('')
  const [savedIncomeFeedback, setSavedIncomeFeedback] = useState(null)

  // Modal de Novo Mês Contábil
  const [isNewMonthOpen, setIsNewMonthOpen] = useState(false)
  const [newMonthCode, setNewMonthCode] = useState(() => getCurrentYearMonth())
  const [newMonthPrevBalance, setNewMonthPrevBalance] = useState('')
  const [newMonthError, setNewMonthError] = useState('')

  // Modal de Confirmação de Exclusão (despesa ou entrada)
  const [pendingDelete, setPendingDelete] = useState(null)

  function handleOpenEditExpense(exp) {
    setActiveMode('expenses')
    setEditingExpenseId(exp.id)
    setCreatedExpense(null)
    setCategoryKey(exp.categoryKey || 'racao')
    setTitle(exp.title || '')
    setAmountText(
      typeof exp.amount === 'number'
        ? exp.amount.toFixed(2).replace('.', ',')
        : String(exp.amount ?? ''),
    )
    setDateText(exp.date || getTodayFormattedBr())
    setSupplier(exp.supplier || '')
    setSupplierCnpj(exp.supplierCnpj || '')
    setInvoiceCode(exp.invoiceCode || '')
    setDestination(exp.destination || '')
    setReceiptItemsText(
      Array.isArray(exp.receiptItems) ? exp.receiptItems.join('\n') : '',
    )
    setReceiptPhoto(exp.receiptPhoto || null)
    setFormError('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function handleCancelEditExpense() {
    setEditingExpenseId(null)
    handleLaunchAnotherExpense()
  }

  async function handlePhotoChange(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    try {
      const compressed = await compressImageFile(file, {
        maxDimension: 1200,
        maxBytes: 200 * 1024,
      })
      if (compressed) {
        setReceiptPhoto(compressed)
        setFormError('')
      }
    } catch (err) {
      setFormError(err?.message || 'Não foi possível processar a imagem do cupom.')
    }
  }

  async function handleSubmitExpense(event) {
    event.preventDefault()
    if (isSubmitting) return

    if (!resolvedMonthId) {
      setFormError('Crie ou selecione um mês de competência antes de lançar.')
      return
    }

    const cleanTitle = title.trim()
    const cleanSupplier = supplier.trim()
    const cleanCnpj = supplierCnpj.trim() || 'Não informado'
    const cleanInvoice = invoiceCode.trim() || 'Sem NF informada'
    const cleanDestination =
      destination.trim() || 'Animais acolhidos pela ONG'
    const parsedAmount = parseBrlAmount(amountText)

    if (!cleanTitle) {
      setFormError('Informe a descrição principal da despesa.')
      return
    }

    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setFormError('Informe um valor total válido maior que R$ 0,00.')
      return
    }

    if (!cleanSupplier) {
      setFormError('Informe o nome do fornecedor ou clínica veterinária.')
      return
    }

    const categoryObj =
      EXPENSE_CATEGORIES.find((cat) => cat.key === categoryKey) ??
      EXPENSE_CATEGORIES[0]

    const parsedItems = receiptItemsText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)

    const newExpense = {
      id: editingExpenseId || `exp-${Date.now()}`,
      date: dateText.trim() || getTodayFormattedBr(),
      category: categoryObj.label,
      categoryKey: categoryObj.key,
      title: cleanTitle,
      supplier: cleanSupplier,
      supplierCnpj: cleanCnpj,
      invoiceCode: cleanInvoice,
      destination: cleanDestination,
      amount: parsedAmount,
      verifiedBy: `${staffName} · Equipe Financeira`,
      receiptPhoto,
      receiptItems:
        parsedItems.length > 0
          ? parsedItems
          : [`${cleanTitle} — ${formatBrlCurrency(parsedAmount)}`],
    }

    setIsSubmitting(true)
    setFormError('')
    try {
      if (editingExpenseId) {
        await onUpdateExpense?.(resolvedMonthId, editingExpenseId, newExpense)
        setEditingExpenseId(null)
      } else {
        await onAddExpense?.(resolvedMonthId, newExpense)
      }
      setCreatedExpense(newExpense)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (err) {
      setFormError(err?.message || 'Não foi possível salvar a despesa.')
    } finally {
      setIsSubmitting(false)
    }
  }

  function handleLaunchAnotherExpense() {
    setEditingExpenseId(null)
    setTitle('')
    setAmountText('')
    setDateText(getTodayFormattedBr())
    setSupplier('')
    setSupplierCnpj('')
    setInvoiceCode('')
    setDestination('')
    setReceiptItemsText('')
    setReceiptPhoto(null)
    setFormError('')
    setCreatedExpense(null)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // Entradas / Doações
  function handleOpenEditIncome(inc) {
    setActiveMode('incomes')
    setEditingIncomeId(inc.id)
    setSavedIncomeFeedback(null)
    setIncomeSource(inc.source || '')
    setIncomeAmountText(
      typeof inc.amount === 'number'
        ? inc.amount.toFixed(2).replace('.', ',')
        : String(inc.amount ?? ''),
    )
    setIncomeDateText(inc.date || getTodayFormattedBr())
    setIncomeNote(inc.note || '')
    setIncomeError('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function handleResetIncomeForm() {
    setEditingIncomeId(null)
    setIncomeSource('')
    setIncomeAmountText('')
    setIncomeDateText(getTodayFormattedBr())
    setIncomeNote('')
    setIncomeError('')
    setSavedIncomeFeedback(null)
  }

  async function handleSubmitIncome(event) {
    event.preventDefault()
    if (isSubmitting) return

    if (!resolvedMonthId) {
      setIncomeError('Crie ou selecione um mês de competência antes de lançar.')
      return
    }

    const cleanSource = incomeSource.trim()
    const parsedAmount = parseBrlAmount(incomeAmountText)

    if (!cleanSource) {
      setIncomeError('Informe a origem da doação ou entrada.')
      return
    }

    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setIncomeError('Informe um valor válido maior que R$ 0,00.')
      return
    }

    const incomePayload = {
      id: editingIncomeId || `inc-${Date.now()}`,
      date: incomeDateText.trim() || getTodayFormattedBr(),
      source: cleanSource,
      note: incomeNote.trim() || 'Conta CNPJ · Taxa R$ 0,00',
      amount: parsedAmount,
    }

    setIsSubmitting(true)
    setIncomeError('')
    try {
      if (editingIncomeId) {
        await onUpdateIncome?.(resolvedMonthId, editingIncomeId, incomePayload)
        setEditingIncomeId(null)
      } else {
        await onAddIncome?.(resolvedMonthId, incomePayload)
      }
      setSavedIncomeFeedback(incomePayload)
      setIncomeSource('')
      setIncomeAmountText('')
      setIncomeNote('')
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (err) {
      setIncomeError(err?.message || 'Não foi possível salvar a entrada.')
    } finally {
      setIsSubmitting(false)
    }
  }

  // Criação de Novo Mês Contábil
  function handleOpenNewMonthDialog() {
    const latestBalance = reports[0]?.summary?.currentBalance
    setNewMonthCode(getCurrentYearMonth())
    setNewMonthPrevBalance(
      typeof latestBalance === 'number'
        ? latestBalance.toFixed(2).replace('.', ',')
        : '0,00',
    )
    setNewMonthError('')
    setIsNewMonthOpen(true)
  }

  async function handleCreateNewMonthSubmit(event) {
    event.preventDefault()
    if (isSubmitting) return
    const cleanCode = newMonthCode.trim()
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(cleanCode)) {
      setNewMonthError('Informe o mês no formato AAAA-MM (ex: 2026-12).')
      return
    }

    if (reports.some((r) => r.id === cleanCode)) {
      setNewMonthError('Este mês de competência já existe na prestação de contas.')
      return
    }

    const parsedPrevBalance = parseBrlAmount(newMonthPrevBalance || '0')

    const { shortLabel, monthLabel } = buildMonthLabels(cleanCode)
    setIsSubmitting(true)
    setNewMonthError('')
    try {
      const created = await onCreateMonth?.({
        id: cleanCode,
        shortLabel,
        monthLabel,
        previousBalance: Number.isFinite(parsedPrevBalance)
          ? parsedPrevBalance
          : 0,
      })

      if (!created?.id) {
        setNewMonthError('Não foi possível criar o novo mês. Tente novamente.')
        return
      }
      setSelectedMonthId(created.id)
      setIsNewMonthOpen(false)
    } catch (err) {
      setNewMonthError(err?.message || 'Não foi possível criar o novo mês.')
    } finally {
      setIsSubmitting(false)
    }
  }

  function handleConfirmPendingDelete() {
    if (!pendingDelete) return
    if (pendingDelete.type === 'expense') {
      onDeleteExpense?.(resolvedMonthId, pendingDelete.id)
      if (editingExpenseId === pendingDelete.id) {
        handleCancelEditExpense()
      }
    } else if (pendingDelete.type === 'income') {
      onDeleteIncome?.(resolvedMonthId, pendingDelete.id)
      if (editingIncomeId === pendingDelete.id) {
        handleResetIncomeForm()
      }
    }
    setPendingDelete(null)
  }

  return (
    <div className="mx-auto flow-root min-h-dvh max-w-md">
      <div className="mx-[16px] my-[24px] pb-10 space-y-6">
        {/* Header da tela financeira */}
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
            <Receipt className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Prestação de contas</span>
          </span>
        </header>

        <main className="space-y-6">
          <section aria-labelledby="launch-expense-title" className="space-y-1.5">
            <h1
              id="launch-expense-title"
              className="text-[1.75rem] leading-[1.15] font-extrabold tracking-tight text-stone-900"
            >
              Lançamentos financeiros
            </h1>
            <p className="text-sm text-stone-600">
              Registre despesas com nota fiscal, entradas manuais e novos meses
              de competência diretamente no Painel da Transparência.
            </p>
          </section>

          {/* Seletor de Mês + Botão Novo Mês */}
          <section
            aria-label="Mês de competência"
            className="space-y-2.5 rounded-2xl border border-stone-200/90 bg-white p-4 shadow-2xs"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-stone-700">
                Mês de competência
              </span>
              <button
                type="button"
                onClick={handleOpenNewMonthDialog}
                className="inline-flex items-center gap-1 rounded-xl border border-brand-border bg-brand-soft px-2.5 py-1 text-[11px] font-bold text-brand transition-colors hover:bg-brand hover:text-white cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              >
                <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>+ Novo mês</span>
              </button>
            </div>

            {reports.length === 0 ? (
              <p className="rounded-xl border border-dashed border-stone-200 bg-stone-50 p-3 text-center text-xs text-stone-500">
                Nenhum mês cadastrado ainda. Toque em <strong>+ Novo mês</strong>{' '}
                para iniciar a prestação de contas.
              </p>
            ) : (
              <div className="grid grid-cols-3 gap-1.5">
                {reports.map((rep) => {
                  const active = rep.id === resolvedMonthId
                  return (
                    <button
                      key={rep.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        setSelectedMonthId(rep.id)
                        setEditingExpenseId(null)
                        setEditingIncomeId(null)
                        setCreatedExpense(null)
                        setSavedIncomeFeedback(null)
                        setFormError('')
                        setIncomeError('')
                      }}
                      className={`rounded-xl border py-2 text-center text-xs font-bold tabular-nums transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                        active
                          ? 'border-brand bg-brand text-white'
                          : 'border-stone-200 bg-stone-50 text-stone-700 hover:bg-stone-100'
                      }`}
                    >
                      {rep.shortLabel}
                    </button>
                  )
                })}
              </div>
            )}

            {/* Alternância entre Despesas e Entradas */}
            <div
              role="tablist"
              aria-label="Tipo de lançamento financeiro"
              className="grid grid-cols-2 gap-1.5 pt-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeMode === 'expenses'}
                onClick={() => setActiveMode('expenses')}
                className={`inline-flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-bold transition-colors cursor-pointer ${
                  activeMode === 'expenses'
                    ? 'border-brand-border bg-brand-soft text-brand shadow-2xs'
                    : 'border-stone-200 bg-white text-stone-600 hover:bg-stone-50'
                }`}
              >
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Despesas (Saídas)</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeMode === 'incomes'}
                onClick={() => setActiveMode('incomes')}
                className={`inline-flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-bold transition-colors cursor-pointer ${
                  activeMode === 'incomes'
                    ? 'border-brand-border bg-brand-soft text-brand shadow-2xs'
                    : 'border-stone-200 bg-white text-stone-600 hover:bg-stone-50'
                }`}
              >
                <ArrowDownLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Entradas / Doações</span>
              </button>
            </div>
          </section>

          {activeMode === 'expenses' ? (
            <>
              {createdExpense ? (
                <section
                  aria-label="Despesa lançada com sucesso"
                  className="space-y-4 rounded-2xl border border-stone-200/90 bg-white p-4 shadow-2xs"
                >
                  <div className="space-y-2 rounded-xl border border-brand-border bg-brand-soft p-4 text-xs text-stone-800">
                    <div className="flex items-center gap-2 text-sm font-bold text-brand">
                      <CheckCircle2
                        className="h-5 w-5 shrink-0"
                        aria-hidden="true"
                      />
                      <span>Despesa publicada na Prestação de Contas!</span>
                    </div>
                    <p className="leading-relaxed">
                      O comprovante <strong>{createdExpense.invoiceCode}</strong>{' '}
                      no valor de{' '}
                      <strong>{formatBrlCurrency(createdExpense.amount)}</strong>{' '}
                      já foi contabilizado em{' '}
                      <strong>{currentMonthReport?.monthLabel}</strong>.
                    </p>
                  </div>

                  <div className="space-y-1.5 rounded-xl border border-stone-200 bg-stone-50 p-3 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full border border-brand-border bg-brand-soft px-2.5 py-0.5 text-[11px] font-semibold text-brand">
                        {createdExpense.category}
                      </span>
                      <span className="font-extrabold text-stone-900 tabular-nums">
                        {formatBrlCurrency(createdExpense.amount)}
                      </span>
                    </div>
                    <p className="font-bold text-stone-900">
                      {createdExpense.title}
                    </p>
                    <p className="text-stone-600">
                      {createdExpense.supplier} · CNPJ{' '}
                      {createdExpense.supplierCnpj}
                    </p>
                  </div>

                  <div className="flex flex-col gap-2 pt-1">
                    <button
                      type="button"
                      onClick={handleLaunchAnotherExpense}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3 text-sm font-semibold text-white shadow-2xs transition-colors hover:bg-brand-hover cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                    >
                      <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>Lançar outra despesa</span>
                    </button>

                    {onOpenAccountability && (
                      <button
                        type="button"
                        onClick={onOpenAccountability}
                        className="flex w-full items-center justify-center gap-2 rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-xs font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer"
                      >
                        <Eye className="h-4 w-4 text-brand" aria-hidden="true" />
                        <span>Ver no Painel da Transparência</span>
                      </button>
                    )}
                  </div>
                </section>
              ) : (
                <section
                  aria-label="Formulário de lançamento de despesa"
                  className="rounded-2xl border border-stone-200/90 bg-white p-4 shadow-2xs"
                >
                  <form
                    onSubmit={handleSubmitExpense}
                    className="space-y-3.5"
                    noValidate
                  >
                    {/* Categoria da despesa */}
                    <div className="space-y-1.5">
                      <span className="block text-xs font-semibold text-stone-700">
                        Categoria da despesa
                      </span>
                      <div className="grid grid-cols-3 gap-1.5">
                        {EXPENSE_CATEGORIES.map((cat) => {
                          const active = categoryKey === cat.key
                          return (
                            <button
                              key={cat.key}
                              type="button"
                              aria-pressed={active}
                              onClick={() => setCategoryKey(cat.key)}
                              className={`rounded-xl border px-2 py-2 text-center text-[11px] font-semibold transition-colors cursor-pointer ${
                                active
                                  ? 'border-brand-border bg-brand-soft text-brand shadow-2xs'
                                  : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
                              }`}
                            >
                              {cat.shortLabel}
                            </button>
                          )
                        })}
                      </div>
                    </div>

                    {/* Título / Descrição da compra */}
                    <div className="space-y-1.5">
                      <label
                        htmlFor="expense-title"
                        className="block text-xs font-semibold text-stone-700"
                      >
                        Descrição da compra ou serviço
                      </label>
                      <input
                        id="expense-title"
                        type="text"
                        required
                        value={title}
                        onChange={(e) => {
                          setTitle(e.target.value)
                          setFormError('')
                        }}
                        placeholder="Ex: 10 sacos de Ração Super Premium 15kg"
                        className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-brand focus:outline-none"
                      />
                    </div>

                    {/* Valor total e Data */}
                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="space-y-1.5">
                        <label
                          htmlFor="expense-amount"
                          className="block text-xs font-semibold text-stone-700"
                        >
                          Valor total (R$)
                        </label>
                        <input
                          id="expense-amount"
                          type="text"
                          inputMode="decimal"
                          required
                          value={amountText}
                          onChange={(e) => {
                            setAmountText(e.target.value)
                            setFormError('')
                          }}
                          placeholder="Ex: 1450,00"
                          className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-stone-900 tabular-nums placeholder:text-stone-400 focus:border-brand focus:outline-none"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label
                          htmlFor="expense-date"
                          className="block text-xs font-semibold text-stone-700"
                        >
                          Data da emissão
                        </label>
                        <input
                          id="expense-date"
                          type="text"
                          value={dateText}
                          onChange={(e) => setDateText(e.target.value)}
                          placeholder="DD/MM/AAAA"
                          className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 tabular-nums placeholder:text-stone-400 focus:border-brand focus:outline-none"
                        />
                      </div>
                    </div>

                    {/* Fornecedor e CNPJ */}
                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="space-y-1.5">
                        <label
                          htmlFor="expense-supplier"
                          className="block text-xs font-semibold text-stone-700"
                        >
                          Fornecedor / Clínica
                        </label>
                        <input
                          id="expense-supplier"
                          type="text"
                          required
                          value={supplier}
                          onChange={(e) => {
                            setSupplier(e.target.value)
                            setFormError('')
                          }}
                          placeholder="Ex: AgroPet Norte"
                          className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-brand focus:outline-none"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label
                          htmlFor="expense-cnpj"
                          className="block text-xs font-semibold text-stone-700"
                        >
                          CNPJ do fornecedor
                        </label>
                        <input
                          id="expense-cnpj"
                          type="text"
                          value={supplierCnpj}
                          onChange={(e) => setSupplierCnpj(e.target.value)}
                          placeholder="00.000.000/0001-00"
                          className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 font-mono text-xs text-stone-900 tabular-nums placeholder:text-stone-400 focus:border-brand focus:outline-none"
                        />
                      </div>
                    </div>

                    {/* Número da Nota Fiscal e Destinação */}
                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="space-y-1.5">
                        <label
                          htmlFor="expense-invoice-code"
                          className="block text-xs font-semibold text-stone-700"
                        >
                          Número da NF-e / Cupom
                        </label>
                        <input
                          id="expense-invoice-code"
                          type="text"
                          value={invoiceCode}
                          onChange={(e) => setInvoiceCode(e.target.value)}
                          placeholder="Ex: NF-e #000.419.102"
                          className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 font-mono text-xs text-stone-900 placeholder:text-stone-400 focus:border-brand focus:outline-none"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label
                          htmlFor="expense-destination"
                          className="block text-xs font-semibold text-stone-700"
                        >
                          Animais / LTs beneficiados
                        </label>
                        <input
                          id="expense-destination"
                          type="text"
                          value={destination}
                          onChange={(e) => setDestination(e.target.value)}
                          placeholder="Ex: 5 Lares Temporários"
                          className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-xs text-stone-900 placeholder:text-stone-400 focus:border-brand focus:outline-none"
                        />
                      </div>
                    </div>

                    {/* Itens discriminados da nota */}
                    <div className="space-y-1.5">
                      <label
                        htmlFor="expense-items"
                        className="block text-xs font-semibold text-stone-700"
                      >
                        Itens discriminados na nota (1 por linha, opcional)
                      </label>
                      <textarea
                        id="expense-items"
                        rows={2}
                        value={receiptItemsText}
                        onChange={(e) => setReceiptItemsText(e.target.value)}
                        placeholder={
                          'Ex:\n8x Ração Cães Adultos 15kg — R$ 1.120,00\n2x Ração Filhotes 15kg — R$ 330,00'
                        }
                        className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-xs text-stone-900 placeholder:text-stone-400 focus:border-brand focus:outline-none"
                      />
                    </div>

                    {/* Anexo da foto do cupom fiscal */}
                    <div className="space-y-1.5">
                      <span className="block text-xs font-semibold text-stone-700">
                        Foto da Nota Fiscal ou Cupom (opcional)
                      </span>
                      <div className="flex items-center gap-3 rounded-xl border border-stone-200 bg-stone-50 p-2.5">
                        {receiptPhoto ? (
                          <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-stone-200 bg-white">
                            <img
                              src={receiptPhoto}
                              alt="Prévia do cupom fiscal"
                              className="h-full w-full object-cover"
                            />
                            <button
                              type="button"
                              onClick={() => setReceiptPhoto(null)}
                              aria-label="Remover foto do cupom"
                              className="absolute top-0.5 right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-stone-900/75 text-white cursor-pointer"
                            >
                              <Trash2
                                className="h-2.5 w-2.5"
                                aria-hidden="true"
                              />
                            </button>
                          </div>
                        ) : (
                          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-dashed border-stone-300 bg-white text-stone-400">
                            <Camera className="h-5 w-5" aria-hidden="true" />
                          </span>
                        )}

                        <label
                          htmlFor="expense-photo-input"
                          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-stone-700 shadow-2xs transition-colors hover:bg-stone-100 cursor-pointer"
                        >
                          <Camera
                            className="h-3.5 w-3.5 text-brand"
                            aria-hidden="true"
                          />
                          <span>
                            {receiptPhoto
                              ? 'Trocar foto do comprovante'
                              : 'Anexar foto do cupom fiscal'}
                          </span>
                        </label>
                        <input
                          id="expense-photo-input"
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={handlePhotoChange}
                          className="sr-only"
                        />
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

                    <div className="space-y-2">
                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="flex w-full items-center justify-center gap-2 rounded-2xl bg-brand px-4 py-3.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-brand-hover active:scale-[0.99] disabled:opacity-60 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                      >
                        <FileCheck
                          className="h-4 w-4 shrink-0"
                          aria-hidden="true"
                        />
                        <span>
                          {isSubmitting
                            ? 'Salvando...'
                            : editingExpenseId
                              ? 'Salvar alterações na despesa'
                              : 'Publicar despesa na prestação de contas'}
                        </span>
                      </button>

                      {editingExpenseId && (
                        <button
                          type="button"
                          onClick={handleCancelEditExpense}
                          className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs font-semibold text-stone-700 hover:bg-stone-100 cursor-pointer"
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Cancelar edição</span>
                        </button>
                      )}
                    </div>
                  </form>
                </section>
              )}

              {/* Lista completa de despesas do mês selecionado */}
              {currentMonthReport && (
                <section
                  aria-labelledby="recent-month-expenses-title"
                  className="space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h2
                      id="recent-month-expenses-title"
                      className="text-base font-bold tracking-tight text-stone-900"
                    >
                      Despesas em {currentMonthReport.shortLabel}
                    </h2>
                    <span className="text-xs font-semibold text-brand tabular-nums">
                      Total:{' '}
                      {formatBrlCurrency(
                        currentMonthReport.summary?.totalExpenses ?? 0,
                      )}
                    </span>
                  </div>

                  {(currentMonthReport.expenses ?? []).length === 0 ? (
                    <p className="rounded-2xl border border-dashed border-stone-200 bg-white p-4 text-center text-xs text-stone-500">
                      Nenhuma despesa lançada neste mês ainda.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {(currentMonthReport.expenses ?? []).map((exp) => (
                        <article
                          key={exp.id}
                          className="flex items-center justify-between gap-3 rounded-2xl border border-stone-200/90 bg-white p-3.5 shadow-2xs"
                        >
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <div className="flex items-center gap-1.5">
                              <Check
                                className="h-3.5 w-3.5 shrink-0 text-brand"
                                aria-hidden="true"
                              />
                              <p className="truncate text-xs font-bold text-stone-900">
                                {exp.title}
                              </p>
                            </div>
                            <p className="text-[11px] text-stone-500 tabular-nums">
                              {exp.date} · {exp.invoiceCode} · {exp.supplier}
                            </p>
                            <p className="text-xs font-extrabold text-brand tabular-nums">
                              {formatBrlCurrency(exp.amount)}
                            </p>
                          </div>

                          <div className="flex shrink-0 items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleOpenEditExpense(exp)}
                              aria-label={`Editar despesa ${exp.title}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-600 hover:bg-stone-100 hover:text-brand cursor-pointer"
                            >
                              <Pencil
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setPendingDelete({
                                  type: 'expense',
                                  id: exp.id,
                                  label: exp.title,
                                })
                              }
                              aria-label={`Excluir despesa ${exp.title}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-500 hover:border-red-200 hover:bg-red-50 hover:text-red-700 cursor-pointer"
                            >
                              <Trash2
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                            </button>
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </section>
              )}
            </>
          ) : (
            /* ABA DE ENTRADAS / DOAÇÕES MANUAIS */
            <>
              <section
                aria-label="Formulário de lançamento de entrada ou doação"
                className="space-y-3.5 rounded-2xl border border-stone-200/90 bg-white p-4 shadow-2xs"
              >
                {savedIncomeFeedback && (
                  <div className="flex items-start justify-between gap-2 rounded-xl border border-brand-border bg-brand-soft p-3 text-xs text-stone-800">
                    <div className="flex items-start gap-2">
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-brand"
                        aria-hidden="true"
                      />
                      <p className="leading-snug">
                        Entrada <strong>{savedIncomeFeedback.source}</strong> (
                        <strong>
                          {formatBrlCurrency(savedIncomeFeedback.amount)}
                        </strong>
                        ) registrada em{' '}
                        <strong>{currentMonthReport?.shortLabel}</strong>.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSavedIncomeFeedback(null)}
                      aria-label="Fechar aviso"
                      className="text-stone-500 hover:text-stone-800 cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                )}

                <form
                  onSubmit={handleSubmitIncome}
                  className="space-y-3.5"
                  noValidate
                >
                  <div className="space-y-1.5">
                    <label
                      htmlFor="income-source"
                      className="block text-xs font-semibold text-stone-700"
                    >
                      Origem da doação ou receita
                    </label>
                    <input
                      id="income-source"
                      type="text"
                      required
                      value={incomeSource}
                      onChange={(e) => {
                        setIncomeSource(e.target.value)
                        setIncomeError('')
                      }}
                      placeholder="Ex: Pix Direto · Campanha Ração ou Bazar Beneficente"
                      className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-brand focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="income-amount"
                        className="block text-xs font-semibold text-stone-700"
                      >
                        Valor recebido (R$)
                      </label>
                      <input
                        id="income-amount"
                        type="text"
                        inputMode="decimal"
                        required
                        value={incomeAmountText}
                        onChange={(e) => {
                          setIncomeAmountText(e.target.value)
                          setIncomeError('')
                        }}
                        placeholder="Ex: 350,00"
                        className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-stone-900 tabular-nums placeholder:text-stone-400 focus:border-brand focus:outline-none"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="income-date"
                        className="block text-xs font-semibold text-stone-700"
                      >
                        Data da entrada
                      </label>
                      <input
                        id="income-date"
                        type="text"
                        value={incomeDateText}
                        onChange={(e) => setIncomeDateText(e.target.value)}
                        placeholder="DD/MM/AAAA"
                        className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 tabular-nums placeholder:text-stone-400 focus:border-brand focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="income-note"
                      className="block text-xs font-semibold text-stone-700"
                    >
                      Observação / Conta de destino (opcional)
                    </label>
                    <input
                      id="income-note"
                      type="text"
                      value={incomeNote}
                      onChange={(e) => setIncomeNote(e.target.value)}
                      placeholder="Ex: Conta CNPJ · Taxa R$ 0,00"
                      className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-xs text-stone-900 placeholder:text-stone-400 focus:border-brand focus:outline-none"
                    />
                  </div>

                  {incomeError && (
                    <div
                      role="alert"
                      className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
                    >
                      {incomeError}
                    </div>
                  )}

                  <div className="space-y-2">
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="flex w-full items-center justify-center gap-2 rounded-2xl bg-brand px-4 py-3.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-brand-hover active:scale-[0.99] disabled:opacity-60 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                    >
                      <ArrowDownLeft
                        className="h-4 w-4 shrink-0"
                        aria-hidden="true"
                      />
                      <span>
                        {isSubmitting
                          ? 'Salvando...'
                          : editingIncomeId
                            ? 'Salvar alterações na entrada'
                            : 'Registrar entrada na prestação de contas'}
                      </span>
                    </button>

                    {editingIncomeId && (
                      <button
                        type="button"
                        onClick={handleResetIncomeForm}
                        className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs font-semibold text-stone-700 hover:bg-stone-100 cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Cancelar edição</span>
                      </button>
                    )}
                  </div>
                </form>
              </section>

              {/* Lista de Entradas / Doações do mês */}
              {currentMonthReport && (
                <section
                  aria-labelledby="recent-month-incomes-title"
                  className="space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h2
                      id="recent-month-incomes-title"
                      className="text-base font-bold tracking-tight text-stone-900"
                    >
                      Entradas em {currentMonthReport.shortLabel}
                    </h2>
                    <span className="text-xs font-semibold text-brand tabular-nums">
                      Total:{' '}
                      {formatBrlCurrency(
                        currentMonthReport.summary?.totalIncome ?? 0,
                      )}
                    </span>
                  </div>

                  {(currentMonthReport.recentIncomes ?? []).length === 0 ? (
                    <p className="rounded-2xl border border-dashed border-stone-200 bg-white p-4 text-center text-xs text-stone-500">
                      Nenhuma entrada ou doação lançada neste mês ainda.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {(currentMonthReport.recentIncomes ?? []).map((inc) => (
                        <article
                          key={inc.id}
                          className="flex items-center justify-between gap-3 rounded-2xl border border-stone-200/90 bg-white p-3.5 shadow-2xs"
                        >
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <p className="truncate text-xs font-bold text-stone-900">
                              {inc.source}
                            </p>
                            <p className="text-[11px] text-stone-500 tabular-nums">
                              {inc.date} · {inc.note}
                            </p>
                            <p className="text-xs font-extrabold text-brand tabular-nums">
                              + {formatBrlCurrency(inc.amount)}
                            </p>
                          </div>

                          <div className="flex shrink-0 items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleOpenEditIncome(inc)}
                              aria-label={`Editar entrada ${inc.source}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-600 hover:bg-stone-100 hover:text-brand cursor-pointer"
                            >
                              <Pencil
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setPendingDelete({
                                  type: 'income',
                                  id: inc.id,
                                  label: inc.source,
                                })
                              }
                              aria-label={`Excluir entrada ${inc.source}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-500 hover:border-red-200 hover:bg-red-50 hover:text-red-700 cursor-pointer"
                            >
                              <Trash2
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                            </button>
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </section>
              )}
            </>
          )}
        </main>
      </div>

      {/* Modal para criar Novo Mês Contábil */}
      <Dialog.Root open={isNewMonthOpen} onOpenChange={setIsNewMonthOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-stone-950/50 backdrop-blur-[2px]" />
          <Dialog.Content className="fixed top-1/2 left-1/2 z-50 max-h-[90dvh] w-[calc(100%-32px)] max-w-sm -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl bg-white p-5 shadow-xl ring-1 ring-stone-200">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-0.5">
                <Dialog.Title className="text-base font-bold text-stone-900">
                  Abrir novo mês contábil
                </Dialog.Title>
                <Dialog.Description className="text-xs text-stone-500">
                  Crie uma nova competência para lançar despesas e entradas.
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
              onSubmit={handleCreateNewMonthSubmit}
              className="mt-4 space-y-3.5"
              noValidate
            >
              <div className="space-y-1.5">
                <label
                  htmlFor="new-month-code"
                  className="block text-xs font-semibold text-stone-700"
                >
                  Competência (Mês/Ano)
                </label>
                <input
                  id="new-month-code"
                  type="month"
                  required
                  value={newMonthCode}
                  onChange={(e) => {
                    setNewMonthCode(e.target.value)
                    setNewMonthError('')
                  }}
                  className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-stone-900 tabular-nums focus:border-brand focus:outline-none"
                />
                {newMonthCode && (
                  <p className="text-[11px] text-stone-500">
                    Será exibido como:{' '}
                    <strong className="text-stone-800">
                      {buildMonthLabels(newMonthCode).monthLabel}
                    </strong>
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="new-month-prev-balance"
                  className="block text-xs font-semibold text-stone-700"
                >
                  Saldo anterior transportado (R$)
                </label>
                <input
                  id="new-month-prev-balance"
                  type="text"
                  inputMode="decimal"
                  value={newMonthPrevBalance}
                  onChange={(e) => setNewMonthPrevBalance(e.target.value)}
                  placeholder="0,00"
                  className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-stone-900 tabular-nums focus:border-brand focus:outline-none"
                />
              </div>

              {newMonthError && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
                >
                  {newMonthError}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-1">
                <Dialog.Close asChild>
                  <button
                    type="button"
                    className="rounded-xl bg-stone-100 px-4 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                  >
                    Cancelar
                  </button>
                </Dialog.Close>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="rounded-xl bg-brand px-4 py-2 text-xs font-semibold text-white hover:bg-brand-hover disabled:opacity-60 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                >
                  {isSubmitting ? 'Criando...' : 'Criar mês'}
                </button>
              </div>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* Modal de confirmação antes de excluir despesa ou entrada */}
      <ConfirmDialog
        open={Boolean(pendingDelete)}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null)
        }}
        title={
          pendingDelete?.type === 'income'
            ? 'Excluir entrada financeira'
            : 'Excluir despesa'
        }
        description={
          pendingDelete
            ? `Tem certeza que deseja excluir "${pendingDelete.label}"? O saldo do mês será recalculado automaticamente.`
            : ''
        }
        confirmLabel="Sim, excluir"
        onConfirm={handleConfirmPendingDelete}
      />
    </div>
  )
}
