import {
  ChevronRight,
  ExternalLink,
  MapPin,
  MessageCircle,
  Package,
  PawPrint,
  Pencil,
  ShieldCheck,
  Trash2,
} from 'lucide-react'
import { buildWhatsAppUrl } from '../data/fosterHomesData'

export function FosterHomeCard({ home, ongName, onSelect, onEdit, onDelete }) {
  const freeSlots = Math.max(0, home.capacity - home.occupied)
  const occupancyPercent =
    home.capacity > 0
      ? Math.min(100, Math.round((home.occupied / home.capacity) * 100))
      : 0

  const freeSlotsLabel =
    freeSlots === 0
      ? 'Sem vagas'
      : freeSlots === 1
        ? '1 vaga livre'
        : `${freeSlots} vagas livres`

  const allocatedAnimals = home.allocatedAnimals ?? []

  function handleCardKeyDown(event) {
    if (event.target !== event.currentTarget) return
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      onSelect?.(home)
    }
  }

  return (
    <article
      role="button"
      tabIndex={0}
      aria-label={`Alocar animal em ${home.name}`}
      onClick={() => onSelect?.(home)}
      onKeyDown={handleCardKeyDown}
      className="group space-y-3.5 rounded-2xl border border-stone-200/90 bg-white p-4 shadow-2xs transition-all hover:border-stone-300 hover:bg-stone-50/40 active:scale-[0.99] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <h3 className="truncate text-base font-bold text-stone-900">
              {home.name}
            </h3>
            <ChevronRight
              className="h-4 w-4 shrink-0 text-stone-400 transition-transform group-hover:translate-x-0.5 group-hover:text-brand"
              aria-hidden="true"
            />
          </div>
          <p className="mt-0.5 inline-flex items-center gap-1 text-xs font-medium text-stone-600">
            <MapPin
              className="h-3.5 w-3.5 shrink-0 text-brand"
              aria-hidden="true"
            />
            <span className="truncate">{home.neighborhood}</span>
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {onEdit && (
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation()
                onEdit(home)
              }}
              aria-label={`Editar ${home.name}`}
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-600 hover:bg-stone-100 hover:text-brand cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
          {onDelete && (
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation()
                onDelete(home)
              }}
              aria-label={`Excluir ${home.name}`}
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-500 hover:border-red-200 hover:bg-red-50 hover:text-red-700 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
          <span
            className={`inline-flex shrink-0 items-center rounded-full border px-2.5 py-1 text-[11px] font-semibold tabular-nums ${
              freeSlots > 0
                ? 'border-brand-border bg-brand-soft text-brand'
                : 'border-stone-200 bg-stone-100 text-stone-600'
            }`}
          >
            {freeSlotsLabel}
          </span>
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-stone-700 tabular-nums">
            Capacidade: {home.occupied} de {home.capacity}
          </span>
          <span className="inline-flex items-center gap-1 font-semibold text-brand">
            <PawPrint className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Toque para alocar animal</span>
          </span>
        </div>

        <div
          className="h-2 w-full overflow-hidden rounded-full bg-stone-100"
          role="progressbar"
          aria-label={`Ocupação do ${home.name}`}
          aria-valuenow={home.occupied}
          aria-valuemin={0}
          aria-valuemax={home.capacity}
        >
          <div
            className={`h-full rounded-full transition-all ${
              freeSlots > 0 ? 'bg-brand' : 'bg-stone-400'
            }`}
            style={{ width: `${occupancyPercent}%` }}
          />
        </div>
      </div>

      <ul
        aria-label="Perfil de animais aceitos"
        className="flex flex-wrap gap-1.5"
      >
        {(home?.tags ?? []).map((tag) => (
          <li
            key={tag.label}
            className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
              tag.special
                ? 'border-amber-200 bg-amber-50 text-amber-800'
                : 'border-stone-200 bg-stone-50 text-stone-700'
            }`}
          >
            {tag.label}
          </li>
        ))}
      </ul>

      {allocatedAnimals.length > 0 && (
        <div className="space-y-2 rounded-xl border border-stone-200 bg-stone-50 p-3">
          <p className="text-[11px] font-semibold text-stone-700 tabular-nums">
            Animais alocados recentemente ({allocatedAnimals.length})
          </p>
          <ul className="space-y-2">
            {allocatedAnimals.map((allocation) => (
              <li
                key={allocation.id}
                className="space-y-2 rounded-xl border border-stone-200/90 bg-white p-2.5 text-xs"
              >
                <div className="flex items-center gap-2.5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-brand-soft text-brand">
                    {allocation.photo ? (
                      <img
                        src={allocation.photo}
                        alt={`Foto de ${allocation.name}`}
                        className="h-full w-full object-cover"
                        loading="lazy"
                      />
                    ) : (
                      <PawPrint className="h-4 w-4" aria-hidden="true" />
                    )}
                  </span>

                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold text-stone-900">
                      {allocation.name}
                    </p>
                    <p className="truncate text-[11px] font-medium text-stone-500">
                      {allocation.species}
                      {allocation.sex ? ` · ${allocation.sex}` : ''}
                      {allocation.size ? ` · ${allocation.size}` : ''}
                    </p>
                  </div>
                </div>

                {allocation.healthChecklist?.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {allocation.healthChecklist.map((item) => (
                      <span
                        key={item}
                        className="inline-flex items-center gap-1 rounded-full border border-brand-border bg-brand-soft px-2 py-0.5 text-[10px] font-semibold text-brand"
                      >
                        <ShieldCheck
                          className="h-3 w-3 shrink-0"
                          aria-hidden="true"
                        />
                        <span>{item}</span>
                      </span>
                    ))}
                  </div>
                )}

                {allocation.supplies && (
                  <p className="flex items-start gap-1.5 rounded-lg bg-stone-50 p-2 text-xs leading-relaxed text-stone-600">
                    <Package
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand"
                      aria-hidden="true"
                    />
                    <span>
                      <strong className="font-semibold text-stone-700">
                        Insumos:
                      </strong>{' '}
                      {allocation.supplies}
                    </span>
                  </p>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      <a
        href={buildWhatsAppUrl(home.whatsappNumber, home.name, ongName)}
        target="_blank"
        rel="noopener noreferrer"
        onClick={(event) => event.stopPropagation()}
        onKeyDown={(event) => event.stopPropagation()}
        aria-label={`Conversar no WhatsApp com ${home.name} pelo número ${home.phoneDisplay}`}
        className="flex w-full items-center justify-between gap-2 rounded-xl border border-brand-border bg-brand-soft px-3.5 py-2.5 text-sm font-semibold text-brand transition-colors hover:bg-brand hover:text-white active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
      >
        <span className="inline-flex items-center gap-2 tabular-nums">
          <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{home.phoneDisplay}</span>
        </span>
        <span className="inline-flex items-center gap-1 text-xs font-semibold">
          <span>WhatsApp</span>
          <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        </span>
      </a>
    </article>
  )
}
