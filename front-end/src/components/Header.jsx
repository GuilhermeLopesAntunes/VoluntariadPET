import { Lock } from 'lucide-react'
import { DEFAULT_BRANDING_CONFIG } from '../data/brandingData'
import { BrandLogoIcon } from './OngBrandingPage'

export function Header({
  onOpenStaffLogin,
  branding = DEFAULT_BRANDING_CONFIG,
}) {
  return (
    <header className="flex items-center justify-between gap-3">
      <a
        href="#inicio"
        className="flex items-center gap-2.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand rounded-xl"
      >
        <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-brand text-white shadow-xs">
          <BrandLogoIcon
            iconName={branding?.iconName}
            customLogoUrl={branding?.customLogoUrl}
            className="h-5 w-5"
          />
        </span>
        <span className="text-lg font-extrabold tracking-tight text-stone-900">
          {branding?.ongName || 'VoluntariadPET'}
        </span>
      </a>

      <button
        type="button"
        onClick={onOpenStaffLogin}
        className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-sm font-semibold text-stone-700 shadow-2xs transition-colors hover:bg-stone-100 active:scale-[0.98] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
      >
        <Lock className="h-4 w-4 text-brand" aria-hidden="true" />
        <span>Equipe</span>
      </button>
    </header>
  )
}
