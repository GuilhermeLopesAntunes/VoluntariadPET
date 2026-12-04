import { useState } from 'react'
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ExternalLink,
  HeartHandshake,
  MessageCircle,
  PawPrint,
  Trash2,
  TriangleAlert,
  User,
} from 'lucide-react'
import { buildSupportTutorWhatsAppUrl } from '../data/postAdoptionAlertsData'
import { ConfirmDialog } from './ConfirmDialog'

export function PostAdoptionAlertsPage({
  onBack,
  branding,
  sosAlerts = [],
  recentChecks = [],
  onResolveSosAlert,
  onDeleteSosAlert,
  onDeleteCheckIn,
}) {
  const [confirmState, setConfirmState] = useState(null)
  return (
    <div className="mx-auto flow-root min-h-dvh max-w-md">
      <div className="mx-[16px] my-[24px] pb-8 space-y-6">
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

        <main className="space-y-8">
          <section aria-labelledby="alerts-page-title" className="space-y-1.5">
            <h1
              id="alerts-page-title"
              className="text-[1.75rem] leading-[1.15] font-extrabold tracking-tight text-stone-900"
            >
              Pós-adoção
            </h1>
            <p className="text-sm text-stone-600">
              Acolhimento imediato de alertas SOS e histórico de acompanhamentos periódicos.
            </p>
          </section>

          <section
            aria-labelledby="sos-alerts-section-title"
            className="space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-red-50 text-red-600">
                  <TriangleAlert className="h-4 w-4" aria-hidden="true" />
                </span>
                <h2
                  id="sos-alerts-section-title"
                  className="text-base font-bold tracking-tight text-red-700"
                >
                  Alertas SOS
                </h2>
              </div>

              <span className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-bold text-red-700 tabular-nums">
                <span
                  className="h-1.5 w-1.5 rounded-full bg-red-600"
                  aria-hidden="true"
                />
                {sosAlerts.length} {sosAlerts.length === 1 ? 'caso' : 'casos'}
              </span>
            </div>

            {sosAlerts.length === 0 ? (
              <div className="flex items-center gap-3 rounded-2xl border border-brand-border bg-brand-soft p-4 text-sm text-brand shadow-2xs">
                <CheckCircle2
                  className="h-5 w-5 shrink-0 text-brand"
                  aria-hidden="true"
                />
                <p className="font-semibold leading-relaxed">
                  Nenhum alerta SOS pendente no momento! Todos os tutores estão acolhidos.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {sosAlerts.map((alert) => (
                  <article
                    key={alert.id}
                    className="space-y-3.5 rounded-2xl border border-red-200 bg-white p-4 shadow-xs"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="inline-flex items-center gap-1 rounded-full bg-red-600 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                            SOS
                          </span>
                          <h3 className="truncate text-base font-bold text-stone-900">
                            {alert.petName}
                          </h3>
                        </div>
                        <p className="mt-0.5 inline-flex items-center gap-1 text-xs font-medium text-stone-500">
                          <PawPrint
                            className="h-3.5 w-3.5 shrink-0 text-red-600"
                            aria-hidden="true"
                          />
                          <span>{alert.petInfo}</span>
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-semibold text-red-700 tabular-nums">
                          <Calendar className="h-3 w-3" aria-hidden="true" />
                          <span>Dia {alert.adoptionDay} da adoção</span>
                        </span>
                        {onDeleteSosAlert && (
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmState({
                                title: `Excluir alerta SOS de ${alert.petName}?`,
                                description:
                                  'Este alerta será removido permanentemente do painel de pós-adoção.',
                                onConfirm: () => onDeleteSosAlert(alert.id),
                              })
                            }
                            aria-label={`Excluir alerta SOS de ${alert.petName}`}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-400 hover:border-red-200 hover:bg-red-50 hover:text-red-700 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-stone-200/90 bg-stone-50 px-3 py-2 text-xs">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-stone-800">
                        <User
                          className="h-3.5 w-3.5 shrink-0 text-stone-500"
                          aria-hidden="true"
                        />
                        <span>Tutor: {alert.tutorName}</span>
                      </span>

                      <span className="inline-flex items-center gap-1 font-semibold text-stone-700 tabular-nums">
                        <MessageCircle
                          className="h-3.5 w-3.5 shrink-0 text-brand"
                          aria-hidden="true"
                        />
                        <span>{alert.phoneDisplay}</span>
                      </span>
                    </div>

                    <div className="rounded-xl border border-red-200 bg-red-50/70 p-3">
                      <span className="block text-[11px] font-bold text-red-800">
                        Motivo do problema · {alert.reportedAt}
                      </span>
                      <p className="mt-1 text-xs leading-relaxed text-red-900">
                        {alert.reason}
                      </p>
                    </div>

                    <div className="space-y-2">
                      <a
                        href={buildSupportTutorWhatsAppUrl(
                          alert,
                          branding?.ongName,
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white shadow-2xs transition-all hover:bg-red-700 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
                      >
                        <HeartHandshake
                          className="h-4 w-4 shrink-0"
                          aria-hidden="true"
                        />
                        <span>Acolher tutor</span>
                        <ExternalLink
                          className="h-3.5 w-3.5 shrink-0 opacity-80"
                          aria-hidden="true"
                        />
                      </a>

                      <button
                        type="button"
                        onClick={() => onResolveSosAlert?.(alert.id)}
                        className="flex w-full items-center justify-center gap-2 rounded-xl border border-brand-border bg-brand-soft px-4 py-2.5 text-sm font-semibold text-brand transition-colors hover:bg-brand hover:text-white active:scale-[0.99] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                      >
                        <CheckCircle2
                          className="h-4 w-4 shrink-0"
                          aria-hidden="true"
                        />
                        <span>Marcar como acolhido / resolvido</span>
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          <section
            aria-labelledby="recent-checks-section-title"
            className="space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <h2
                id="recent-checks-section-title"
                className="text-sm font-semibold tracking-tight text-stone-600"
              >
                Últimos Pet Check-ins enviados
              </h2>
              <span className="text-xs font-medium text-stone-500 tabular-nums">
                {recentChecks.length} registros
              </span>
            </div>

            <div className="space-y-2.5">
              {recentChecks.map((check) => (
                <article
                  key={check.id}
                  className="space-y-2 rounded-2xl border border-stone-200/80 bg-white p-3.5 shadow-2xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <CheckCircle2
                        className="h-4 w-4 shrink-0 text-brand"
                        aria-hidden="true"
                      />
                      <h3 className="truncate text-sm font-semibold text-stone-800">
                        {check.petName}
                      </h3>
                      <span className="truncate text-xs text-stone-500">
                        · {check.tutorName}
                      </span>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <span className="shrink-0 rounded-full bg-stone-100 px-2.5 py-0.5 text-[11px] font-semibold text-stone-600 tabular-nums">
                        Dia {check.adoptionDay} da adoção
                      </span>
                      {onDeleteCheckIn && (
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmState({
                              title: `Excluir check-in de ${check.petName}?`,
                              description:
                                'Este registro de check-in será removido permanentemente.',
                              onConfirm: () => onDeleteCheckIn(check.id),
                            })
                          }
                          aria-label={`Excluir check-in de ${check.petName}`}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-400 hover:border-red-200 hover:bg-red-50 hover:text-red-700 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>

                  {check.photo && (
                    <div className="pl-6">
                      <img
                        src={check.photo}
                        alt={`Foto do check-in de ${check.petName}`}
                        className="h-28 w-full rounded-xl object-cover"
                        loading="lazy"
                      />
                    </div>
                  )}

                  <p className="pl-6 text-xs leading-relaxed text-stone-500">
                    {check.note}
                  </p>

                  <p className="pl-6 text-[11px] font-medium text-stone-400">
                    Enviado: {check.sentAt}
                  </p>
                </article>
              ))}
            </div>
          </section>
        </main>
      </div>

      <ConfirmDialog
        open={Boolean(confirmState)}
        onOpenChange={(open) => {
          if (!open) setConfirmState(null)
        }}
        title={confirmState?.title}
        description={confirmState?.description}
        onConfirm={confirmState?.onConfirm}
      />
    </div>
  )
}
