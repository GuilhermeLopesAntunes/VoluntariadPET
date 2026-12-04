import { useState } from 'react'
import { Dialog } from 'radix-ui'
import {
  ArrowDownLeft,
  ArrowLeft,
  ArrowUpRight,
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  FileCheck,
  Heart,
  Receipt,
  ShieldCheck,
  X,
} from 'lucide-react'
import {
  buildBrandingPixInfo,
  formatBrlCurrency,
} from '../data/transparencyData'
import { DEFAULT_BRANDING_CONFIG } from '../data/brandingData'
import { BrandLogoIcon } from './BrandLogoIcon'
import { getPixKeyLabel } from '../utils/formatters'

const EXPENSE_FILTERS = [
  { id: 'todos', label: 'Todas as despesas' },
  { id: 'racao', label: 'Ração e nutrição' },
  { id: 'medicamentos', label: 'Remédios e vacinas' },
  { id: 'veterinario', label: 'Clínica e castração' },
]

const EMPTY_REPORT = {
  id: '2026-11',
  shortLabel: 'Nov/2026',
  monthLabel: 'Carregando prestação de contas...',
  updatedAt: 'Sincronizando prestação de contas...',
  auditStatus: 'Auditado',
  summary: {
    previousBalance: 0,
    totalIncome: 0,
    totalExpenses: 0,
    currentBalance: 0,
    donorsCount: 0,
    animalsHelpedCount: 0,
    bankFeesTotal: 0,
  },
  allocationBreakdown: [],
  expenses: [],
  recentIncomes: [],
}

export function MonthlyAccountabilityPage({
  onBack,
  reports = [],
  branding = DEFAULT_BRANDING_CONFIG,
}) {
  const [selectedMonthId, setSelectedMonthId] = useState(
    () => reports[0]?.id ?? '',
  )
  const [activeCategory, setActiveCategory] = useState('todos')
  const [selectedReceipt, setSelectedReceipt] = useState(null)
  const [copiedPix, setCopiedPix] = useState(false)

  const pixInfo = buildBrandingPixInfo(branding)

  const report =
    (selectedMonthId
      ? reports.find((item) => item.id === selectedMonthId)
      : null) ??
    reports[0] ??
    EMPTY_REPORT

  const reportSummary = report.summary ?? EMPTY_REPORT.summary
  const reportExpenses = report.expenses ?? []
  const reportBreakdown = report.allocationBreakdown ?? []
  const reportIncomes = report.recentIncomes ?? []

  const filteredExpenses =
    activeCategory === 'todos'
      ? reportExpenses
      : reportExpenses.filter((item) => item.categoryKey === activeCategory)

  async function handleCopyPixCnpj() {
    try {
      await navigator.clipboard.writeText(pixInfo.pixKeyDisplay)
      setCopiedPix(true)
      setTimeout(() => setCopiedPix(false), 2000)
    } catch {
      setCopiedPix(false)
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
                Transparência pública auditável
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
          {/* Cabeçalho da Prestação de Contas do Mês */}
          <section
            aria-labelledby="transparency-page-title"
            className="space-y-3 rounded-2xl border border-stone-200/90 bg-white p-4 shadow-2xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-border bg-brand-soft px-2.5 py-1 text-[11px] font-semibold text-brand">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Prestação de contas aberta</span>
              </span>
              <span className="text-[11px] font-medium text-stone-500">
                {report.updatedAt}
              </span>
            </div>

            <div className="space-y-1">
              <h1
                id="transparency-page-title"
                className="text-[1.5rem] leading-[1.15] font-extrabold tracking-tight text-stone-900"
              >
                Prestação de Contas · {report.monthLabel}
              </h1>
              <p className="text-xs leading-relaxed text-stone-600">
                Cada centavo recebido via Pix é registrado com nota fiscal,
                CNPJ do fornecedor e lote de animais beneficiados.
              </p>
            </div>

            {/* Filtro por Mês de Competência */}
            <div className="space-y-1.5 pt-0.5">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-700">
                <Calendar className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
                <span>Filtrar prestação de contas por mês:</span>
              </span>
              <div
                role="tablist"
                aria-label="Selecionar mês da prestação de contas"
                className="grid grid-cols-3 gap-2"
              >
                {reports.map((monthItem) => {
                  const isSelected = monthItem.id === report.id
                  return (
                    <button
                      key={monthItem.id}
                      type="button"
                      role="tab"
                      aria-selected={isSelected}
                      onClick={() => setSelectedMonthId(monthItem.id)}
                      className={`flex flex-col items-center justify-center rounded-xl border px-2.5 py-2 text-center transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                        isSelected
                          ? 'border-brand bg-brand text-white shadow-2xs'
                          : 'border-stone-200 bg-stone-50 text-stone-700 hover:border-stone-300 hover:bg-stone-100'
                      }`}
                    >
                      <span className="text-xs font-extrabold tabular-nums">
                        {monthItem.shortLabel}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="rounded-xl border border-brand-border bg-brand-soft p-3 text-xs leading-relaxed text-stone-800">
              <p className="font-bold text-brand">
                Compromisso Taxa Zero e Sem Intermediários:
              </p>
              <p className="mt-0.5">
                100% da sua doação vai direto para ração, remédios, vacinas e
                castrações. Nenhum voluntário ou diretor recebe comissão, e a
                conta Pix CNPJ é isenta de tarifas bancárias (R$ 0,00 em taxas).
              </p>
            </div>
          </section>

          {/* Resumo Financeiro do Mês */}
          <section
            aria-labelledby="financial-summary-title"
            className="space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <h2
                id="financial-summary-title"
                className="text-base font-bold tracking-tight text-stone-900"
              >
                Balanço financeiro do mês
              </h2>
              <span className="text-xs font-medium text-stone-500 tabular-nums">
                {reportSummary.donorsCount} doadores ·{' '}
                {reportSummary.animalsHelpedCount} animais atendidos
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {/* Total arrecadado */}
              <article className="space-y-1 rounded-2xl border border-stone-200/90 bg-white p-3.5 shadow-2xs">
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand">
                  <ArrowDownLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Doações recebidas</span>
                </span>
                <p className="text-lg font-extrabold text-stone-900 tabular-nums">
                  {formatBrlCurrency(reportSummary.totalIncome)}
                </p>
                <p className="text-[11px] text-stone-500 tabular-nums">
                  + {formatBrlCurrency(reportSummary.previousBalance)} saldo
                  anterior
                </p>
              </article>

              {/* Total investido nos animais */}
              <article className="space-y-1 rounded-2xl border border-stone-200/90 bg-white p-3.5 shadow-2xs">
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-stone-700">
                  <ArrowUpRight
                    className="h-3.5 w-3.5 text-brand"
                    aria-hidden="true"
                  />
                  <span>Investido nos animais</span>
                </span>
                <p className="text-lg font-extrabold text-stone-900 tabular-nums">
                  {formatBrlCurrency(reportSummary.totalExpenses)}
                </p>
                <p className="text-[11px] font-semibold text-brand">
                  100% com nota fiscal
                </p>
              </article>

              {/* Saldo em caixa */}
              <article className="space-y-1 rounded-2xl border border-brand-border bg-brand-soft p-3.5 shadow-2xs">
                <span className="block text-[11px] font-semibold text-brand">
                  Saldo atual em conta
                </span>
                <p className="text-lg font-extrabold text-brand tabular-nums">
                  {formatBrlCurrency(reportSummary.currentBalance)}
                </p>
                <p className="text-[11px] text-stone-700">
                  Reserva para emergências
                </p>
              </article>

              {/* Taxas bancárias */}
              <article className="space-y-1 rounded-2xl border border-stone-200/90 bg-white p-3.5 shadow-2xs">
                <span className="block text-[11px] font-semibold text-stone-700">
                  Taxas ou intermediários
                </span>
                <p className="text-lg font-extrabold text-brand tabular-nums">
                  {formatBrlCurrency(reportSummary.bankFeesTotal)}
                </p>
                <p className="text-[11px] text-stone-500">
                  Pix CNPJ isento de tarifas
                </p>
              </article>
            </div>
          </section>

          {/* Para onde foi cada recurso (barras de destinação) */}
          <section
            aria-labelledby="allocation-breakdown-title"
            className="space-y-3 rounded-2xl border border-stone-200/90 bg-white p-4 shadow-2xs"
          >
            <div className="flex items-center justify-between gap-2">
              <h2
                id="allocation-breakdown-title"
                className="text-base font-bold tracking-tight text-stone-900"
              >
                Destinação dos recursos
              </h2>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-brand">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Auditado</span>
              </span>
            </div>

            <div className="space-y-3">
              {reportBreakdown.map((item) => (
                <div key={item.id} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-stone-800">
                      {item.label}
                    </span>
                    <span className="shrink-0 font-bold text-stone-900 tabular-nums">
                      {formatBrlCurrency(item.amount)} ({item.percentage}%)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-stone-100">
                    <div
                      className="h-full rounded-full bg-brand transition-all"
                      style={{ width: `${Math.max(item.percentage, item.percentage > 0 ? 6 : 0)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Notas Fiscais e Comprovantes do Mês */}
          <section
            aria-labelledby="monthly-invoices-title"
            className="space-y-3"
          >
            <div className="space-y-1">
              <h2
                id="monthly-invoices-title"
                className="text-base font-bold tracking-tight text-stone-900"
              >
                Notas fiscais e despesas comprovadas
              </h2>
              <p className="text-xs text-stone-500">
                Toque em qualquer lançamento para conferir os itens da nota
                fiscal e o CNPJ do fornecedor.
              </p>
            </div>

            {/* Filtros por categoria */}
            <div
              role="group"
              aria-label="Filtrar despesas por categoria"
              className="flex flex-wrap gap-1.5"
            >
              {EXPENSE_FILTERS.map((filter) => {
                const isActive = activeCategory === filter.id
                return (
                  <button
                    key={filter.id}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setActiveCategory(filter.id)}
                    className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                      isActive
                        ? 'border-brand bg-brand text-white'
                        : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-100'
                    }`}
                  >
                    {filter.label.trim()}
                  </button>
                )
              })}
            </div>

            <div className="space-y-3">
              {filteredExpenses.map((expense) => (
                <article
                  key={expense.id}
                  className="space-y-3 rounded-2xl border border-stone-200/90 bg-white p-4 shadow-2xs"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-full border border-brand-border bg-brand-soft px-2.5 py-0.5 text-[11px] font-semibold text-brand">
                          {expense.category}
                        </span>
                        <span className="text-[11px] font-medium text-stone-500 tabular-nums">
                          {expense.date}
                        </span>
                      </div>
                      <h3 className="text-sm font-bold leading-snug text-stone-900">
                        {expense.title}
                      </h3>
                    </div>

                    <span className="shrink-0 text-sm font-extrabold text-stone-900 tabular-nums">
                      {formatBrlCurrency(expense.amount)}
                    </span>
                  </div>

                  <div className="space-y-1 rounded-xl border border-stone-200/80 bg-stone-50 p-2.5 text-xs text-stone-600">
                    <p>
                      <strong className="font-semibold text-stone-800">
                        Fornecedor:
                      </strong>{' '}
                      {expense.supplier} (CNPJ{' '}
                      <span className="font-mono">{expense.supplierCnpj}</span>)
                    </p>
                    <p>
                      <strong className="font-semibold text-stone-800">
                        Destinação:
                      </strong>{' '}
                      {expense.destination}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-stone-600">
                      <FileCheck
                        className="h-3.5 w-3.5 text-brand"
                        aria-hidden="true"
                      />
                      <span>{expense.invoiceCode}</span>
                    </span>

                    <button
                      type="button"
                      onClick={() => setSelectedReceipt(expense)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1.5 text-xs font-semibold text-stone-800 transition-colors hover:bg-stone-100 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                    >
                      <Receipt
                        className="h-3.5 w-3.5 text-brand"
                        aria-hidden="true"
                      />
                      <span>Ver itens da nota</span>
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>

          {/* Entradas e Arrecadações Confirmadas */}
          <section
            aria-labelledby="monthly-incomes-title"
            className="space-y-3"
          >
            <h2
              id="monthly-incomes-title"
              className="text-base font-bold tracking-tight text-stone-900"
            >
              Entradas registradas no mês
            </h2>

            <div className="space-y-2.5">
              {reportIncomes.map((income) => (
                <article
                  key={income.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-stone-200/90 bg-white p-3.5 shadow-2xs"
                >
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <p className="text-sm font-bold text-stone-900">
                      {income.source}
                    </p>
                    <p className="text-xs text-stone-500 tabular-nums">
                      {income.date} · {income.note}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full border border-brand-border bg-brand-soft px-2.5 py-1 text-xs font-bold text-brand tabular-nums">
                    + {formatBrlCurrency(income.amount)}
                  </span>
                </article>
              ))}
            </div>
          </section>

          {/* Rodapé com dados bancários oficiais para conferência pública */}
          <section
            aria-labelledby="official-account-heading"
            className="space-y-3 rounded-2xl border border-stone-200/90 bg-white p-4 shadow-2xs"
          >
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
                <Heart className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <h2
                  id="official-account-heading"
                  className="text-sm font-bold text-stone-900"
                >
                  Conta oficial da ONG para conferência
                </h2>
                <p className="text-xs text-stone-500">
                  Titular: {pixInfo.beneficiaryDisplay}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5">
              <div className="min-w-0 flex-1">
                <span className="block text-[11px] font-medium text-stone-500">
                  Chave Pix Oficial
                </span>
                <span className="block break-all font-mono text-sm font-semibold text-stone-900">
                  {pixInfo.pixKeyDisplay}
                </span>
              </div>
              <button
                type="button"
                onClick={handleCopyPixCnpj}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-brand px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-hover cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              >
                {copiedPix ? (
                  <>
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Copiado</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Copiar {getPixKeyLabel(pixInfo.pixKeyDisplay)}</span>
                  </>
                )}
              </button>
            </div>
          </section>
        </main>
      </div>

      {/* Modal de conferência dos itens da Nota Fiscal */}
      <Dialog.Root
        open={Boolean(selectedReceipt)}
        onOpenChange={(open) => {
          if (!open) setSelectedReceipt(null)
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-stone-950/50 backdrop-blur-[2px]" />
          <Dialog.Content className="fixed top-1/2 left-1/2 z-50 max-h-[90dvh] w-[calc(100%-32px)] max-w-sm -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl bg-white p-6 shadow-xl ring-1 ring-stone-200">
            {selectedReceipt && (
              <>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
                      <Receipt className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <Dialog.Title className="text-base font-bold text-stone-900">
                        {selectedReceipt.invoiceCode}
                      </Dialog.Title>
                      <Dialog.Description className="text-xs text-stone-500">
                        Emitida em {selectedReceipt.date} ·{' '}
                        {selectedReceipt.category}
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

                <div className="mt-4 space-y-3 text-xs">
                  <div className="rounded-xl border border-stone-200 bg-stone-50 p-3 space-y-1">
                    <p className="font-bold text-stone-900">
                      {selectedReceipt.supplier}
                    </p>
                    <p className="font-mono text-[11px] text-stone-600">
                      CNPJ: {selectedReceipt.supplierCnpj}
                    </p>
                    <p className="text-stone-600">
                      Conferido por: {selectedReceipt.verifiedBy}
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <p className="font-bold text-stone-800">
                      Itens discriminados na nota fiscal:
                    </p>
                    <ul className="space-y-1.5 rounded-xl border border-stone-200/90 bg-white p-3">
                      {(selectedReceipt.receiptItems ?? []).map((line, idx) => (
                        <li
                          key={`${idx}-${line}`}
                          className="flex items-start gap-1.5 text-stone-700"
                        >
                          <Check
                            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand"
                            aria-hidden="true"
                          />
                          <span>{line}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {selectedReceipt.receiptPhoto && (
                    <div className="space-y-1.5">
                      <p className="font-bold text-stone-800">
                        Foto do cupom / nota fiscal anexada:
                      </p>
                      <img
                        src={selectedReceipt.receiptPhoto}
                        alt={`Foto da nota fiscal ${selectedReceipt.invoiceCode}`}
                        className="max-h-56 w-full rounded-xl border border-stone-200 object-contain bg-stone-50"
                      />
                    </div>
                  )}

                  <div className="flex items-center justify-between rounded-xl border border-brand-border bg-brand-soft px-3.5 py-2.5">
                    <span className="font-semibold text-brand">
                      Valor total pago via Pix
                    </span>
                    <span className="text-sm font-extrabold text-brand tabular-nums">
                      {formatBrlCurrency(selectedReceipt.amount)}
                    </span>
                  </div>
                </div>

                <div className="mt-5 flex justify-end">
                  <Dialog.Close asChild>
                    <button
                      type="button"
                      className="rounded-xl bg-stone-100 px-4 py-2 text-sm font-semibold text-stone-800 hover:bg-stone-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                    >
                      Fechar comprovante
                    </button>
                  </Dialog.Close>
                </div>
              </>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  )
}
