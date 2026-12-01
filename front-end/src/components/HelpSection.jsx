import { useState } from 'react'
import { Dialog } from 'radix-ui'
import {
  ArrowRight,
  Check,
  Copy,
  Eye,
  FileCheck,
  Gift,
  Heart,
  HeartHandshake,
  Home,
  QrCode,
  X,
} from 'lucide-react'
import {
  buildBrandingPixInfo,
  buildRealQrCodeMatrix,
} from '../data/transparencyData'
import { DEFAULT_BRANDING_CONFIG } from '../data/brandingData'
import { HelpActionItem } from './HelpActionItem'

function PixScannableQrSvg({ payload, beneficiary, className = 'h-44 w-44' }) {
  const matrix = buildRealQrCodeMatrix(payload)
  const moduleCount = matrix.length
  const quietZone = 3
  const viewBoxSize = moduleCount + quietZone * 2

  return (
    <svg
      viewBox={`0 0 ${viewBoxSize} ${viewBoxSize}`}
      shapeRendering="crispEdges"
      className={className}
      role="img"
      aria-label={`QR Code Pix oficial da ONG ${beneficiary}`}
    >
      <rect width={viewBoxSize} height={viewBoxSize} fill="#ffffff" />
      {matrix.map((row, rIdx) =>
        row.map((isDark, cIdx) =>
          isDark ? (
            <rect
              key={`${rIdx}-${cIdx}`}
              x={cIdx + quietZone}
              y={rIdx + quietZone}
              width={1}
              height={1}
              fill="#1c1917"
            />
          ) : null,
        ),
      )}
    </svg>
  )
}

const HELP_ITEMS = [
  {
    id: 'lar-temporario',
    icon: Home,
    title: 'Ser lar temporário',
    description: 'Ofereça uma vaga na sua casa',
    iconContainerClass: 'bg-brand-soft text-brand',
    modalDetails:
      'Acolha temporariamente um animal resgatado até a adoção definitiva. A ONG fornece ração, vacinas e acompanhamento veterinário.',
    isBecomeFoster: true,
  },
  {
    id: 'doar-pix',
    icon: Heart,
    title: 'Doar via Pix',
    description: 'CNPJ da ONG',
    iconContainerClass: 'bg-brand-soft text-brand',
    modalDetails:
      '100% da sua doação vai direto para ração e remédios. Sem intermediários, sem taxas bancárias!',
    isPix: true,
  },
  {
    id: 'apadrinhar-cota',
    icon: Gift,
    title: 'Apadrinhar uma cota',
    description: 'Ração, vacinas e campanhas',
    iconContainerClass: 'bg-brand-soft text-brand',
    modalDetails:
      'Escolha uma cota mensal ou pontual para custear sacos de ração, vacinação polivalente ou campanhas de castração comunitária.',
    isSponsorshipQuotas: true,
  },
  {
    id: 'jornada-adotante',
    icon: HeartHandshake,
    title: 'Já adotei · Jornada e SOS',
    description: 'Guia dias 1 a 15, dúvidas e socorro pré-devolução',
    iconContainerClass: 'bg-brand-soft text-brand',
    modalDetails:
      'Acompanhe o que fazer do dia 1 ao 15 após a adoção, tire dúvidas frequentes e acione o pré-socorro automatizado ou SOS da equipe.',
    isAdoptionJourney: true,
  },
  {
    id: 'transparencia',
    icon: Eye,
    title: 'Transparência',
    description: 'Saldo, cupons e despesas',
    iconContainerClass: 'bg-brand-soft text-brand',
    modalDetails:
      'Consulte em tempo real o saldo disponível, notas fiscais veterinárias, cupons de compra de ração e relatórios mensais da ONG.',
    isTransparency: true,
  },
]

export function HelpSection({
  onOpenAccountability,
  onOpenAdoptionJourney,
  onOpenBecomeFoster,
  onOpenSponsorshipQuotas,
  branding = DEFAULT_BRANDING_CONFIG,
}) {
  const [selectedItem, setSelectedItem] = useState(null)
  const [copiedKey, setCopiedKey] = useState(false)
  const [copiedBrCode, setCopiedBrCode] = useState(false)

  const pixInfo = buildBrandingPixInfo(branding)

  async function handleCopyPixKey() {
    try {
      await navigator.clipboard.writeText(pixInfo.pixKeyDisplay)
      setCopiedKey(true)
      setTimeout(() => setCopiedKey(false), 2000)
    } catch {
      setCopiedKey(false)
    }
  }

  async function handleCopyPixBrCode() {
    try {
      await navigator.clipboard.writeText(pixInfo.brCode)
      setCopiedBrCode(true)
      setTimeout(() => setCopiedBrCode(false), 2000)
    } catch {
      setCopiedBrCode(false)
    }
  }

  function handleGoToAccountability() {
    setSelectedItem(null)
    onOpenAccountability?.()
  }

  return (
    <section
      id="ajudar"
      aria-labelledby="help-section-title"
      className="space-y-3"
    >
      <h2
        id="help-section-title"
        className="text-base font-bold tracking-tight text-stone-900"
      >
        Como Ajudar
      </h2>

      <div className="space-y-2.5">
        {HELP_ITEMS.map((item) => (
          <HelpActionItem
            key={item.id}
            icon={item.icon}
            title={item.title}
            description={item.description}
            iconContainerClass={item.iconContainerClass}
            onClick={() => {
              if (item.isBecomeFoster && onOpenBecomeFoster) {
                onOpenBecomeFoster()
                return
              }
              if (item.isSponsorshipQuotas && onOpenSponsorshipQuotas) {
                onOpenSponsorshipQuotas()
                return
              }
              if (item.isTransparency && onOpenAccountability) {
                onOpenAccountability()
                return
              }
              if (item.isAdoptionJourney && onOpenAdoptionJourney) {
                onOpenAdoptionJourney()
                return
              }
              setCopiedKey(false)
              setCopiedBrCode(false)
              setSelectedItem(item)
            }}
          />
        ))}
      </div>

      <Dialog.Root
        open={Boolean(selectedItem)}
        onOpenChange={(open) => {
          if (!open) setSelectedItem(null)
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-stone-950/50 backdrop-blur-[2px]" />
          <Dialog.Content className="fixed top-1/2 left-1/2 z-50 max-h-[92dvh] w-[calc(100%-32px)] max-w-sm -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl bg-white p-5 shadow-xl ring-1 ring-stone-200">
            {selectedItem && (
              <>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <span
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${selectedItem.iconContainerClass}`}
                    >
                      <selectedItem.icon
                        className="h-5 w-5"
                        aria-hidden="true"
                      />
                    </span>
                    <div>
                      <Dialog.Title className="text-base font-bold text-stone-900">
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

                {selectedItem.isPix ? (
                  <div className="mt-4 space-y-3.5">
                    {/* Mensagem de garantia 100% para ração e remédios */}
                    <Dialog.Description className="rounded-xl border border-brand-border bg-brand-soft p-3.5 text-xs font-semibold leading-relaxed text-brand">
                      100% da sua doação vai direto para ração e remédios. Sem
                      intermediários, sem taxas bancárias!
                    </Dialog.Description>

                    {/* Chave Pix CNPJ + Botão de copiar */}
                    <div className="flex items-center justify-between gap-2 rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5">
                      <div>
                        <span className="block text-[11px] font-medium text-stone-500">
                          Chave Pix (CNPJ)
                        </span>
                        <span className="font-mono text-sm font-semibold text-stone-900">
                          {pixInfo.pixKeyDisplay}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={handleCopyPixKey}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-hover cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                      >
                        {copiedKey ? (
                          <>
                            <Check
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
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

                    {/* QR Code Pix escaneável com o app do banco */}
                    <div className="flex flex-col items-center rounded-2xl border border-stone-200/90 bg-stone-50/70 p-3.5 text-center">
                      <div className="inline-flex items-center gap-1.5 text-xs font-bold text-stone-800">
                        <QrCode
                          className="h-3.5 w-3.5 text-brand"
                          aria-hidden="true"
                        />
                        <span>Escaneie com o app do seu banco</span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-stone-500">
                        QR Code Pix oficial · Valor livre
                      </p>

                      <div className="my-2.5 rounded-xl border border-stone-200 bg-white p-2 shadow-2xs">
                        <PixScannableQrSvg
                          payload={pixInfo.brCode}
                          beneficiary={pixInfo.beneficiaryDisplay}
                          className="h-40 w-40"
                        />
                      </div>

                      <button
                        type="button"
                        onClick={handleCopyPixBrCode}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 shadow-2xs transition-colors hover:bg-stone-100 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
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
                            <span>Copiar código Pix Copia e Cola</span>
                          </>
                        )}
                      </button>
                    </div>

                    {/* Botão Ver prestação de contas do mês */}
                    <button
                      type="button"
                      onClick={handleGoToAccountability}
                      className="flex w-full items-center justify-center gap-2 rounded-xl border border-brand-border bg-brand-soft px-4 py-3 text-xs font-bold text-brand transition-colors hover:bg-stone-100 active:scale-[0.99] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                    >
                      <FileCheck
                        className="h-4 w-4 shrink-0"
                        aria-hidden="true"
                      />
                      <span>Ver prestação de contas do mês</span>
                      <ArrowRight
                        className="h-4 w-4 shrink-0"
                        aria-hidden="true"
                      />
                    </button>
                  </div>
                ) : (
                  <Dialog.Description className="mt-4 text-sm leading-relaxed text-stone-600">
                    {selectedItem.modalDetails}
                  </Dialog.Description>
                )}

                <div className="mt-4 flex justify-end">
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
    </section>
  )
}
