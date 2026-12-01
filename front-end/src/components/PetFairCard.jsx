import { ArrowRight, MapPin, PawPrint, ShieldCheck } from 'lucide-react'

export function PetFairCard({
  photo,
  name,
  age,
  sex,
  extraInfo,
  fairLocation,
  onSelect,
}) {
  const isInteractive = typeof onSelect === 'function'

  function handleKeyDown(event) {
    if (!isInteractive) return
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      onSelect()
    }
  }

  return (
    <article
      role={isInteractive ? 'button' : undefined}
      tabIndex={isInteractive ? 0 : undefined}
      onClick={isInteractive ? onSelect : undefined}
      onKeyDown={isInteractive ? handleKeyDown : undefined}
      aria-label={
        isInteractive ? `Ver história e adotar ${name}` : undefined
      }
      className={`flex gap-3.5 rounded-2xl border border-stone-200/90 bg-white p-3 shadow-2xs ${
        isInteractive
          ? 'group cursor-pointer transition-all hover:border-stone-300 hover:bg-stone-50/70 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand'
          : ''
      }`}
    >
      <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-stone-100 text-stone-400">
        {photo ? (
          <img
            src={photo}
            alt={`Foto de ${name}`}
            className="h-full w-full object-cover"
            loading="lazy"
          />
        ) : (
          <PawPrint className="h-8 w-8" aria-hidden="true" />
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col justify-between py-0.5">
        <div>
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="truncate text-base font-bold text-stone-900">
              {name}
            </h3>
          </div>
          <p className="text-xs font-medium text-stone-500">
            {age} - {sex}
          </p>
          <p className="mt-1.5 flex items-start gap-1 text-xs leading-snug text-stone-700">
            <ShieldCheck
              className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand"
              aria-hidden="true"
            />
            <span>{extraInfo}</span>
          </p>
        </div>

        <div className="mt-2 flex items-center justify-between gap-2">
          <p className="inline-flex min-w-0 items-center gap-1 text-xs font-semibold text-brand">
            <MapPin
              className="h-3.5 w-3.5 shrink-0 text-brand"
              aria-hidden="true"
            />
            <span className="truncate">{fairLocation}</span>
          </p>

          {isInteractive && (
            <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-stone-500 transition-colors group-hover:text-brand">
              <span>Ver história e adotar</span>
              <ArrowRight
                className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </span>
          )}
        </div>
      </div>
    </article>
  )
}
