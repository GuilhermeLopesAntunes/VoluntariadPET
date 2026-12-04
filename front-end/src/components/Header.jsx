import { useLocation, useNavigate } from 'react-router-dom'
import { Lock } from 'lucide-react'
import { DEFAULT_BRANDING_CONFIG } from '../data/brandingData'
import { BrandLogoIcon } from './BrandLogoIcon'

export function Header({
  onOpenStaffLogin,
  branding = DEFAULT_BRANDING_CONFIG,
}) {
  const navigate = useNavigate()
  const location = useLocation()

  function handleBrandClick() {
    if (location.pathname !== '/') {
      const params = new URLSearchParams(location.search)
      const ong = (params.get('ong') || params.get('tenant') || '').trim()
      navigate(ong ? `/?ong=${encodeURIComponent(ong)}` : '/')
    }
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <header className="flex items-center justify-between gap-3">
      <button
        type="button"
        onClick={handleBrandClick}
        className="flex min-w-0 items-center gap-2.5 rounded-xl text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand"
      >
        <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-brand text-white shadow-xs">
          <BrandLogoIcon
            iconName={branding?.iconName}
            customLogoUrl={branding?.customLogoUrl}
            className="h-5 w-5"
          />
        </span>
        <span className="truncate text-lg font-extrabold tracking-tight text-stone-900">
          {branding?.ongName || 'VoluntariadPET'}
        </span>
      </button>

      <button
        type="button"
        onClick={onOpenStaffLogin}
        className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-sm font-semibold text-stone-700 shadow-2xs transition-colors hover:bg-stone-100 active:scale-[0.98] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
      >
        <Lock className="h-4 w-4 text-brand" aria-hidden="true" />
        <span>Equipe</span>
      </button>
    </header>
  )
}
