import { useState } from 'react'
import {
  ArrowLeft,
  Camera,
  Check,
  CheckCircle2,
  Eye,
  FileCheck,
  Plus,
  Receipt,
  Trash2,
} from 'lucide-react'
import {
  MONTHLY_TRANSPARENCY_REPORTS,
  formatBrlCurrency,
} from '../data/transparencyData'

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

export function LaunchExpensePage({
  onBack,
  reports = MONTHLY_TRANSPARENCY_REPORTS,
  staffName = 'Marina Costa',
  onAddExpense,
  onOpenAccountability,
}) {
  const [monthId, setMonthId] = useState(reports[0]?.id ?? '2026-11')
  const [categoryKey, setCategoryKey] = useState('racao')
  const [title, setTitle] = useState('')
  const [amountText, setAmountText] = useState('')
  const [dateText, setDateText] = useState('25/11/2026')
  const [supplier, setSupplier] = useState('')
  const [supplierCnpj, setSupplierCnpj] = useState('')
  const [invoiceCode, setInvoiceCode] = useState('')
  const [destination, setDestination] = useState('')
  const [receiptItemsText, setReceiptItemsText] = useState('')
  const [receiptPhoto, setReceiptPhoto] = useState(null)
  const [formError, setFormError] = useState('')
  const [createdExpense, setCreatedExpense] = useState(null)

  const currentMonthReport =
    reports.find((r) => r.id === monthId) ?? reports[0]

  function handlePhotoChange(event) {
    const file = event.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setReceiptPhoto(reader.result)
      }
    }
    reader.readAsDataURL(file)
  }

  function handleSubmit(event) {
    event.preventDefault()

    const cleanTitle = title.trim()
    const cleanSupplier = supplier.trim()
    const cleanCnpj = supplierCnpj.trim() || '24.819.302/0001-44'
    const cleanInvoice = invoiceCode.trim() || `NF-e #000.${Math.floor(100000 + Math.random() * 899999)}`
    const cleanDestination =
      destination.trim() || 'Animais acolhidos pela ONG VoluntariadPET'
    const parsedAmount = Number.parseFloat(
      String(amountText).replace(/\./g, '').replace(',', '.'),
    )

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
      id: `exp-${Date.now()}`,
      date: dateText.trim() || 'Hoje',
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

    onAddExpense?.(monthId, newExpense)
    setCreatedExpense(newExpense)
    setFormError('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function handleLaunchAnother() {
    setTitle('')
    setAmountText('')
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

  return (
    <div className="mx-auto flow-root min-h-dvh max-w-md">
      <div className="mx-[16px] my-[24px] pb-10 space-y-6">
        {/* Header da tela de Lançar Despesa */}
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
              Lançar despesa
            </h1>
            <p className="text-sm text-stone-600">
              Registre notas fiscais de ração, medicamentos ou clínica. O
              lançamento atualiza imediatamente o Painel da Transparência.
            </p>
          </section>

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
                  O comprovante <strong>{createdExpense.invoiceCode}</strong> no
                  valor de{' '}
                  <strong>{formatBrlCurrency(createdExpense.amount)}</strong> já
                  foi contabilizado em{' '}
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
                  {createdExpense.supplier} · CNPJ {createdExpense.supplierCnpj}
                </p>
              </div>

              <div className="flex flex-col gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleLaunchAnother}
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
              <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
                {/* Mês de competência */}
                <div className="space-y-1.5">
                  <span className="block text-xs font-semibold text-stone-700">
                    Mês de competência
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {reports.map((rep) => {
                      const active = rep.id === monthId
                      return (
                        <button
                          key={rep.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setMonthId(rep.id)}
                          className={`rounded-xl border py-2 text-center text-xs font-bold tabular-nums transition-colors cursor-pointer ${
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
                </div>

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
                      className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm font-semibold text-stone-900 tabular-nums placeholder:text-stone-400 focus:border-brand focus:outline-none"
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
                      className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm text-stone-900 tabular-nums placeholder:text-stone-400 focus:border-brand focus:outline-none"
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
                      className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-brand focus:outline-none"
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
                      className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 font-mono text-xs text-stone-900 tabular-nums placeholder:text-stone-400 focus:border-brand focus:outline-none"
                    />
                  </div>
                </div>

                {/* Número da Nota Fiscal e Lote/Destinação */}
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
                      className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 font-mono text-xs text-stone-900 placeholder:text-stone-400 focus:border-brand focus:outline-none"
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
                      className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-xs text-stone-900 placeholder:text-stone-400 focus:border-brand focus:outline-none"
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
                          <Trash2 className="h-2.5 w-2.5" aria-hidden="true" />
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
                      accept="image/*"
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

                <button
                  type="submit"
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-brand px-4 py-3.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-brand-hover active:scale-[0.99] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                >
                  <FileCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Publicar despesa na prestação de contas</span>
                </button>
              </form>
            </section>
          )}

          {/* Últimas despesas do mês selecionado */}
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
                  Lançamentos em {currentMonthReport.shortLabel}
                </h2>
                <span className="text-xs font-semibold text-brand tabular-nums">
                  Total:{' '}
                  {formatBrlCurrency(currentMonthReport.summary.totalExpenses)}
                </span>
              </div>

              <div className="space-y-2.5">
                {currentMonthReport.expenses.slice(0, 4).map((exp) => (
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
                    </div>

                    <span className="shrink-0 text-xs font-extrabold text-stone-900 tabular-nums">
                      {formatBrlCurrency(exp.amount)}
                    </span>
                  </article>
                ))}
              </div>
            </section>
          )}
        </main>
      </div>
    </div>
  )
}
