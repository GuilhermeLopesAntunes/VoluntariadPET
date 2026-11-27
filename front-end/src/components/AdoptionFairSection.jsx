import { ArrowRight, PawPrint } from 'lucide-react'
import { PetFairCard } from './PetFairCard'

export function AdoptionFairSection({
  pets = [],
  onSelectPet,
  onViewAllAnimals,
}) {
  return (
    <section
      id="feira-adocao"
      aria-labelledby="fair-section-title"
      className="space-y-3"
    >
      <div className="flex items-center justify-between gap-2">
        <h2
          id="fair-section-title"
          className="text-base font-bold tracking-tight text-stone-900"
        >
          Na feira de adoção hoje
        </h2>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-border bg-brand-soft px-2.5 py-1 text-[11px] font-semibold text-brand">
          <span
            className="h-1.5 w-1.5 rounded-full bg-brand"
            aria-hidden="true"
          />
          Ao vivo
        </span>
      </div>

      {pets.length === 0 ? (
        <div className="space-y-3 rounded-2xl border border-stone-200/90 bg-white p-5 text-center shadow-2xs">
          <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-brand-soft text-brand">
            <PawPrint className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="space-y-1">
            <p className="text-sm font-bold text-stone-900">
              Todos os animais da feira foram adotados hoje!
            </p>
            <p className="text-xs leading-relaxed text-stone-500">
              Que alegria! Ainda temos outros animais acolhidos em lares
              temporários aguardando uma família responsável.
            </p>
          </div>
          {onViewAllAnimals && (
            <button
              type="button"
              onClick={onViewAllAnimals}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-brand px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-brand-hover cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              <span>Ver animais em lar temporário</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {pets.map((pet) => (
            <PetFairCard
              key={pet.id}
              photo={pet.photo}
              name={pet.name}
              age={pet.age}
              sex={pet.sex}
              extraInfo={pet.extraInfo}
              fairLocation={pet.fairLocation}
              onSelect={onSelectPet ? () => onSelectPet(pet) : undefined}
            />
          ))}
        </div>
      )}
    </section>
  )
}
