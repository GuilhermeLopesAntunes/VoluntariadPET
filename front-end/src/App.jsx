import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useParams,
} from 'react-router-dom'
import { ArrowLeft, PawPrint } from 'lucide-react'
import { Header } from './components/Header'
import { HeroSection } from './components/HeroSection'
import { HelpSection } from './components/HelpSection'
import { AdoptionFairSection } from './components/AdoptionFairSection'
import { BottomNavBar } from './components/BottomNavBar'
import { StaffLoginPage } from './components/StaffLoginPage'
import { StaffMenuPage } from './components/StaffMenuPage'
import { FosterHomesPage } from './components/FosterHomesPage'
import { AdoptionFairQrPage } from './components/AdoptionFairQrPage'
import { FairPenScannedPage } from './components/FairPenScannedPage'
import { PostAdoptionAlertsPage } from './components/PostAdoptionAlertsPage'
import { MonthlyAccountabilityPage } from './components/MonthlyAccountabilityPage'
import { AdoptionJourneyPage } from './components/AdoptionJourneyPage'
import { BecomeFosterHomePage } from './components/BecomeFosterHomePage'
import { SponsorshipQuotasPage } from './components/SponsorshipQuotasPage'
import { RegisterRescuedAnimalPage } from './components/RegisterRescuedAnimalPage'
import { LaunchExpensePage } from './components/LaunchExpensePage'
import { TelegramBotConfigPage } from './components/TelegramBotConfigPage'
import { PublicAdoptionCatalogPage } from './components/PublicAdoptionCatalogPage'
import { OngBrandingPage } from './components/OngBrandingPage'
import { ToastBanner } from './components/ToastBanner'
import { DEFAULT_BRANDING_CONFIG } from './data/brandingData'
import { INITIAL_STAFF_PROFILE } from './data/staffMenuData'
import { INITIAL_RESCUED_ANIMALS } from './data/fosterHomesData'
import {
  api,
  getAuthSessionStorageKey,
  resolveActiveTenantId,
  setUnauthorizedHandler,
} from './services/api'
import { applyBrandColor, applySiteFavicon } from './theme'

const LEGACY_STORAGE_KEYS = [
  'voluntariadpet_v1_staffProfile',
  'voluntariadpet_v1_sosAlerts',
  'voluntariadpet_v1_recentChecks',
  'voluntariadpet_v1_fosterHomes',
  'voluntariadpet_v1_rescuedAnimals',
  'voluntariadpet_v1_fairPens',
  'voluntariadpet_v1_adoptedPets',
  'voluntariadpet_v1_sponsorshipQuotas',
  'voluntariadpet_v1_transparencyReports',
]

const STAFF_ONLY_VIEWS = new Set([
  'staff-menu',
  'register-animal',
  'launch-expense',
  'telegram-bot-config',
  'foster-homes',
  'fair-qr',
  'post-adoption-alerts',
  'ong-branding',
])

const ADMIN_ONLY_VIEWS = new Set([
  'launch-expense',
  'telegram-bot-config',
  'ong-branding',
])

const VIEW_PATHS = {
  home: '/',
  'public-adoption-catalog': '/adocao',
  'become-foster': '/lar-temporario',
  'sponsorship-quotas': '/apadrinhar',
  accountability: '/transparencia',
  'adoption-journey': '/pos-adocao',
  'staff-login': '/equipe/login',
  'staff-menu': '/equipe',
  'register-animal': '/equipe/animais',
  'foster-homes': '/equipe/lares',
  'fair-qr': '/equipe/feira-qr',
  'post-adoption-alerts': '/equipe/alertas',
  'launch-expense': '/equipe/despesas',
  'telegram-bot-config': '/equipe/telegram',
  'ong-branding': '/equipe/personalizar',
}

const LOCAL_PHOTO_BY_ANIMAL_ID = new Map(
  INITIAL_RESCUED_ANIMALS.map((a) => [a.id, a.photo]),
)

function hydratePhoto(record) {
  if (!record) return record
  const canonicalId = record.animalId || record.id
  return {
    ...record,
    photo: record.photo || LOCAL_PHOTO_BY_ANIMAL_ID.get(canonicalId) || null,
  }
}

function hydratePens(pens) {
  return (Array.isArray(pens) ? pens : []).map((pen) => ({
    ...pen,
    animals: (pen.animals ?? []).map(hydratePhoto),
  }))
}

function hydrateFosterHomes(homes) {
  return (Array.isArray(homes) ? homes : []).map((home) => ({
    ...home,
    allocatedAnimals: (home.allocatedAnimals ?? []).map(hydratePhoto),
  }))
}

function loadAuthSession() {
  if (typeof window === 'undefined') return null
  const key = getAuthSessionStorageKey()
  try {
    const raw = window.sessionStorage.getItem(key)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed?.token) {
      window.sessionStorage.removeItem(key)
      return null
    }
    return parsed
  } catch {
    return null
  }
}

function persistAuthSession(sessionData) {
  if (typeof window === 'undefined') return
  const key = getAuthSessionStorageKey()
  try {
    if (!sessionData) {
      window.sessionStorage.removeItem(key)
      return
    }
    // Não persiste foto Base64 pesada no sessionStorage (evita QuotaExceededError)
    const compact = {
      staffId: sessionData.staffId,
      name: sessionData.name,
      roles: sessionData.roles,
      systemRole: sessionData.systemRole || 'VOLUNTEER',
      whatsapp: sessionData.whatsapp || '',
      token: sessionData.token,
    }
    window.sessionStorage.setItem(key, JSON.stringify(compact))
  } catch {
    // ignore storage quota error
  }
}

function buildTenantQuerySuffix(search) {
  if (!search) return ''
  const params = new URLSearchParams(search)
  const ong = (params.get('ong') || params.get('tenant') || '').trim()
  return ong ? `?ong=${encodeURIComponent(ong)}` : ''
}

function FairPenRouteView({
  branding,
  onBack,
  onOpenCatalog,
  onAdoptAnimal,
  onOpenAdoptionJourney,
}) {
  const { baiaNumber } = useParams()
  // useParams() do react-router-dom v7 já entrega o parâmetro decodificado (evita URIError em %25)
  const decodedBaia = (baiaNumber || '').trim()
  const [scannedPenState, setScannedPenState] = useState({
    baia: decodedBaia,
    loading: Boolean(decodedBaia),
    pen: null,
    notFound: !decodedBaia,
  })

  useEffect(() => {
    if (!decodedBaia) return
    let cancelled = false

    api
      .getFairPenByNumber(decodedBaia)
      .then((pen) => {
        if (cancelled) return
        if (pen?.id) {
          setScannedPenState({
            baia: decodedBaia,
            loading: false,
            pen: { ...pen, animals: (pen.animals ?? []).map(hydratePhoto) },
            notFound: false,
          })
        } else {
          setScannedPenState({
            baia: decodedBaia,
            loading: false,
            pen: null,
            notFound: true,
          })
        }
      })
      .catch(() => {
        if (!cancelled) {
          setScannedPenState({
            baia: decodedBaia,
            loading: false,
            pen: null,
            notFound: true,
          })
        }
      })

    return () => {
      cancelled = true
    }
  }, [decodedBaia])

  const isLoading =
    Boolean(decodedBaia) &&
    (scannedPenState.loading || scannedPenState.baia !== decodedBaia)

  async function handleAdoptFromPen(pen, penAnimal, adopterInfo) {
    const result = await onAdoptAnimal(pen, penAnimal, adopterInfo)
    const canonicalAnimalId = penAnimal.animalId || penAnimal.id
    setScannedPenState((prev) =>
      prev.pen
        ? {
            ...prev,
            pen: {
              ...prev.pen,
              animals: (prev.pen.animals ?? []).filter(
                (item) =>
                  item.id !== penAnimal.id &&
                  item.id !== penAnimal.penAnimalId &&
                  item.animalId !== canonicalAnimalId,
              ),
            },
          }
        : prev,
    )
    return result
  }

  if (isLoading) {
    return (
      <div className="mx-auto flow-root min-h-dvh max-w-md">
        <div className="mx-[16px] my-[24px] flex min-h-[60dvh] flex-col items-center justify-center gap-3 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-soft text-brand">
            <PawPrint className="h-6 w-6 animate-pulse" aria-hidden="true" />
          </span>
          <p className="text-sm font-bold text-stone-800">
            Carregando Cercadinho #{decodedBaia}...
          </p>
          <p className="text-xs text-stone-500">
            Buscando animais disponíveis na feira em tempo real.
          </p>
        </div>
      </div>
    )
  }

  if (scannedPenState.notFound || !scannedPenState.pen) {
    return (
      <div className="mx-auto flow-root min-h-dvh max-w-md">
        <div className="mx-[16px] my-[24px] space-y-5">
          <header className="flex h-10 items-center">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-sm font-semibold text-stone-700 shadow-2xs hover:bg-stone-100 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              <ArrowLeft className="h-4 w-4 text-brand" aria-hidden="true" />
              <span>Voltar ao início</span>
            </button>
          </header>
          <section className="space-y-3 rounded-2xl border border-stone-200 bg-white p-6 text-center shadow-2xs">
            <h1 className="text-lg font-extrabold text-stone-900">
              Cercadinho #{decodedBaia} não encontrado
            </h1>
            <p className="text-sm text-stone-600">
              Este QR Code pode pertencer a uma baia encerrada ou inexistente
              nesta feira. Veja todos os animais disponíveis no catálogo.
            </p>
            <button
              type="button"
              onClick={onOpenCatalog}
              className="w-full rounded-xl bg-brand px-4 py-3 text-sm font-semibold text-white hover:bg-brand-hover cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              Ver catálogo completo de adoção
            </button>
          </section>
        </div>
      </div>
    )
  }

  return (
    <FairPenScannedPage
      key={decodedBaia}
      pen={scannedPenState.pen}
      branding={branding}
      onBack={onBack}
      onAdoptAnimal={handleAdoptFromPen}
      onOpenAdoptionJourney={onOpenAdoptionJourney}
    />
  )
}

async function fetchPublicSnapshot() {
  const [brandingRes, animalsRes, pensRes, quotasRes, reportsRes] =
    await Promise.all([
      api.getBrandingConfig().catch(() => null),
      api.listAnimals().catch(() => []),
      api.listFairPens().catch(() => []),
      api.listQuotas().catch(() => []),
      api.listTransparencyReports().catch(() => []),
    ])
  return { brandingRes, animalsRes, pensRes, quotasRes, reportsRes }
}

async function fetchStaffSnapshot() {
  const [meRes, fosterRes, adoptionsRes, checkInsRes, sosRes] =
    await Promise.all([
      api.getMyStaffProfile().catch(() => null),
      api.listFosterHomes().catch(() => []),
      api.listAdoptions().catch(() => []),
      api.listCheckIns().catch(() => []),
      api.listSosAlerts().catch(() => []),
    ])
  return { meRes, fosterRes, adoptionsRes, checkInsRes, sosRes }
}

function App() {
  const navigate = useNavigate()
  const location = useLocation()

  const activeTenantId = useMemo(
    () => resolveActiveTenantId(location.search),
    [location.search],
  )
  const tenantSearch = useMemo(
    () => buildTenantQuerySuffix(location.search),
    [location.search],
  )
  const withTenantSearch = useCallback(
    (path) => `${path}${tenantSearch}`,
    [tenantSearch],
  )

  const [staffSession, setStaffSession] = useState(() => loadAuthSession())
  const [homeTab, setHomeTab] = useState('inicio')
  const [isInitialLoading, setIsInitialLoading] = useState(true)
  const [toast, setToast] = useState(null)
  const unauthorizedHandlingRef = useRef(false)
  const staffSessionActiveRef = useRef(Boolean(loadAuthSession()?.token))

  const [staffProfile, setStaffProfile] = useState(() => {
    const saved = loadAuthSession()
    if (saved?.name) {
      return {
        id: saved.staffId || INITIAL_STAFF_PROFILE.id,
        name: saved.name,
        roles: saved.roles || INITIAL_STAFF_PROFILE.roles,
        systemRole: saved.systemRole || 'VOLUNTEER',
        photo: null,
      }
    }
    return { ...INITIAL_STAFF_PROFILE, systemRole: 'VOLUNTEER' }
  })
  const [sosAlerts, setSosAlerts] = useState([])
  const [recentChecks, setRecentChecks] = useState([])
  const [fosterHomes, setFosterHomes] = useState([])
  const [rescuedAnimals, setRescuedAnimals] = useState([])
  const [fairPens, setFairPens] = useState([])
  const [adoptedPets, setAdoptedPets] = useState([])
  const [sponsorshipQuotas, setSponsorshipQuotas] = useState([])
  const [transparencyReports, setTransparencyReports] = useState([])
  const [branding, setBranding] = useState(DEFAULT_BRANDING_CONFIG)

  const [catalogInitialAnimalId, setCatalogInitialAnimalId] = useState(null)
  const [accountabilityReturnView, setAccountabilityReturnView] =
    useState('home')
  const [journeyReturnView, setJourneyReturnView] = useState('home')
  const [journeyPetName, setJourneyPetName] = useState('')
  const [sponsorshipReturnView, setSponsorshipReturnView] = useState('home')

  const toastTimerRef = useRef(null)

  const activeTab = useMemo(() => {
    if (location.pathname.startsWith('/adocao')) return 'adotar'
    if (location.pathname.startsWith('/transparencia')) return 'transparencia'
    return homeTab
  }, [location.pathname, homeTab])

  const showToast = useCallback((message, type = 'success') => {
    if (!message) return
    setToast({ message, type })
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current)
    }
    toastTimerRef.current = setTimeout(() => {
      setToast(null)
    }, 4500)
  }, [])

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    }
  }, [])

  const applyPublicSnapshot = useCallback((snapshot) => {
    const { brandingRes, animalsRes, pensRes, quotasRes, reportsRes } = snapshot

    if (brandingRes?.ongName) {
      setBranding(brandingRes)
      if (brandingRes.primaryColor) {
        applyBrandColor(brandingRes.primaryColor)
      }
      applySiteFavicon({
        customLogoUrl: brandingRes.customLogoUrl,
        iconName: brandingRes.iconName,
        primaryColor: brandingRes.primaryColor,
      })
      document.title = brandingRes.ongName
    }

    if (Array.isArray(animalsRes)) {
      setRescuedAnimals(animalsRes.map(hydratePhoto))
    }
    if (Array.isArray(pensRes)) {
      setFairPens(hydratePens(pensRes))
    }
    if (Array.isArray(quotasRes)) {
      setSponsorshipQuotas(quotasRes)
    }
    if (Array.isArray(reportsRes)) {
      setTransparencyReports(reportsRes)
    }
  }, [])

  const applyStaffSnapshot = useCallback((snapshot) => {
    const { meRes, fosterRes, adoptionsRes, checkInsRes, sosRes } = snapshot

    if (meRes?.name) {
      setStaffProfile({
        id: meRes.id,
        name: meRes.name,
        roles: meRes.roles,
        systemRole: meRes.systemRole || 'VOLUNTEER',
        photo: meRes.photoUrl ?? null,
      })
      setStaffSession((prev) => {
        if (!prev) return prev
        const synced = {
          ...prev,
          staffId: meRes.id,
          name: meRes.name,
          roles: meRes.roles,
          systemRole: meRes.systemRole || prev.systemRole || 'VOLUNTEER',
        }
        persistAuthSession(synced)
        return synced
      })
    }

    if (Array.isArray(fosterRes)) {
      setFosterHomes(hydrateFosterHomes(fosterRes))
    }
    if (Array.isArray(adoptionsRes)) {
      setAdoptedPets(adoptionsRes.map(hydratePhoto))
    }
    if (Array.isArray(checkInsRes)) {
      setRecentChecks(checkInsRes)
    }
    if (Array.isArray(sosRes)) {
      setSosAlerts(sosRes)
    }
  }, [])

  const syncAllFromBackend = useCallback(
    async (hasStaffToken) => {
      const pub = await fetchPublicSnapshot()
      applyPublicSnapshot(pub)
      if (hasStaffToken) {
        const staff = await fetchStaffSnapshot()
        applyStaffSnapshot(staff)
      }
    },
    [applyPublicSnapshot, applyStaffSnapshot],
  )

  // Handler global para 401 Unauthorized (sessão expirada ou revogada no back-end)
  useEffect(() => {
    setUnauthorizedHandler((msg) => {
      if (unauthorizedHandlingRef.current) return
      unauthorizedHandlingRef.current = true
      staffSessionActiveRef.current = false
      setStaffSession(null)
      persistAuthSession(null)
      setFosterHomes([])
      setAdoptedPets([])
      setSosAlerts([])
      setRecentChecks([])
      // Só redireciona para /equipe/login e exibe toast se o usuário estiver na área da equipe
      if (location.pathname.startsWith('/equipe')) {
        navigate(withTenantSearch('/equipe/login'), { replace: true })
        showToast(
          msg || 'Sua sessão expirou ou foi encerrada. Faça login novamente.',
          'error',
        )
      }
      setTimeout(() => {
        unauthorizedHandlingRef.current = false
      }, 1500)
    })
    return () => setUnauthorizedHandler(null)
  }, [location.pathname, navigate, showToast, withTenantSearch])

  // Carga inicial e recarga automática se o tenant (?ong=) mudar na mesma aba
  useEffect(() => {
    let cancelled = false
    if (typeof window !== 'undefined') {
      LEGACY_STORAGE_KEYS.forEach((key) => {
        try {
          window.localStorage.removeItem(key)
        } catch {
          // ignore
        }
      })
    }

    const tenantSession = loadAuthSession()
    const hasToken = Boolean(tenantSession?.token)
    staffSessionActiveRef.current = hasToken

    fetchPublicSnapshot()
      .then((pub) => {
        if (cancelled) return
        setStaffSession(tenantSession)
        applyPublicSnapshot(pub)
        if (hasToken) {
          return fetchStaffSnapshot().then((staff) => {
            if (!cancelled && staffSessionActiveRef.current) {
              applyStaffSnapshot(staff)
            }
          })
        }
        setFosterHomes([])
        setAdoptedPets([])
        setSosAlerts([])
        setRecentChecks([])
        return null
      })
      .finally(() => {
        if (!cancelled) {
          setIsInitialLoading(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [activeTenantId, applyPublicSnapshot, applyStaffSnapshot])

  // Redirecionamento compatível para QR Codes legados /?baia=XX -> /feira/baia/XX (preservando ?ong=)
  useEffect(() => {
    if (location.pathname !== '/') return
    const params = new URLSearchParams(location.search)
    const baiaParam = params.get('baia')?.trim()
    if (baiaParam) {
      navigate(
        withTenantSearch(`/feira/baia/${encodeURIComponent(baiaParam)}`),
        { replace: true },
      )
    }
  }, [location.pathname, location.search, navigate, withTenantSearch])

  const staffRole =
    staffSession?.systemRole || staffProfile.systemRole || 'VOLUNTEER'
  const isStaffAdmin = staffRole === 'ADMIN'

  const navigateToView = useCallback(
    (nextView, { replace = false } = {}) => {
      let guardedView = nextView
      if (STAFF_ONLY_VIEWS.has(nextView) && !staffSession?.token) {
        guardedView = 'staff-login'
      } else if (ADMIN_ONLY_VIEWS.has(nextView) && !isStaffAdmin) {
        showToast('Permissão restrita a administradores da ONG.', 'error')
        guardedView = 'staff-menu'
      }
      const targetPath = VIEW_PATHS[guardedView] || '/'
      if (location.pathname !== targetPath) {
        navigate(withTenantSearch(targetPath), { replace })
      }
      window.scrollTo({ top: 0, behavior: 'smooth' })
    },
    [
      isStaffAdmin,
      location.pathname,
      navigate,
      showToast,
      staffSession?.token,
      withTenantSearch,
    ],
  )

  async function handleResetDemoData() {
    try {
      await api.resetDemoData()
      await syncAllFromBackend(Boolean(staffSession?.token))
      showToast('Dados iniciais de demonstração restaurados com sucesso.')
    } catch (err) {
      showToast(
        err?.message || 'Não foi possível restaurar os dados iniciais.',
        'error',
      )
      throw err
    }
  }

  // Catálogo público unificado (memoizado)
  const { catalogAnimals, homeFairPets } = useMemo(() => {
    const adoptedIdSet = new Set(
      adoptedPets.map((item) => item.animalId || item.id),
    )

    const fosterByAnimalId = new Map()
    fosterHomes.forEach((home) => {
      ;(home.allocatedAnimals ?? []).forEach((alloc) => {
        fosterByAnimalId.set(alloc.animalId || alloc.id, home)
      })
    })

    const catalog = []
    const seenIds = new Set()

    fairPens.forEach((pen) => {
      const penTitle = pen.name
        ? `Cercadinho #${pen.number} • ${pen.name}`
        : `Cercadinho #${pen.number}`
      pen.animals.forEach((penAnimal) => {
        const canonicalId = penAnimal.animalId || penAnimal.id
        if (adoptedIdSet.has(canonicalId) || seenIds.has(canonicalId)) return
        seenIds.add(canonicalId)
        catalog.push({
          id: canonicalId,
          animalId: canonicalId,
          penAnimalId: penAnimal.id,
          photo: penAnimal.photo,
          name: penAnimal.name,
          species: penAnimal.species,
          sex: penAnimal.sex,
          size: penAnimal.size,
          weight: penAnimal.weight ?? '',
          story: penAnimal.story ?? '',
          healthChecklist: penAnimal.healthChecklist ?? [],
          differentiation: penAnimal.differentiation ?? '',
          locationLabel: penTitle,
          isAtFair: true,
          pen,
        })
      })
    })

    rescuedAnimals.forEach((basePet) => {
      if (adoptedIdSet.has(basePet.id) || seenIds.has(basePet.id)) return
      seenIds.add(basePet.id)
      const allocatedHome = fosterByAnimalId.get(basePet.id)
      const locationLabel = allocatedHome
        ? `${allocatedHome.name} (${allocatedHome.neighborhood})`
        : 'Acolhido em Lar Temporário da ONG'

      catalog.push({
        id: basePet.id,
        animalId: basePet.id,
        photo: basePet.photo ?? null,
        name: basePet.name,
        species: basePet.species,
        sex: basePet.sex,
        size: basePet.size,
        weight: basePet.weight ?? '',
        story: basePet.story ?? '',
        healthChecklist: basePet.healthChecklist ?? [],
        differentiation: '',
        locationLabel,
        isAtFair: false,
        pen: null,
      })
    })

    const fairCards = catalog
      .filter((animal) => animal.isAtFair)
      .map((animal) => ({
        id: animal.id,
        animalId: animal.animalId,
        photo: animal.photo,
        name: animal.name,
        age: animal.weight || animal.size || animal.species,
        sex: animal.sex,
        extraInfo:
          animal.healthChecklist?.length > 0
            ? animal.healthChecklist.slice(0, 2).join(' · ')
            : animal.differentiation || 'Avaliação veterinária em dia',
        fairLocation: animal.differentiation
          ? `${animal.locationLabel} (${animal.differentiation})`
          : animal.locationLabel,
        catalogRecord: animal,
      }))

    return { catalogAnimals: catalog, homeFairPets: fairCards }
  }, [adoptedPets, fairPens, fosterHomes, rescuedAnimals])

  function scrollToSection(sectionId) {
    const element = document.getElementById(sectionId)
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  function handleOpenCatalog(initialAnimal = null) {
    setCatalogInitialAnimalId(initialAnimal ? initialAnimal.id : null)
    navigateToView('public-adoption-catalog')
  }

  function handleTabChange(tabId) {
    if (tabId === 'inicio') {
      setHomeTab('inicio')
      if (location.pathname !== '/') {
        navigateToView('home')
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' })
      }
    } else if (tabId === 'adotar') {
      handleOpenCatalog(null)
    } else if (tabId === 'ajudar') {
      setHomeTab('ajudar')
      if (location.pathname !== '/') {
        navigateToView('home')
      }
      setTimeout(() => scrollToSection('ajudar'), 60)
    } else if (tabId === 'transparencia') {
      handleOpenAccountability('home')
    }
  }

  function handleOpenStaffArea() {
    navigateToView(staffSession?.token ? 'staff-menu' : 'staff-login')
  }

  async function handleStaffLoginSuccess(sessionData) {
    staffSessionActiveRef.current = true
    setStaffSession(sessionData)
    persistAuthSession(sessionData)
    if (sessionData?.name) {
      setStaffProfile({
        id: sessionData.staffId || INITIAL_STAFF_PROFILE.id,
        name: sessionData.name,
        roles: sessionData.roles || INITIAL_STAFF_PROFILE.roles,
        systemRole: sessionData.systemRole || 'VOLUNTEER',
        photo: sessionData.photo ?? null,
      })
    }
    navigate(withTenantSearch('/equipe'), { replace: true })
    window.scrollTo({ top: 0, behavior: 'smooth' })
    const staffSnap = await fetchStaffSnapshot()
    if (staffSessionActiveRef.current) {
      applyStaffSnapshot(staffSnap)
    }
  }

  async function handleUpdateStaffProfile(nextProfile) {
    try {
      const saved = await api.updateStaffProfile(nextProfile.id, {
        name: nextProfile.name,
        roles: nextProfile.roles,
        photoUrl: nextProfile.photo === null ? '' : nextProfile.photo,
      })
      const resolved = {
        id: saved?.id || nextProfile.id,
        name: saved?.name || nextProfile.name,
        roles: saved?.roles || nextProfile.roles,
        systemRole: saved?.systemRole || staffProfile.systemRole,
        photo: saved?.photoUrl ?? nextProfile.photo ?? null,
      }
      setStaffProfile(resolved)
      if (staffSession) {
        const updatedSession = {
          ...staffSession,
          name: resolved.name,
          roles: resolved.roles,
          systemRole: resolved.systemRole,
        }
        setStaffSession(updatedSession)
        persistAuthSession(updatedSession)
      }
      showToast('Perfil atualizado com sucesso.')
    } catch (err) {
      showToast(
        err?.message || 'Não foi possível atualizar seu perfil.',
        'error',
      )
      throw err
    }
  }

  function handleStaffLogout() {
    staffSessionActiveRef.current = false
    setStaffSession(null)
    persistAuthSession(null)
    setFosterHomes([])
    setAdoptedPets([])
    setSosAlerts([])
    setRecentChecks([])
    setHomeTab('inicio')
    navigate(withTenantSearch('/'), { replace: true })
  }

  function handleOpenAccountability(returnView = 'home') {
    setAccountabilityReturnView(returnView)
    navigateToView('accountability')
  }

  function handleBackFromAccountability() {
    navigateToView(accountabilityReturnView)
    if (accountabilityReturnView === 'home') {
      setHomeTab('inicio')
    }
  }

  function handleOpenAdoptionJourney(returnView = 'home', petName = '') {
    setJourneyReturnView(returnView)
    setJourneyPetName(petName)
    navigateToView('adoption-journey')
  }

  function handleBackFromAdoptionJourney() {
    navigateToView(journeyReturnView)
    if (journeyReturnView === 'home') {
      setHomeTab('inicio')
    }
  }

  async function handleAddPetCheckIn(newCheck) {
    try {
      const saved = await api.createCheckIn({
        petName: newCheck.petName,
        tutorName: newCheck.tutorName,
        adoptionDay: newCheck.adoptionDay,
        statusBadge: newCheck.statusBadge,
        isAttention: Boolean(newCheck.isAttention),
        highlights: Array.isArray(newCheck.highlights)
          ? newCheck.highlights
          : [],
        photo: newCheck.photo,
        note: newCheck.note,
      })
      if (saved?.id) {
        setRecentChecks((prev) => [saved, ...prev])
      }
      showToast('Check-in enviado para a equipe da ONG!')
      return saved
    } catch (err) {
      showToast(err?.message || 'Não foi possível enviar o check-in.', 'error')
      throw err
    }
  }

  async function handleAddRealSosAlert(newSos) {
    try {
      const saved = await api.createSosAlert({
        petName: newSos.petName,
        tutorName: newSos.tutorName,
        phoneDisplay: newSos.phoneDisplay,
        adoptionDay: newSos.adoptionDay || 3,
        crisisCategory: newSos.crisisCategory || 'SOS Pré-Devolução',
        reason: newSos.reason,
        triedAutomatedGuidance: Boolean(newSos.triedAutomatedGuidance),
      })
      if (saved?.id) {
        setSosAlerts((prev) => [saved, ...prev])
      }
      showToast('Alerta SOS enviado! A equipe entrará em contato em breve.')
      return saved
    } catch (err) {
      showToast(err?.message || 'Não foi possível enviar o alerta SOS.', 'error')
      throw err
    }
  }

  async function handleResolveSosAlert(alertId) {
    try {
      await api.resolveSosAlert(alertId)
      setSosAlerts((prev) => prev.filter((item) => item.id !== alertId))
      const list = await api.listCheckIns().catch(() => null)
      if (Array.isArray(list)) setRecentChecks(list)
      showToast('Alerta SOS marcado como acolhido.')
    } catch (err) {
      showToast(
        err?.message || 'Não foi possível resolver o alerta SOS.',
        'error',
      )
    }
  }

  async function handleDeleteSosAlert(alertId) {
    try {
      await api.deleteSosAlert(alertId)
      setSosAlerts((prev) => prev.filter((item) => item.id !== alertId))
      showToast('Alerta SOS excluído.')
    } catch (err) {
      showToast(
        err?.message || 'Não foi possível excluir o alerta SOS.',
        'error',
      )
    }
  }

  async function handleDeleteCheckIn(checkInId) {
    try {
      await api.deleteCheckIn(checkInId)
      setRecentChecks((prev) => prev.filter((item) => item.id !== checkInId))
      showToast('Check-in excluído.')
    } catch (err) {
      showToast(err?.message || 'Não foi possível excluir o check-in.', 'error')
    }
  }

  async function handleRegisterFosterHome(newHome) {
    try {
      const saved = await api.createFosterHome({
        name: newHome.name,
        volunteerName: newHome.volunteerName,
        neighborhood: newHome.neighborhood,
        capacity: newHome.capacity,
        isSpecial: newHome.isSpecial,
        tags: newHome.tags,
        phoneDisplay: newHome.phoneDisplay,
        whatsappNumber: newHome.whatsappNumber,
        notes: newHome.notes,
      })
      if (saved?.id) {
        setFosterHomes((prev) => [hydrateFosterHomes([saved])[0], ...prev])
      }
      showToast('Lar Temporário cadastrado com sucesso!')
      return saved
    } catch (err) {
      showToast(
        err?.message || 'Não foi possível cadastrar o Lar Temporário.',
        'error',
      )
      throw err
    }
  }

  function handleOpenSponsorshipQuotas(returnView = 'home') {
    setSponsorshipReturnView(returnView)
    navigateToView('sponsorship-quotas')
  }

  function handleBackFromSponsorshipQuotas() {
    navigateToView(sponsorshipReturnView)
    if (sponsorshipReturnView === 'home') {
      setHomeTab('inicio')
    }
  }

  async function handleSponsorQuota(quotaId, sponsorRecord) {
    try {
      const savedQuota = await api.sponsorQuota(quotaId, {
        name: sponsorRecord.name,
        phone: sponsorRecord.phone,
        quantity: sponsorRecord.quantity,
        frequency: sponsorRecord.frequency,
      })
      if (savedQuota?.id) {
        setSponsorshipQuotas((prev) =>
          prev.map((q) => (q.id === savedQuota.id ? savedQuota : q)),
        )
      }
      const reps = await api.listTransparencyReports().catch(() => null)
      if (Array.isArray(reps)) {
        setTransparencyReports(reps)
      }
      showToast('Apadrinhamento registrado com sucesso!')
      return savedQuota
    } catch (err) {
      showToast(
        err?.message || 'Não foi possível registrar o apadrinhamento.',
        'error',
      )
      throw err
    }
  }

  async function handleCreateQuota(newQuota) {
    try {
      const saved = await api.createQuota(newQuota)
      if (saved?.id) {
        setSponsorshipQuotas((prev) => [saved, ...prev])
      }
      showToast('Campanha de apadrinhamento criada!')
      return saved
    } catch (err) {
      showToast(err?.message || 'Não foi possível criar a campanha.', 'error')
      throw err
    }
  }

  async function handleUpdateQuota(quotaId, updatedQuota) {
    try {
      const saved = await api.updateQuota(quotaId, updatedQuota)
      if (saved?.id) {
        setSponsorshipQuotas((prev) =>
          prev.map((q) => (q.id === saved.id ? saved : q)),
        )
      }
      showToast('Campanha atualizada com sucesso!')
      return saved
    } catch (err) {
      showToast(
        err?.message || 'Não foi possível atualizar a campanha.',
        'error',
      )
      throw err
    }
  }

  async function handleDeleteQuota(quotaId) {
    try {
      await api.deleteQuota(quotaId)
      setSponsorshipQuotas((prev) => prev.filter((q) => q.id !== quotaId))
      showToast('Campanha excluída.')
    } catch (err) {
      showToast(err?.message || 'Não foi possível excluir a campanha.', 'error')
    }
  }

  async function handleRegisterRescuedAnimal(newAnimal) {
    try {
      const saved = await api.createAnimal({
        name: newAnimal.name,
        species: newAnimal.species,
        sex: newAnimal.sex,
        size: newAnimal.size,
        weight: newAnimal.weight,
        photo: newAnimal.photo,
        story: newAnimal.story,
        healthChecklist: newAnimal.healthChecklist,
      })
      if (saved?.id) {
        setRescuedAnimals((prev) => [hydratePhoto(saved), ...prev])
      }
      showToast('Animal resgatado cadastrado com sucesso!')
      return saved
    } catch (err) {
      showToast(
        err?.message || 'Não foi possível cadastrar o animal resgatado.',
        'error',
      )
      throw err
    }
  }

  async function handleUpdateRescuedAnimal(animalId, updatedAnimal) {
    try {
      // Evita salvar URL efêmera do build/dev Vite (/assets/... ou /src/assets/...) no MySQL;
      // se o usuário removeu a foto (null), envia '' para limpar explicitamente no back-end.
      let safePhoto
      if (updatedAnimal.photo === null) {
        safePhoto = ''
      } else if (
        typeof updatedAnimal.photo === 'string' &&
        (updatedAnimal.photo.startsWith('/assets/') ||
          updatedAnimal.photo.startsWith('/src/assets/'))
      ) {
        safePhoto = null
      } else {
        safePhoto = updatedAnimal.photo
      }

      const saved = await api.updateAnimal(animalId, {
        ...updatedAnimal,
        photo: safePhoto,
      })
      const hydrated = hydratePhoto(saved)
      setRescuedAnimals((prev) =>
        prev.map((a) => (a.id === hydrated.id ? hydrated : a)),
      )
      setFairPens((prev) =>
        prev.map((pen) => ({
          ...pen,
          animals: (pen.animals ?? []).map((pa) =>
            pa.animalId === animalId || pa.id === animalId
              ? {
                  ...pa,
                  name: hydrated.name,
                  species: hydrated.species,
                  sex: hydrated.sex,
                  size: hydrated.size,
                  weight: hydrated.weight,
                  photo: hydrated.photo,
                  story: hydrated.story,
                  healthChecklist: hydrated.healthChecklist,
                }
              : pa,
          ),
        })),
      )
      setFosterHomes((prev) =>
        prev.map((home) => ({
          ...home,
          allocatedAnimals: (home.allocatedAnimals ?? []).map((alloc) =>
            alloc.animalId === animalId || alloc.id === animalId
              ? {
                  ...alloc,
                  name: hydrated.name,
                  species: hydrated.species,
                  sex: hydrated.sex,
                  size: hydrated.size,
                  weight: hydrated.weight,
                  photo: hydrated.photo,
                  story: hydrated.story,
                  healthChecklist: hydrated.healthChecklist,
                }
              : alloc,
          ),
        })),
      )
      showToast('Cadastro do animal atualizado!')
      return hydrated
    } catch (err) {
      showToast(err?.message || 'Não foi possível atualizar o animal.', 'error')
      throw err
    }
  }

  async function handleDeleteRescuedAnimal(animalId) {
    try {
      await api.deleteAnimal(animalId)
      setRescuedAnimals((prev) => prev.filter((a) => a.id !== animalId))
      setFairPens((prev) =>
        prev.map((pen) => ({
          ...pen,
          animals: pen.animals.filter(
            (pa) => pa.animalId !== animalId && pa.id !== animalId,
          ),
        })),
      )
      setFosterHomes((prev) =>
        prev.map((home) => {
          const currentAlloc = home.allocatedAnimals ?? []
          const hasPet = currentAlloc.some(
            (item) => item.animalId === animalId || item.id === animalId,
          )
          if (!hasPet) return home
          return {
            ...home,
            occupied: Math.max(0, home.occupied - 1),
            allocatedAnimals: currentAlloc.filter(
              (item) => item.animalId !== animalId && item.id !== animalId,
            ),
          }
        }),
      )
      showToast('Animal removido da base da ONG.')
    } catch (err) {
      showToast(err?.message || 'Não foi possível excluir o animal.', 'error')
    }
  }

  async function handleSaveBranding(nextBranding) {
    try {
      const saved = await api.updateBrandingConfig(nextBranding)
      const resolved = saved?.ongName ? saved : nextBranding
      setBranding(resolved)
      if (resolved?.primaryColor) {
        applyBrandColor(resolved.primaryColor)
      }
      applySiteFavicon({
        customLogoUrl: resolved?.customLogoUrl,
        iconName: resolved?.iconName,
        primaryColor: resolved?.primaryColor,
      })
      if (resolved?.ongName) {
        document.title = resolved.ongName
      }
      showToast('Identidade visual da ONG salva!')
      return resolved
    } catch (err) {
      showToast(
        err?.message || 'Não foi possível salvar a personalização da ONG.',
        'error',
      )
      throw err
    }
  }

  async function handleAddExpenseToReport(
    monthId,
    newExpense,
    isTelegramSimulation = false,
  ) {
    try {
      const updatedReport = isTelegramSimulation
        ? await api.simulateTelegramOcr()
        : await api.launchExpense({
            monthId,
            date: newExpense.date,
            categoryKey: newExpense.categoryKey,
            title: newExpense.title,
            supplier: newExpense.supplier,
            supplierCnpj: newExpense.supplierCnpj,
            invoiceCode: newExpense.invoiceCode,
            destination: newExpense.destination,
            amount: newExpense.amount,
            verifiedBy: newExpense.verifiedBy,
            receiptPhoto: newExpense.receiptPhoto,
            receiptItems: newExpense.receiptItems,
            sourceChannel: 'ADMIN_MANUAL',
          })
      if (updatedReport?.id) {
        setTransparencyReports((prev) =>
          prev.map((r) => (r.id === updatedReport.id ? updatedReport : r)),
        )
      }
      showToast('Despesa publicada na prestação de contas!')
      return updatedReport
    } catch (err) {
      showToast(err?.message || 'Não foi possível lançar a despesa.', 'error')
      throw err
    }
  }

  async function handleCreateReportMonth(payload) {
    try {
      const created = await api.createTransparencyMonth(payload)
      if (created?.id) {
        setTransparencyReports((prev) => {
          const withoutDup = prev.filter((r) => r.id !== created.id)
          return [created, ...withoutDup].sort((a, b) =>
            b.id.localeCompare(a.id),
          )
        })
        showToast(`Competência ${created.shortLabel} criada!`)
        return created
      }
      return null
    } catch (err) {
      showToast(
        err?.message || 'Não foi possível criar o mês contábil.',
        'error',
      )
      throw err
    }
  }

  async function handleUpdateExpense(monthId, expenseId, updatedExpense) {
    try {
      const updatedReport = await api.updateExpense(expenseId, {
        monthId,
        date: updatedExpense.date,
        categoryKey: updatedExpense.categoryKey,
        title: updatedExpense.title,
        supplier: updatedExpense.supplier,
        supplierCnpj: updatedExpense.supplierCnpj,
        invoiceCode: updatedExpense.invoiceCode,
        destination: updatedExpense.destination,
        amount: updatedExpense.amount,
        verifiedBy: updatedExpense.verifiedBy,
        receiptPhoto:
          updatedExpense.receiptPhoto === null
            ? ''
            : updatedExpense.receiptPhoto,
        receiptItems: updatedExpense.receiptItems,
        sourceChannel: 'ADMIN_MANUAL',
      })
      if (updatedReport?.id) {
        setTransparencyReports((prev) =>
          prev.map((r) => (r.id === updatedReport.id ? updatedReport : r)),
        )
      }
      showToast('Despesa atualizada!')
      return updatedReport
    } catch (err) {
      showToast(
        err?.message || 'Não foi possível atualizar a despesa.',
        'error',
      )
      throw err
    }
  }

  async function handleDeleteExpense(_monthId, expenseId) {
    try {
      const updatedReport = await api.deleteExpense(expenseId)
      if (updatedReport?.id) {
        setTransparencyReports((prev) =>
          prev.map((r) => (r.id === updatedReport.id ? updatedReport : r)),
        )
      }
      showToast('Despesa excluída e saldo recalculado.')
    } catch (err) {
      showToast(err?.message || 'Não foi possível excluir a despesa.', 'error')
    }
  }

  async function handleAddIncome(monthId, newIncome) {
    try {
      const updatedReport = await api.launchIncome({
        monthId,
        date: newIncome.date,
        source: newIncome.source,
        note: newIncome.note,
        amount: newIncome.amount,
      })
      if (updatedReport?.id) {
        setTransparencyReports((prev) =>
          prev.map((r) => (r.id === updatedReport.id ? updatedReport : r)),
        )
      }
      showToast('Entrada registrada na prestação de contas!')
      return updatedReport
    } catch (err) {
      showToast(err?.message || 'Não foi possível lançar a entrada.', 'error')
      throw err
    }
  }

  async function handleUpdateIncome(monthId, incomeId, updatedIncome) {
    try {
      const updatedReport = await api.updateIncome(incomeId, {
        monthId,
        date: updatedIncome.date,
        source: updatedIncome.source,
        note: updatedIncome.note,
        amount: updatedIncome.amount,
      })
      if (updatedReport?.id) {
        setTransparencyReports((prev) =>
          prev.map((r) => (r.id === updatedReport.id ? updatedReport : r)),
        )
      }
      showToast('Entrada atualizada!')
      return updatedReport
    } catch (err) {
      showToast(
        err?.message || 'Não foi possível atualizar a entrada.',
        'error',
      )
      throw err
    }
  }

  async function handleDeleteIncome(_monthId, incomeId) {
    try {
      const updatedReport = await api.deleteIncome(incomeId)
      if (updatedReport?.id) {
        setTransparencyReports((prev) =>
          prev.map((r) => (r.id === updatedReport.id ? updatedReport : r)),
        )
      }
      showToast('Entrada excluída e saldo recalculado.')
    } catch (err) {
      showToast(err?.message || 'Não foi possível excluir a entrada.', 'error')
    }
  }

  // Adoção unificada: aguarda confirmação e protocolo real do MySQL
  async function handleUnifiedAdoptAnimal(
    animalRecord,
    adopterInfo,
    originPen = null,
  ) {
    const canonicalAnimalId = animalRecord.animalId || animalRecord.id
    const resolvedPen = originPen || animalRecord.pen || null

    const penLabel = resolvedPen
      ? resolvedPen.name
        ? `Cercadinho ${resolvedPen.number} · ${resolvedPen.name}`
        : `Cercadinho ${resolvedPen.number}`
      : animalRecord.locationLabel ||
        `Catálogo Público ${branding?.ongName || 'VoluntariadPET'}`

    try {
      const savedAdoption = await api.confirmAdoption({
        animalId: canonicalAnimalId,
        penId: resolvedPen?.id ?? null,
        originLocationLabel: penLabel,
        differentiation:
          animalRecord.differentiation ||
          'Identificado na ficha oficial da ONG',
        adopterName: adopterInfo.adopterName,
        adopterCpf: adopterInfo.adopterCpf,
        adopterPhone: adopterInfo.adopterPhone,
        adopterAddress: adopterInfo.adopterAddress,
        signatureDataUrl: adopterInfo.signatureDataUrl ?? null,
        verificationHash: adopterInfo.verificationHash,
        comfortAnswers: adopterInfo.comfortAnswers ?? null,
      })

      const hydratedAdoption = hydratePhoto(savedAdoption)
      setAdoptedPets((prev) => [hydratedAdoption, ...prev])

      // Remover animal adotado de rescuedAnimals, fairPens e fosterHomes
      setRescuedAnimals((prev) =>
        prev.filter((a) => a.id !== canonicalAnimalId),
      )
      setFairPens((prev) =>
        prev.map((pen) => ({
          ...pen,
          animals: pen.animals.filter(
            (item) =>
              item.id !== animalRecord.id &&
              item.id !== animalRecord.penAnimalId &&
              item.animalId !== canonicalAnimalId,
          ),
        })),
      )
      setFosterHomes((prev) =>
        prev.map((home) => {
          const currentAlloc = home.allocatedAnimals ?? []
          const hasPet = currentAlloc.some(
            (item) =>
              item.animalId === canonicalAnimalId ||
              item.id === canonicalAnimalId,
          )
          if (!hasPet) return home
          return {
            ...home,
            occupied: Math.max(0, home.occupied - 1),
            allocatedAnimals: currentAlloc.filter(
              (item) =>
                item.animalId !== canonicalAnimalId &&
                item.id !== canonicalAnimalId,
            ),
          }
        }),
      )

      return {
        protocol: savedAdoption?.term?.protocol || '',
        verificationHash: savedAdoption?.term?.verificationHash || '',
      }
    } catch (err) {
      showToast(err?.message || 'Não foi possível confirmar a adoção.', 'error')
      throw err
    }
  }

  function handleBackToStaffMenu() {
    navigateToView('staff-menu')
  }

  function handleBackToHome() {
    setHomeTab('inicio')
    navigateToView('home')
  }

  const isStaffAuthenticated = Boolean(staffSession?.token)

  const initialSelectedCatalogAnimal = catalogInitialAnimalId
    ? (catalogAnimals.find((a) => a.id === catalogInitialAnimalId) ?? null)
    : null

  function guardStaffRoute(element) {
    return isStaffAuthenticated ? (
      element
    ) : (
      <Navigate to={withTenantSearch('/equipe/login')} replace />
    )
  }

  function guardAdminRoute(element) {
    if (!isStaffAuthenticated) {
      return <Navigate to={withTenantSearch('/equipe/login')} replace />
    }
    return isStaffAdmin ? (
      element
    ) : (
      <Navigate to={withTenantSearch('/equipe')} replace />
    )
  }

  const homeElement = (
    <div id="inicio" className="mx-auto flow-root min-h-dvh max-w-md">
      <div className="mx-[16px] my-[24px] pb-24 space-y-7">
        <Header onOpenStaffLogin={handleOpenStaffArea} branding={branding} />

        <main className="space-y-8">
          <HeroSection
            availableCount={catalogAnimals.length}
            onViewAnimals={() => handleOpenCatalog(null)}
            branding={branding}
          />

          <HelpSection
            onOpenAccountability={() => handleOpenAccountability('home')}
            onOpenAdoptionJourney={() => handleOpenAdoptionJourney('home', '')}
            onOpenBecomeFoster={() => navigateToView('become-foster')}
            onOpenSponsorshipQuotas={() => handleOpenSponsorshipQuotas('home')}
            branding={branding}
          />

          {isInitialLoading ? (
            <section
              aria-label="Carregando animais da feira"
              className="space-y-3"
            >
              <div className="h-5 w-48 animate-pulse rounded-lg bg-stone-200" />
              <div className="h-28 animate-pulse rounded-2xl bg-white ring-1 ring-stone-200/80" />
              <div className="h-28 animate-pulse rounded-2xl bg-white ring-1 ring-stone-200/80" />
            </section>
          ) : (
            <AdoptionFairSection
              pets={homeFairPets}
              onSelectPet={(pet) =>
                handleOpenCatalog(pet.catalogRecord ?? pet)
              }
              onViewAllAnimals={() => handleOpenCatalog(null)}
            />
          )}
        </main>
      </div>

      <BottomNavBar activeTab={activeTab} onTabChange={handleTabChange} />
    </div>
  )

  return (
    <>
      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
      <Routes>
        <Route path="/" element={homeElement} />

        <Route
          path="/feira/baia/:baiaNumber"
          element={
            <FairPenRouteView
              branding={branding}
              onBack={handleBackToHome}
              onOpenCatalog={() => handleOpenCatalog(null)}
              onAdoptAnimal={(pen, penAnimal, adopterInfo) =>
                handleUnifiedAdoptAnimal(penAnimal, adopterInfo, pen)
              }
              onOpenAdoptionJourney={(petName) =>
                handleOpenAdoptionJourney('home', petName)
              }
            />
          }
        />

        <Route
          path="/adocao"
          element={
            <PublicAdoptionCatalogPage
              onBack={handleBackToHome}
              animals={catalogAnimals}
              branding={branding}
              initialSelectedAnimal={initialSelectedCatalogAnimal}
              onAdoptAnimal={(animalRecord, adopterInfo) =>
                handleUnifiedAdoptAnimal(animalRecord, adopterInfo)
              }
              onOpenAdoptionJourney={(petName) =>
                handleOpenAdoptionJourney('public-adoption-catalog', petName)
              }
            />
          }
        />

        <Route
          path="/lar-temporario"
          element={
            <BecomeFosterHomePage
              onBack={handleBackToHome}
              onRegisterFosterHome={handleRegisterFosterHome}
              onOpenFosterHomesList={
                isStaffAuthenticated
                  ? () => navigateToView('foster-homes')
                  : undefined
              }
              branding={branding}
            />
          }
        />

        <Route
          path="/apadrinhar"
          element={
            <SponsorshipQuotasPage
              onBack={handleBackFromSponsorshipQuotas}
              quotas={sponsorshipQuotas}
              onSponsorQuota={handleSponsorQuota}
              onCreateQuota={handleCreateQuota}
              onUpdateQuota={handleUpdateQuota}
              onDeleteQuota={handleDeleteQuota}
              onOpenAccountability={() =>
                handleOpenAccountability('sponsorship-quotas')
              }
              isStaffMode={isStaffAdmin}
              branding={branding}
            />
          }
        />

        <Route
          path="/transparencia"
          element={
            <MonthlyAccountabilityPage
              onBack={handleBackFromAccountability}
              reports={transparencyReports}
              branding={branding}
            />
          }
        />

        <Route
          path="/pos-adocao"
          element={
            <AdoptionJourneyPage
              onBack={handleBackFromAdoptionJourney}
              initialPetName={journeyPetName}
              onSubmitPetCheckIn={handleAddPetCheckIn}
              onTriggerRealSos={handleAddRealSosAlert}
              branding={branding}
            />
          }
        />

        <Route
          path="/equipe/login"
          element={
            isStaffAuthenticated ? (
              <Navigate to={withTenantSearch('/equipe')} replace />
            ) : (
              <StaffLoginPage
                onBack={handleBackToHome}
                onLoginSuccess={handleStaffLoginSuccess}
                branding={branding}
              />
            )
          }
        />

        <Route
          path="/equipe"
          element={guardStaffRoute(
            <StaffMenuPage
              profile={staffProfile}
              staffRole={staffRole}
              onUpdateProfile={handleUpdateStaffProfile}
              sosAlertsCount={sosAlerts.length}
              onOpenFosterHomes={() => navigateToView('foster-homes')}
              onOpenRegisterAnimal={() => navigateToView('register-animal')}
              onOpenFairQr={() => navigateToView('fair-qr')}
              onOpenPostAdoptionAlerts={() =>
                navigateToView('post-adoption-alerts')
              }
              onOpenLaunchExpense={() => navigateToView('launch-expense')}
              onOpenTelegramBotConfig={() =>
                navigateToView('telegram-bot-config')
              }
              onOpenAccountability={() =>
                handleOpenAccountability('staff-menu')
              }
              onOpenSponsorshipQuotas={() =>
                handleOpenSponsorshipQuotas('staff-menu')
              }
              onOpenBranding={() => navigateToView('ong-branding')}
              onResetDemoData={handleResetDemoData}
              onBackHome={handleBackToHome}
              onLogout={handleStaffLogout}
            />,
          )}
        />

        <Route
          path="/equipe/animais"
          element={guardStaffRoute(
            <RegisterRescuedAnimalPage
              onBack={handleBackToStaffMenu}
              animals={rescuedAnimals}
              onRegisterAnimal={handleRegisterRescuedAnimal}
              onUpdateAnimal={handleUpdateRescuedAnimal}
              onDeleteAnimal={
                isStaffAdmin ? handleDeleteRescuedAnimal : undefined
              }
              onOpenFosterHomes={() => navigateToView('foster-homes')}
              onOpenFairQr={() => navigateToView('fair-qr')}
            />,
          )}
        />

        <Route
          path="/equipe/lares"
          element={guardStaffRoute(
            <FosterHomesPage
              onBack={handleBackToStaffMenu}
              isAdmin={isStaffAdmin}
              branding={branding}
              homes={fosterHomes}
              onHomesChange={(updater) =>
                setFosterHomes((prev) =>
                  hydrateFosterHomes(
                    typeof updater === 'function' ? updater(prev) : updater,
                  ),
                )
              }
              animals={rescuedAnimals}
              onAnimalsChange={(updater) =>
                setRescuedAnimals((prev) =>
                  (typeof updater === 'function' ? updater(prev) : updater).map(
                    hydratePhoto,
                  ),
                )
              }
              onNotify={showToast}
            />,
          )}
        />

        <Route
          path="/equipe/feira-qr"
          element={guardStaffRoute(
            <AdoptionFairQrPage
              onBack={handleBackToStaffMenu}
              isAdmin={isStaffAdmin}
              pens={fairPens}
              onPensChange={(updater) =>
                setFairPens((prev) =>
                  hydratePens(
                    typeof updater === 'function' ? updater(prev) : updater,
                  ),
                )
              }
              adoptedPets={adoptedPets}
              onAdoptedPetsChange={(updater) =>
                setAdoptedPets((prev) =>
                  (typeof updater === 'function' ? updater(prev) : updater).map(
                    hydratePhoto,
                  ),
                )
              }
              baseAnimals={rescuedAnimals}
              staffName={staffProfile.name}
              branding={branding}
              onAdoptAnimal={(pen, penAnimal, adopterInfo) =>
                handleUnifiedAdoptAnimal(penAnimal, adopterInfo, pen)
              }
              onNotify={showToast}
              onOpenAdoptionJourney={(petName) =>
                handleOpenAdoptionJourney('fair-qr', petName)
              }
            />,
          )}
        />

        <Route
          path="/equipe/alertas"
          element={guardStaffRoute(
            <PostAdoptionAlertsPage
              onBack={handleBackToStaffMenu}
              branding={branding}
              sosAlerts={sosAlerts}
              recentChecks={recentChecks}
              onResolveSosAlert={handleResolveSosAlert}
              onDeleteSosAlert={isStaffAdmin ? handleDeleteSosAlert : undefined}
              onDeleteCheckIn={isStaffAdmin ? handleDeleteCheckIn : undefined}
            />,
          )}
        />

        <Route
          path="/equipe/despesas"
          element={guardAdminRoute(
            <LaunchExpensePage
              onBack={handleBackToStaffMenu}
              reports={transparencyReports}
              staffName={staffProfile.name}
              onCreateMonth={handleCreateReportMonth}
              onAddExpense={handleAddExpenseToReport}
              onUpdateExpense={handleUpdateExpense}
              onDeleteExpense={handleDeleteExpense}
              onAddIncome={handleAddIncome}
              onUpdateIncome={handleUpdateIncome}
              onDeleteIncome={handleDeleteIncome}
              onOpenAccountability={() =>
                handleOpenAccountability('launch-expense')
              }
            />,
          )}
        />

        <Route
          path="/equipe/telegram"
          element={guardAdminRoute(
            <TelegramBotConfigPage
              onBack={handleBackToStaffMenu}
              onSimulateBotExpense={handleAddExpenseToReport}
              onOpenAccountability={() =>
                handleOpenAccountability('telegram-bot-config')
              }
            />,
          )}
        />

        <Route
          path="/equipe/personalizar"
          element={guardAdminRoute(
            <OngBrandingPage
              key={isInitialLoading ? 'branding-loading' : 'branding-ready'}
              onBack={handleBackToStaffMenu}
              branding={branding}
              onSaveBranding={handleSaveBranding}
            />,
          )}
        />

        <Route
          path="*"
          element={<Navigate to={withTenantSearch('/')} replace />}
        />
      </Routes>
    </>
  )
}

export default App
