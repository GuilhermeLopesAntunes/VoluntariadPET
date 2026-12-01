import { useCallback, useEffect, useRef, useState } from 'react'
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
import { DEFAULT_BRANDING_CONFIG } from './data/brandingData'
import { INITIAL_STAFF_PROFILE } from './data/staffMenuData'
import {
  INITIAL_RESCUED_ANIMALS,
  createEntityId,
} from './data/fosterHomesData'
import { api } from './services/api'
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

// Mapa de fotos locais bundladas pelo Vite para os animais semeados pelo DataSeeder do MySQL
const LOCAL_PHOTO_BY_ANIMAL_ID = new Map(
  INITIAL_RESCUED_ANIMALS.map((a) => [a.id, a.photo]),
)

const SESSION_STORAGE_AUTH_KEY = 'voluntariadpet_auth_session'
const SESSION_STORAGE_VIEW_KEY = 'voluntariadpet_active_view'

function loadAuthSession() {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.sessionStorage.getItem(SESSION_STORAGE_AUTH_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed?.token) {
      window.sessionStorage.removeItem(SESSION_STORAGE_AUTH_KEY)
      return null
    }
    return parsed
  } catch {
    return null
  }
}

function loadActiveView(initialBaiaNumber, hasSession) {
  if (initialBaiaNumber) return 'public-scanned-pen'
  if (typeof window === 'undefined') return 'home'
  try {
    const savedView = window.sessionStorage.getItem(SESSION_STORAGE_VIEW_KEY)
    if (!savedView) return 'home'
    const staffOnlyViews = new Set([
      'staff-menu',
      'register-animal',
      'launch-expense',
      'telegram-bot-config',
      'foster-homes',
      'fair-qr',
      'post-adoption-alerts',
      'ong-branding',
    ])
    if (staffOnlyViews.has(savedView) && !hasSession) {
      return 'staff-login'
    }
    return savedView
  } catch {
    return 'home'
  }
}

async function fetchBackendSnapshot() {
  const [
    profileRes,
    brandingRes,
    animalsRes,
    fosterRes,
    pensRes,
    adoptionsRes,
    checkInsRes,
    sosRes,
    quotasRes,
    reportsRes,
  ] = await Promise.all([
    api.getStaffProfile().catch(() => null),
    api.getBrandingConfig().catch(() => null),
    api.listAnimals().catch(() => []),
    api.listFosterHomes().catch(() => []),
    api.listFairPens().catch(() => []),
    api.listAdoptions().catch(() => []),
    api.listCheckIns().catch(() => []),
    api.listSosAlerts().catch(() => []),
    api.listQuotas().catch(() => []),
    api.listTransparencyReports().catch(() => []),
  ])
  return {
    profileRes,
    brandingRes,
    animalsRes,
    fosterRes,
    pensRes,
    adoptionsRes,
    checkInsRes,
    sosRes,
    quotasRes,
    reportsRes,
  }
}

function getInitialBaiaFromUrl() {
  if (typeof window === 'undefined') return null
  const params = new URLSearchParams(window.location.search)
  const baiaParam = params.get('baia')
  return baiaParam ? baiaParam.trim() : null
}

function App() {
  const initialBaiaNumber = getInitialBaiaFromUrl()

  const [staffSession, setStaffSession] = useState(() => loadAuthSession())
  const [activeView, setActiveView] = useState(() =>
    loadActiveView(initialBaiaNumber, Boolean(loadAuthSession())),
  )
  const [activeTab, setActiveTab] = useState('inicio')

  const [staffProfile, setStaffProfile] = useState(() => {
    const saved = loadAuthSession()
    if (saved?.name) {
      return {
        id: saved.staffId || INITIAL_STAFF_PROFILE.id,
        name: saved.name,
        roles: saved.roles || INITIAL_STAFF_PROFILE.roles,
        photo: saved.photo ?? null,
      }
    }
    return INITIAL_STAFF_PROFILE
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

  const [publicScannedPenNumber, setPublicScannedPenNumber] = useState(
    initialBaiaNumber,
  )
  const [catalogInitialAnimalId, setCatalogInitialAnimalId] = useState(null)
  const [accountabilityReturnView, setAccountabilityReturnView] =
    useState('home')
  const [journeyReturnView, setJourneyReturnView] = useState('home')
  const [journeyPetName, setJourneyPetName] = useState('')
  const [sponsorshipReturnView, setSponsorshipReturnView] = useState('home')

  const isPopStateNavigation = useRef(false)

  const applyBackendSnapshot = useCallback((snapshot) => {
    const {
      profileRes,
      brandingRes,
      animalsRes,
      fosterRes,
      pensRes,
      adoptionsRes,
      checkInsRes,
      sosRes,
      quotasRes,
      reportsRes,
    } = snapshot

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

    if (profileRes?.name) {
      setStaffProfile({
        id: profileRes.id,
        name: profileRes.name,
        roles: profileRes.roles,
        photo: profileRes.photoUrl ?? null,
      })
    }

    if (Array.isArray(animalsRes)) {
      setRescuedAnimals(
        animalsRes.map((a) => ({
          ...a,
          photo: a.photo || LOCAL_PHOTO_BY_ANIMAL_ID.get(a.id) || null,
        })),
      )
    }

    if (Array.isArray(fosterRes)) {
      setFosterHomes(
        fosterRes.map((home) => ({
          ...home,
          allocatedAnimals: (home.allocatedAnimals ?? []).map((alloc) => ({
            ...alloc,
            photo:
              alloc.photo ||
              LOCAL_PHOTO_BY_ANIMAL_ID.get(alloc.animalId || alloc.id) ||
              null,
          })),
        })),
      )
    }

    if (Array.isArray(pensRes)) {
      setFairPens(
        pensRes.map((pen) => ({
          ...pen,
          animals: (pen.animals ?? []).map((pa) => ({
            ...pa,
            photo:
              pa.photo ||
              LOCAL_PHOTO_BY_ANIMAL_ID.get(pa.animalId || pa.id) ||
              null,
          })),
        })),
      )
    }

    if (Array.isArray(adoptionsRes)) {
      setAdoptedPets(
        adoptionsRes.map((ad) => ({
          ...ad,
          photo:
            ad.photo ||
            LOCAL_PHOTO_BY_ANIMAL_ID.get(ad.animalId || ad.id) ||
            null,
        })),
      )
    }

    if (Array.isArray(checkInsRes)) {
      setRecentChecks(checkInsRes)
    }

    if (Array.isArray(sosRes)) {
      setSosAlerts(sosRes)
    }

    if (Array.isArray(quotasRes)) {
      setSponsorshipQuotas(quotasRes)
    }

    if (Array.isArray(reportsRes)) {
      setTransparencyReports(reportsRes)
    }
  }, [])

  const syncFromBackend = useCallback(async () => {
    const snapshot = await fetchBackendSnapshot()
    applyBackendSnapshot(snapshot)
  }, [applyBackendSnapshot])

  // Limpa qualquer cache antigo de localStorage e busca 100% dos dados do MySQL via API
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
    fetchBackendSnapshot().then((snapshot) => {
      if (!cancelled) {
        applyBackendSnapshot(snapshot)
      }
    })
    return () => {
      cancelled = true
    }
  }, [applyBackendSnapshot])

  // Integração com o botão Voltar do celular / navegador (History API) + persistência de view na sessão
  useEffect(() => {
    if (typeof window === 'undefined') return

    const initialView = loadActiveView(
      getInitialBaiaFromUrl(),
      Boolean(loadAuthSession()),
    )
    window.history.replaceState({ view: initialView }, '')

    function handlePopState(event) {
      const targetView = event.state?.view || 'home'
      isPopStateNavigation.current = true
      setActiveView(targetView)
      try {
        window.sessionStorage.setItem(SESSION_STORAGE_VIEW_KEY, targetView)
      } catch {
        // ignore
      }
      if (targetView === 'home') {
        setActiveTab('inicio')
      }
    }

    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  function navigateToView(nextView) {
    if (typeof window !== 'undefined') {
      try {
        window.sessionStorage.setItem(SESSION_STORAGE_VIEW_KEY, nextView)
      } catch {
        // ignore
      }
      if (!isPopStateNavigation.current && nextView !== activeView) {
        window.history.pushState({ view: nextView }, '')
      }
    }
    isPopStateNavigation.current = false
    setActiveView(nextView)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function handleResetDemoData() {
    if (typeof window !== 'undefined') {
      LEGACY_STORAGE_KEYS.forEach((key) => {
        try {
          window.localStorage.removeItem(key)
        } catch {
          // ignore
        }
      })
    }

    api
      .resetDemoData()
      .then(() => syncFromBackend())
      .catch(() => {})
  }

  // Construção unificada dos animais disponíveis para o Catálogo Público e Home
  const adoptedAnimalIdSet = new Set(
    adoptedPets.map((item) => item.animalId || item.id),
  )

  // Mapa de animalId -> dados da baia na feira
  const penByAnimalId = new Map()
  fairPens.forEach((pen) => {
    const penTitle = pen.name
      ? `Cercadinho #${pen.number} • ${pen.name}`
      : `Cercadinho #${pen.number}`
    pen.animals.forEach((penAnimal) => {
      penByAnimalId.set(penAnimal.animalId || penAnimal.id, {
        pen,
        penAnimal,
        penTitle,
      })
    })
  })

  // Mapa de animalId -> Lar Temporário
  const fosterByAnimalId = new Map()
  fosterHomes.forEach((home) => {
    ;(home.allocatedAnimals ?? []).forEach((alloc) => {
      fosterByAnimalId.set(alloc.animalId || alloc.id, home)
    })
  })

  // Todos os animais disponíveis (não adotados) enriquecidos com localização na feira ou LT
  const catalogAnimals = []
  const seenAnimalIds = new Set()

  // 1) Animais presentes nas baias da feira hoje
  fairPens.forEach((pen) => {
    const penTitle = pen.name
      ? `Cercadinho #${pen.number} • ${pen.name}`
      : `Cercadinho #${pen.number}`
    pen.animals.forEach((penAnimal) => {
      const canonicalId = penAnimal.animalId || penAnimal.id
      if (adoptedAnimalIdSet.has(canonicalId) || seenAnimalIds.has(canonicalId)) {
        return
      }
      seenAnimalIds.add(canonicalId)
      catalogAnimals.push({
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

  // 2) Animais da base resgatada que estão em Lar Temporário (fora das baias da feira)
  rescuedAnimals.forEach((basePet) => {
    if (adoptedAnimalIdSet.has(basePet.id) || seenAnimalIds.has(basePet.id)) {
      return
    }
    seenAnimalIds.add(basePet.id)
    const allocatedHome = fosterByAnimalId.get(basePet.id)
    const locationLabel = allocatedHome
      ? `${allocatedHome.name} (${allocatedHome.neighborhood})`
      : 'Acolhido em Lar Temporário da ONG'

    catalogAnimals.push({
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

  // Animais que estão nas baias da feira hoje para exibir na vitrine da Home
  const homeFairPets = catalogAnimals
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
    setActiveTab(tabId)

    if (tabId === 'inicio') {
      if (activeView !== 'home') {
        navigateToView('home')
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' })
      }
    } else if (tabId === 'adotar') {
      handleOpenCatalog(null)
    } else if (tabId === 'ajudar') {
      if (activeView !== 'home') {
        navigateToView('home')
      }
      setTimeout(() => scrollToSection('ajudar'), 60)
    } else if (tabId === 'transparencia') {
      handleOpenAccountability('home')
    }
  }

  function handleOpenStaffArea() {
    navigateToView(staffSession ? 'staff-menu' : 'staff-login')
  }

  function handleStaffLoginSuccess(sessionData) {
    setStaffSession(sessionData)
    if (typeof window !== 'undefined') {
      try {
        window.sessionStorage.setItem(
          SESSION_STORAGE_AUTH_KEY,
          JSON.stringify(sessionData),
        )
      } catch {
        // ignore
      }
    }
    if (sessionData?.name) {
      setStaffProfile((prev) => ({
        ...prev,
        id: sessionData.staffId || prev.id,
        name: sessionData.name,
        roles: sessionData.roles || prev.roles,
        photo: sessionData.photo ?? prev.photo,
      }))
    }
    navigateToView('staff-menu')
  }

  function handleUpdateStaffProfile(nextProfile) {
    setStaffProfile(nextProfile)
    if (staffSession) {
      const updatedSession = {
        ...staffSession,
        name: nextProfile.name,
        roles: nextProfile.roles,
        photo: nextProfile.photo,
      }
      setStaffSession(updatedSession)
      if (typeof window !== 'undefined') {
        try {
          window.sessionStorage.setItem(
            SESSION_STORAGE_AUTH_KEY,
            JSON.stringify(updatedSession),
          )
        } catch {
          // ignore
        }
      }
    }
    api
      .updateStaffProfile(nextProfile.id || 'staff-admin', {
        name: nextProfile.name,
        roles: nextProfile.roles,
        photoUrl: nextProfile.photo,
      })
      .catch(() => {})
  }

  function handleStaffLogout() {
    setStaffSession(null)
    if (typeof window !== 'undefined') {
      try {
        window.sessionStorage.removeItem(SESSION_STORAGE_AUTH_KEY)
        window.sessionStorage.setItem(SESSION_STORAGE_VIEW_KEY, 'home')
      } catch {
        // ignore
      }
    }
    navigateToView('home')
  }

  function handleOpenFosterHomes() {
    navigateToView('foster-homes')
  }

  function handleOpenFairQr() {
    navigateToView('fair-qr')
  }

  function handleOpenPostAdoptionAlerts() {
    navigateToView('post-adoption-alerts')
  }

  function handleOpenAccountability(returnView = 'home') {
    setAccountabilityReturnView(returnView)
    navigateToView('accountability')
  }

  function handleBackFromAccountability() {
    navigateToView(accountabilityReturnView)
    if (accountabilityReturnView === 'home') {
      setActiveTab('inicio')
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
      setActiveTab('inicio')
    }
  }

  function handleAddPetCheckIn(newCheck) {
    setRecentChecks((prev) => [newCheck, ...prev])
    api
      .createCheckIn({
        petName: newCheck.petName,
        tutorName: newCheck.tutorName,
        adoptionDay: newCheck.adoptionDay,
        statusBadge: newCheck.statusBadge,
        isAttention: Boolean(newCheck.isAttention),
        highlights: [],
        photo: newCheck.photo,
        note: newCheck.note,
      })
      .then((saved) => {
        if (saved?.id) {
          setRecentChecks((prev) =>
            prev.map((c) => (c.id === newCheck.id ? saved : c)),
          )
        }
      })
      .catch(() => {})
  }

  function handleAddRealSosAlert(newSos) {
    const cleanDigits = String(newSos.phoneDisplay ?? '').replace(/\D/g, '')
    const whatsappNumber = cleanDigits.startsWith('55')
      ? cleanDigits
      : `55${cleanDigits}`

    const createdAlert = {
      id: `sos-${Date.now()}`,
      petName: newSos.petName,
      petInfo: 'Adotado recentemente · SOS Pré-Devolução',
      adoptionDay: newSos.adoptionDay || 3,
      tutorName: newSos.tutorName,
      phoneDisplay: newSos.phoneDisplay,
      whatsappNumber,
      reason: newSos.reason,
      reportedAt: 'Agora mesmo',
    }
    setSosAlerts((prev) => [createdAlert, ...prev])

    api
      .createSosAlert({
        petName: newSos.petName,
        tutorName: newSos.tutorName,
        phoneDisplay: newSos.phoneDisplay,
        adoptionDay: newSos.adoptionDay || 3,
        crisisCategory: 'SOS Pré-Devolução',
        reason: newSos.reason,
        triedAutomatedGuidance: true,
      })
      .then((saved) => {
        if (saved?.id) {
          setSosAlerts((prev) =>
            prev.map((a) => (a.id === createdAlert.id ? saved : a)),
          )
        }
      })
      .catch(() => {})
  }

  function handleResolveSosAlert(alertId) {
    const targetAlert = sosAlerts.find((item) => item.id === alertId)
    setSosAlerts((prev) => prev.filter((item) => item.id !== alertId))

    if (targetAlert) {
      const resolvedCheckRecord = {
        id: `check-resolved-${Date.now()}`,
        petName: targetAlert.petName,
        tutorName: targetAlert.tutorName,
        adoptionDay: targetAlert.adoptionDay,
        note: `Caso SOS acolhido e resolvido pela equipe (${targetAlert.reason})`,
        sentAt: 'Acolhido agora mesmo',
      }
      setRecentChecks((prev) => [resolvedCheckRecord, ...prev])
    }

    api
      .resolveSosAlert(alertId)
      .then(() => {
        api
          .listCheckIns()
          .then((list) => {
            if (Array.isArray(list)) setRecentChecks(list)
          })
          .catch(() => {})
      })
      .catch(() => {})
  }

  function handleDeleteSosAlert(alertId) {
    setSosAlerts((prev) => prev.filter((item) => item.id !== alertId))
    api.deleteSosAlert(alertId).catch(() => {})
  }

  function handleDeleteCheckIn(checkInId) {
    setRecentChecks((prev) => prev.filter((item) => item.id !== checkInId))
    api.deleteCheckIn(checkInId).catch(() => {})
  }

  function handleOpenBecomeFoster() {
    navigateToView('become-foster')
  }

  function handleRegisterFosterHome(newHome) {
    setFosterHomes((prev) => [newHome, ...prev])
    api
      .createFosterHome(newHome)
      .then((saved) => {
        if (saved?.id) {
          setFosterHomes((prev) =>
            prev.map((h) => (h.id === newHome.id ? saved : h)),
          )
        }
      })
      .catch(() => {})
  }

  function handleOpenSponsorshipQuotas(returnView = 'home') {
    setSponsorshipReturnView(returnView)
    navigateToView('sponsorship-quotas')
  }

  function handleBackFromSponsorshipQuotas() {
    navigateToView(sponsorshipReturnView)
    if (sponsorshipReturnView === 'home') {
      setActiveTab('inicio')
    }
  }

  // Ao apadrinhar uma cota, atualiza a cota E registra a entrada na Transparência (mês atual)
  function handleSponsorQuota(quotaId, sponsorRecord) {
    const targetQuota = sponsorshipQuotas.find((q) => q.id === quotaId)
    const donatedAmount = targetQuota
      ? targetQuota.quotaValue * sponsorRecord.quantity
      : 0

    setSponsorshipQuotas((prev) =>
      prev.map((quota) => {
        if (quota.id !== quotaId) return quota
        return {
          ...quota,
          sponsoredQuotas: quota.sponsoredQuotas + sponsorRecord.quantity,
          sponsors: [sponsorRecord, ...(quota.sponsors ?? [])],
        }
      }),
    )

    if (targetQuota && donatedAmount > 0) {
      const newIncomeEntry = {
        id: `inc-cota-${Date.now()}`,
        date: 'Hoje',
        source: `Apadrinhamento: ${sponsorRecord.quantity}x ${targetQuota.title} (${sponsorRecord.name})`,
        note: `${sponsorRecord.frequency} · Conta CNPJ · Taxa R$ 0,00`,
        amount: donatedAmount,
      }

      setTransparencyReports((prev) =>
        prev.map((rep, index) => {
          if (index !== 0) return rep
          const nextTotalIncome = rep.summary.totalIncome + donatedAmount
          const nextCurrentBalance =
            rep.summary.previousBalance +
            nextTotalIncome -
            rep.summary.totalExpenses
          return {
            ...rep,
            updatedAt: 'Atualizado agora mesmo',
            summary: {
              ...rep.summary,
              totalIncome: nextTotalIncome,
              currentBalance: nextCurrentBalance,
              donorsCount: rep.summary.donorsCount + 1,
            },
            recentIncomes: [newIncomeEntry, ...rep.recentIncomes],
          }
        }),
      )
    }

    api
      .sponsorQuota(quotaId, {
        name: sponsorRecord.name,
        phone: sponsorRecord.phone,
        quantity: sponsorRecord.quantity,
        frequency: sponsorRecord.frequency,
      })
      .then((savedQuota) => {
        if (savedQuota?.id) {
          setSponsorshipQuotas((prev) =>
            prev.map((q) => (q.id === savedQuota.id ? savedQuota : q)),
          )
        }
        api
          .listTransparencyReports()
          .then((reps) => {
            if (Array.isArray(reps) && reps.length > 0) {
              setTransparencyReports(reps)
            }
          })
          .catch(() => {})
      })
      .catch(() => {})
  }

  function handleCreateQuota(newQuota) {
    setSponsorshipQuotas((prev) => [newQuota, ...prev])
    api
      .createQuota(newQuota)
      .then((saved) => {
        if (saved?.id) {
          setSponsorshipQuotas((prev) =>
            prev.map((q) => (q.id === newQuota.id ? saved : q)),
          )
        }
      })
      .catch(() => {})
  }

  function handleUpdateQuota(quotaId, updatedQuota) {
    setSponsorshipQuotas((prev) =>
      prev.map((q) => (q.id === quotaId ? { ...q, ...updatedQuota } : q)),
    )
    api
      .updateQuota(quotaId, updatedQuota)
      .then((saved) => {
        if (saved?.id) {
          setSponsorshipQuotas((prev) =>
            prev.map((q) => (q.id === saved.id ? saved : q)),
          )
        }
      })
      .catch(() => {})
  }

  function handleDeleteQuota(quotaId) {
    setSponsorshipQuotas((prev) => prev.filter((q) => q.id !== quotaId))
    api.deleteQuota(quotaId).catch(() => {})
  }

  function handleOpenRegisterAnimal() {
    navigateToView('register-animal')
  }

  function handleRegisterRescuedAnimal(newAnimal) {
    setRescuedAnimals((prev) => [newAnimal, ...prev])
    api
      .createAnimal(newAnimal)
      .then((saved) => {
        if (saved?.id) {
          setRescuedAnimals((prev) =>
            prev.map((a) => (a.id === newAnimal.id ? saved : a)),
          )
        }
      })
      .catch(() => {})
  }

  function handleUpdateRescuedAnimal(animalId, updatedAnimal) {
    setRescuedAnimals((prev) =>
      prev.map((a) => (a.id === animalId ? { ...a, ...updatedAnimal } : a)),
    )
    setFairPens((prev) =>
      prev.map((pen) => ({
        ...pen,
        animals: pen.animals.map((pa) =>
          pa.animalId === animalId || pa.id === animalId
            ? {
                ...pa,
                name: updatedAnimal.name,
                species: updatedAnimal.species,
                sex: updatedAnimal.sex,
                size: updatedAnimal.size,
                weight: updatedAnimal.weight,
                photo: updatedAnimal.photo,
                story: updatedAnimal.story,
                healthChecklist: updatedAnimal.healthChecklist,
              }
            : pa,
        ),
      })),
    )
    api
      .updateAnimal(animalId, updatedAnimal)
      .then((saved) => {
        if (saved?.id) {
          setRescuedAnimals((prev) =>
            prev.map((a) =>
              a.id === saved.id
                ? {
                    ...saved,
                    photo:
                      saved.photo ||
                      LOCAL_PHOTO_BY_ANIMAL_ID.get(saved.id) ||
                      null,
                  }
                : a,
            ),
          )
        }
      })
      .catch(() => {})
  }

  function handleDeleteRescuedAnimal(animalId) {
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
    api.deleteAnimal(animalId).catch(() => {})
  }

  function handleOpenLaunchExpense() {
    navigateToView('launch-expense')
  }

  function handleOpenTelegramBotConfig() {
    navigateToView('telegram-bot-config')
  }

  function handleOpenBranding() {
    navigateToView('ong-branding')
  }

  function handleSaveBranding(nextBranding) {
    setBranding(nextBranding)
    if (nextBranding?.primaryColor) {
      applyBrandColor(nextBranding.primaryColor)
    }
    applySiteFavicon({
      customLogoUrl: nextBranding?.customLogoUrl,
      iconName: nextBranding?.iconName,
      primaryColor: nextBranding?.primaryColor,
    })
    if (nextBranding?.ongName) {
      document.title = nextBranding.ongName
    }
    api
      .updateBrandingConfig(nextBranding)
      .then((saved) => {
        if (saved?.ongName) {
          setBranding(saved)
        }
      })
      .catch(() => {})
  }

  function handleAddExpenseToReport(
    monthId,
    newExpense,
    isTelegramSimulation = false,
  ) {
    setTransparencyReports((prev) =>
      prev.map((rep) => {
        if (rep.id !== monthId) return rep
        const nextTotalExpenses = rep.summary.totalExpenses + newExpense.amount
        const nextCurrentBalance = Math.max(
          0,
          rep.summary.previousBalance +
            rep.summary.totalIncome -
            nextTotalExpenses,
        )

        const allocIdPrefix =
          newExpense.categoryKey === 'racao'
            ? 'alloc-racao'
            : newExpense.categoryKey === 'medicamentos'
              ? 'alloc-vet'
              : 'alloc-castracao'

        const updatedBreakdown = rep.allocationBreakdown.map((alloc) => {
          const nextAmount = alloc.id.startsWith(allocIdPrefix)
            ? alloc.amount + newExpense.amount
            : alloc.amount
          const nextPercent =
            nextTotalExpenses > 0
              ? Math.round((nextAmount / nextTotalExpenses) * 100)
              : alloc.percentage
          return {
            ...alloc,
            amount: nextAmount,
            percentage: nextPercent,
          }
        })

        return {
          ...rep,
          updatedAt: 'Atualizado agora mesmo',
          summary: {
            ...rep.summary,
            totalExpenses: nextTotalExpenses,
            currentBalance: nextCurrentBalance,
          },
          allocationBreakdown: updatedBreakdown,
          expenses: [newExpense, ...rep.expenses],
        }
      }),
    )

    const apiPromise = isTelegramSimulation
      ? api.simulateTelegramOcr()
      : api.launchExpense({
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

    apiPromise
      .then((updatedReport) => {
        if (updatedReport?.id) {
          setTransparencyReports((prev) =>
            prev.map((r) => (r.id === updatedReport.id ? updatedReport : r)),
          )
        }
      })
      .catch(() => {})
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
        return created
      }
    } catch {
      // fallback silencioso caso já exista ou erro de rede
    }
    return null
  }

  function handleUpdateExpense(monthId, expenseId, updatedExpense) {
    setTransparencyReports((prev) =>
      prev.map((rep) => {
        if (rep.id !== monthId) return rep
        return {
          ...rep,
          expenses: rep.expenses.map((exp) =>
            exp.id === expenseId ? { ...exp, ...updatedExpense } : exp,
          ),
        }
      }),
    )

    api
      .updateExpense(expenseId, {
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
        receiptPhoto: updatedExpense.receiptPhoto,
        receiptItems: updatedExpense.receiptItems,
        sourceChannel: 'ADMIN_MANUAL',
      })
      .then((updatedReport) => {
        if (updatedReport?.id) {
          setTransparencyReports((prev) =>
            prev.map((r) => (r.id === updatedReport.id ? updatedReport : r)),
          )
        }
      })
      .catch(() => {})
  }

  function handleDeleteExpense(monthId, expenseId) {
    setTransparencyReports((prev) =>
      prev.map((rep) => {
        if (rep.id !== monthId) return rep
        return {
          ...rep,
          expenses: rep.expenses.filter((exp) => exp.id !== expenseId),
        }
      }),
    )

    api
      .deleteExpense(expenseId)
      .then((updatedReport) => {
        if (updatedReport?.id) {
          setTransparencyReports((prev) =>
            prev.map((r) => (r.id === updatedReport.id ? updatedReport : r)),
          )
        }
      })
      .catch(() => {})
  }

  function handleAddIncome(monthId, newIncome) {
    setTransparencyReports((prev) =>
      prev.map((rep) => {
        if (rep.id !== monthId) return rep
        return {
          ...rep,
          recentIncomes: [newIncome, ...(rep.recentIncomes ?? [])],
        }
      }),
    )

    api
      .launchIncome({
        monthId,
        date: newIncome.date,
        source: newIncome.source,
        note: newIncome.note,
        amount: newIncome.amount,
      })
      .then((updatedReport) => {
        if (updatedReport?.id) {
          setTransparencyReports((prev) =>
            prev.map((r) => (r.id === updatedReport.id ? updatedReport : r)),
          )
        }
      })
      .catch(() => {})
  }

  function handleUpdateIncome(monthId, incomeId, updatedIncome) {
    setTransparencyReports((prev) =>
      prev.map((rep) => {
        if (rep.id !== monthId) return rep
        return {
          ...rep,
          recentIncomes: (rep.recentIncomes ?? []).map((inc) =>
            inc.id === incomeId ? { ...inc, ...updatedIncome } : inc,
          ),
        }
      }),
    )

    api
      .updateIncome(incomeId, {
        monthId,
        date: updatedIncome.date,
        source: updatedIncome.source,
        note: updatedIncome.note,
        amount: updatedIncome.amount,
      })
      .then((updatedReport) => {
        if (updatedReport?.id) {
          setTransparencyReports((prev) =>
            prev.map((r) => (r.id === updatedReport.id ? updatedReport : r)),
          )
        }
      })
      .catch(() => {})
  }

  function handleDeleteIncome(monthId, incomeId) {
    setTransparencyReports((prev) =>
      prev.map((rep) => {
        if (rep.id !== monthId) return rep
        return {
          ...rep,
          recentIncomes: (rep.recentIncomes ?? []).filter(
            (inc) => inc.id !== incomeId,
          ),
        }
      }),
    )

    api
      .deleteIncome(incomeId)
      .then((updatedReport) => {
        if (updatedReport?.id) {
          setTransparencyReports((prev) =>
            prev.map((r) => (r.id === updatedReport.id ? updatedReport : r)),
          )
        }
      })
      .catch(() => {})
  }

  // Adoção unificada: remove da baia (se estava na feira), remove do LT (se estava alocado) e adiciona em adoptedPets
  function handleUnifiedAdoptAnimal(animalRecord, adopterInfo, originPen = null) {
    const protocolNum = String(196 + adoptedPets.length).padStart(4, '0')
    const protocol = `TERMO-2026-${protocolNum}`
    const canonicalAnimalId = animalRecord.animalId || animalRecord.id
    const resolvedPen = originPen || animalRecord.pen || null

    const penLabel = resolvedPen
      ? resolvedPen.name
        ? `Cercadinho ${resolvedPen.number} · ${resolvedPen.name}`
        : `Cercadinho ${resolvedPen.number}`
      : animalRecord.locationLabel || 'Catálogo Público VoluntariadPET'

    const healthText =
      animalRecord.healthChecklist?.length > 0
        ? animalRecord.healthChecklist.join(', ')
        : 'Avaliação veterinária em dia e apto para adoção responsável'

    const newAdopted = {
      id: createEntityId('adopted'),
      animalId: canonicalAnimalId,
      photo: animalRecord.photo ?? null,
      name: animalRecord.name,
      species: animalRecord.species,
      sex: animalRecord.sex,
      size: animalRecord.size,
      weight: animalRecord.weight ?? '',
      differentiation:
        animalRecord.differentiation || 'Identificado na ficha oficial da ONG',
      penLabel,
      adoptedAt: 'Agora mesmo',
      term: {
        protocol,
        signedAt: 'Assinado digitalmente com verificação SHA-256',
        adopterName: adopterInfo.adopterName,
        adopterCpf: adopterInfo.adopterCpf,
        adopterPhone: adopterInfo.adopterPhone,
        adopterAddress: adopterInfo.adopterAddress,
        staffResponsible: `${staffProfile.name} (${branding?.ongName || 'VoluntariadPET'})`,
        signatureText: adopterInfo.adopterName,
        signatureDataUrl: adopterInfo.signatureDataUrl ?? null,
        verificationHash: adopterInfo.verificationHash,
        healthSummary: healthText,
        comfortAnswers: adopterInfo.comfortAnswers ?? null,
      },
    }

    setAdoptedPets((prev) => [newAdopted, ...prev])

    // Remover de qualquer baia da feira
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

    // Liberar vaga no Lar Temporário caso estivesse alocado
    setFosterHomes((prev) =>
      prev.map((home) => {
        const currentAlloc = home.allocatedAnimals ?? []
        const hasPet = currentAlloc.some(
          (item) =>
            item.animalId === canonicalAnimalId || item.id === canonicalAnimalId,
        )
        if (!hasPet) return home
        const nextAlloc = currentAlloc.filter(
          (item) =>
            item.animalId !== canonicalAnimalId && item.id !== canonicalAnimalId,
        )
        return {
          ...home,
          occupied: Math.max(0, home.occupied - 1),
          allocatedAnimals: nextAlloc,
        }
      }),
    )

    api
      .confirmAdoption({
        animalId: canonicalAnimalId,
        penId: resolvedPen?.id ?? null,
        originLocationLabel: penLabel,
        differentiation: newAdopted.differentiation,
        adopterName: adopterInfo.adopterName,
        adopterCpf: adopterInfo.adopterCpf,
        adopterPhone: adopterInfo.adopterPhone,
        adopterAddress: adopterInfo.adopterAddress,
        signatureDataUrl: adopterInfo.signatureDataUrl ?? null,
        verificationHash: adopterInfo.verificationHash,
        comfortAnswers: adopterInfo.comfortAnswers ?? null,
      })
      .then((savedAdoption) => {
        if (savedAdoption?.id) {
          setAdoptedPets((prev) =>
            prev.map((a) => (a.id === newAdopted.id ? savedAdoption : a)),
          )
        }
      })
      .catch(() => {})

    return protocol
  }

  function handleBackToStaffMenu() {
    navigateToView('staff-menu')
  }

  function handleBackToHome() {
    if (typeof window !== 'undefined' && window.location.search.includes('baia=')) {
      window.history.replaceState({ view: 'home' }, '', window.location.pathname)
    }
    setPublicScannedPenNumber(null)
    navigateToView('home')
    setActiveTab('inicio')
  }

  // Deep Link: Se acessou via /?baia=XX, abre direto a ficha pública do cercadinho
  if (activeView === 'public-scanned-pen') {
    const matchedPen =
      fairPens.find(
        (p) =>
          p.number === publicScannedPenNumber ||
          p.number === String(publicScannedPenNumber ?? '').padStart(2, '0'),
      ) ?? fairPens[0]

    if (matchedPen) {
      return (
        <FairPenScannedPage
          pen={matchedPen}
          onBack={handleBackToHome}
          onAdoptAnimal={(pen, penAnimal, adopterInfo) =>
            handleUnifiedAdoptAnimal(penAnimal, adopterInfo, pen)
          }
          onOpenAdoptionJourney={(petName) =>
            handleOpenAdoptionJourney('home', petName)
          }
        />
      )
    }
  }

  if (activeView === 'public-adoption-catalog') {
    const initialSelectedAnimal = catalogInitialAnimalId
      ? (catalogAnimals.find((a) => a.id === catalogInitialAnimalId) ?? null)
      : null

    return (
      <PublicAdoptionCatalogPage
        onBack={handleBackToHome}
        animals={catalogAnimals}
        initialSelectedAnimal={initialSelectedAnimal}
        onAdoptAnimal={(animalRecord, adopterInfo) =>
          handleUnifiedAdoptAnimal(animalRecord, adopterInfo)
        }
        onOpenAdoptionJourney={(petName) =>
          handleOpenAdoptionJourney('public-adoption-catalog', petName)
        }
      />
    )
  }

  if (activeView === 'staff-login') {
    return (
      <StaffLoginPage
        onBack={handleBackToHome}
        onLoginSuccess={handleStaffLoginSuccess}
        branding={branding}
      />
    )
  }

  if (activeView === 'staff-menu') {
    return (
      <StaffMenuPage
        profile={staffProfile}
        onUpdateProfile={handleUpdateStaffProfile}
        sosAlertsCount={sosAlerts.length}
        onOpenFosterHomes={handleOpenFosterHomes}
        onOpenRegisterAnimal={handleOpenRegisterAnimal}
        onOpenFairQr={handleOpenFairQr}
        onOpenPostAdoptionAlerts={handleOpenPostAdoptionAlerts}
        onOpenLaunchExpense={handleOpenLaunchExpense}
        onOpenTelegramBotConfig={handleOpenTelegramBotConfig}
        onOpenAccountability={() => handleOpenAccountability('staff-menu')}
        onOpenSponsorshipQuotas={() =>
          handleOpenSponsorshipQuotas('staff-menu')
        }
        onOpenBranding={handleOpenBranding}
        onResetDemoData={handleResetDemoData}
        onBackHome={handleBackToHome}
        onLogout={handleStaffLogout}
      />
    )
  }

  if (activeView === 'register-animal') {
    return (
      <RegisterRescuedAnimalPage
        onBack={handleBackToStaffMenu}
        animals={rescuedAnimals}
        onRegisterAnimal={handleRegisterRescuedAnimal}
        onUpdateAnimal={handleUpdateRescuedAnimal}
        onDeleteAnimal={handleDeleteRescuedAnimal}
        onOpenFosterHomes={handleOpenFosterHomes}
        onOpenFairQr={handleOpenFairQr}
      />
    )
  }

  if (activeView === 'launch-expense') {
    return (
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
        onOpenAccountability={() => handleOpenAccountability('launch-expense')}
      />
    )
  }

  if (activeView === 'telegram-bot-config') {
    return (
      <TelegramBotConfigPage
        onBack={handleBackToStaffMenu}
        onSimulateBotExpense={handleAddExpenseToReport}
        onOpenAccountability={() =>
          handleOpenAccountability('telegram-bot-config')
        }
      />
    )
  }

  if (activeView === 'sponsorship-quotas') {
    return (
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
        isStaffMode={
          sponsorshipReturnView === 'staff-menu' || Boolean(staffSession)
        }
        branding={branding}
      />
    )
  }

  if (activeView === 'accountability') {
    return (
      <MonthlyAccountabilityPage
        onBack={handleBackFromAccountability}
        reports={transparencyReports}
        branding={branding}
      />
    )
  }

  if (activeView === 'foster-homes') {
    return (
      <FosterHomesPage
        onBack={handleBackToStaffMenu}
        homes={fosterHomes}
        onHomesChange={setFosterHomes}
        animals={rescuedAnimals}
        onAnimalsChange={setRescuedAnimals}
      />
    )
  }

  if (activeView === 'become-foster') {
    return (
      <BecomeFosterHomePage
        onBack={handleBackToHome}
        onRegisterFosterHome={handleRegisterFosterHome}
        onOpenFosterHomesList={handleOpenFosterHomes}
        branding={branding}
      />
    )
  }

  if (activeView === 'fair-qr') {
    return (
      <AdoptionFairQrPage
        onBack={handleBackToStaffMenu}
        pens={fairPens}
        onPensChange={setFairPens}
        adoptedPets={adoptedPets}
        onAdoptedPetsChange={setAdoptedPets}
        baseAnimals={rescuedAnimals}
        staffName={staffProfile.name}
        onOpenAdoptionJourney={(petName) =>
          handleOpenAdoptionJourney('fair-qr', petName)
        }
      />
    )
  }

  if (activeView === 'adoption-journey') {
    return (
      <AdoptionJourneyPage
        onBack={handleBackFromAdoptionJourney}
        initialPetName={journeyPetName}
        onSubmitPetCheckIn={handleAddPetCheckIn}
        onTriggerRealSos={handleAddRealSosAlert}
        branding={branding}
      />
    )
  }

  if (activeView === 'post-adoption-alerts') {
    return (
      <PostAdoptionAlertsPage
        onBack={handleBackToStaffMenu}
        sosAlerts={sosAlerts}
        recentChecks={recentChecks}
        onResolveSosAlert={handleResolveSosAlert}
        onDeleteSosAlert={handleDeleteSosAlert}
        onDeleteCheckIn={handleDeleteCheckIn}
      />
    )
  }

  if (activeView === 'ong-branding') {
    return (
      <OngBrandingPage
        onBack={handleBackToStaffMenu}
        branding={branding}
        onSaveBranding={handleSaveBranding}
      />
    )
  }

  return (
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
            onOpenBecomeFoster={handleOpenBecomeFoster}
            onOpenSponsorshipQuotas={() => handleOpenSponsorshipQuotas('home')}
            branding={branding}
          />

          <AdoptionFairSection
            pets={homeFairPets}
            onSelectPet={(pet) =>
              handleOpenCatalog(pet.catalogRecord ?? pet)
            }
            onViewAllAnimals={() => handleOpenCatalog(null)}
          />
        </main>
      </div>

      <BottomNavBar activeTab={activeTab} onTabChange={handleTabChange} />
    </div>
  )
}

export default App
