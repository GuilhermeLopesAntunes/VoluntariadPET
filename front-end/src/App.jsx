import { useEffect, useRef, useState } from 'react'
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
import { INITIAL_STAFF_PROFILE } from './data/staffMenuData'
import {
  RECENT_ADOPTION_CHECKS,
  SOS_ALERTS,
} from './data/postAdoptionAlertsData'
import {
  FOSTER_HOMES,
  INITIAL_RESCUED_ANIMALS,
  createEntityId,
} from './data/fosterHomesData'
import {
  INITIAL_FAIR_ADOPTED_PETS,
  INITIAL_FAIR_PENS,
} from './data/fairQrData'
import { INITIAL_SPONSORSHIP_QUOTAS } from './data/sponsorshipQuotasData'
import { MONTHLY_TRANSPARENCY_REPORTS } from './data/transparencyData'
import { api } from './services/api'

const STORAGE_KEYS = {
  staffProfile: 'voluntariadpet_v1_staffProfile',
  sosAlerts: 'voluntariadpet_v1_sosAlerts',
  recentChecks: 'voluntariadpet_v1_recentChecks',
  fosterHomes: 'voluntariadpet_v1_fosterHomes',
  rescuedAnimals: 'voluntariadpet_v1_rescuedAnimals',
  fairPens: 'voluntariadpet_v1_fairPens',
  adoptedPets: 'voluntariadpet_v1_adoptedPets',
  sponsorshipQuotas: 'voluntariadpet_v1_sponsorshipQuotas',
  transparencyReports: 'voluntariadpet_v1_transparencyReports',
}

const LOCAL_PHOTO_BY_ANIMAL_ID = new Map(
  INITIAL_RESCUED_ANIMALS.map((a) => [a.id, a.photo]),
)

function loadFromStorage(key, fallbackValue) {
  if (typeof window === 'undefined') return fallbackValue
  try {
    const raw = window.localStorage.getItem(key)
    if (!raw) return fallbackValue
    return JSON.parse(raw)
  } catch {
    return fallbackValue
  }
}

function saveToStorage(key, value) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Ignorar falha de quota no localStorage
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

  const [activeView, setActiveView] = useState(() =>
    initialBaiaNumber ? 'public-scanned-pen' : 'home',
  )
  const [activeTab, setActiveTab] = useState('inicio')
  const [staffSession, setStaffSession] = useState(null)

  const [staffProfile, setStaffProfile] = useState(() =>
    loadFromStorage(STORAGE_KEYS.staffProfile, INITIAL_STAFF_PROFILE),
  )
  const [sosAlerts, setSosAlerts] = useState(() =>
    loadFromStorage(STORAGE_KEYS.sosAlerts, SOS_ALERTS),
  )
  const [recentChecks, setRecentChecks] = useState(() =>
    loadFromStorage(STORAGE_KEYS.recentChecks, RECENT_ADOPTION_CHECKS),
  )
  const [fosterHomes, setFosterHomes] = useState(() =>
    loadFromStorage(STORAGE_KEYS.fosterHomes, FOSTER_HOMES),
  )
  const [rescuedAnimals, setRescuedAnimals] = useState(() =>
    loadFromStorage(STORAGE_KEYS.rescuedAnimals, INITIAL_RESCUED_ANIMALS),
  )
  const [fairPens, setFairPens] = useState(() =>
    loadFromStorage(STORAGE_KEYS.fairPens, INITIAL_FAIR_PENS),
  )
  const [adoptedPets, setAdoptedPets] = useState(() =>
    loadFromStorage(STORAGE_KEYS.adoptedPets, INITIAL_FAIR_ADOPTED_PETS),
  )
  const [sponsorshipQuotas, setSponsorshipQuotas] = useState(() =>
    loadFromStorage(STORAGE_KEYS.sponsorshipQuotas, INITIAL_SPONSORSHIP_QUOTAS),
  )
  const [transparencyReports, setTransparencyReports] = useState(() =>
    loadFromStorage(
      STORAGE_KEYS.transparencyReports,
      MONTHLY_TRANSPARENCY_REPORTS,
    ),
  )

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

  // Hidrata todos os estados a partir do back-end Spring Boot + MySQL ao iniciar
  useEffect(() => {
    let isMounted = true

    async function syncFromBackend() {
      try {
        const [
          profileRes,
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
          api.listAnimals().catch(() => null),
          api.listFosterHomes().catch(() => null),
          api.listFairPens().catch(() => null),
          api.listAdoptions().catch(() => null),
          api.listCheckIns().catch(() => null),
          api.listSosAlerts().catch(() => null),
          api.listQuotas().catch(() => null),
          api.listTransparencyReports().catch(() => null),
        ])

        if (!isMounted) return

        if (profileRes?.name) {
          setStaffProfile({
            id: profileRes.id,
            name: profileRes.name,
            roles: profileRes.roles,
            photo: profileRes.photoUrl ?? null,
          })
        }

        if (Array.isArray(animalsRes) && animalsRes.length > 0) {
          setRescuedAnimals(
            animalsRes.map((a) => ({
              ...a,
              photo: a.photo || LOCAL_PHOTO_BY_ANIMAL_ID.get(a.id) || null,
            })),
          )
        }

        if (Array.isArray(fosterRes) && fosterRes.length > 0) {
          setFosterHomes(fosterRes)
        }

        if (Array.isArray(pensRes) && pensRes.length > 0) {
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

        if (Array.isArray(adoptionsRes) && adoptionsRes.length > 0) {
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

        if (Array.isArray(checkInsRes) && checkInsRes.length > 0) {
          setRecentChecks(checkInsRes)
        }

        if (Array.isArray(sosRes)) {
          setSosAlerts(sosRes)
        }

        if (Array.isArray(quotasRes) && quotasRes.length > 0) {
          setSponsorshipQuotas(quotasRes)
        }

        if (Array.isArray(reportsRes) && reportsRes.length > 0) {
          setTransparencyReports(reportsRes)
        }
      } catch {
        // Fallback offline para o localStorage/dados locais caso o container não esteja rodando
      }
    }

    syncFromBackend()
    return () => {
      isMounted = false
    }
  }, [])

  // Persistência automática no localStorage
  useEffect(() => {
    saveToStorage(STORAGE_KEYS.staffProfile, staffProfile)
  }, [staffProfile])

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.sosAlerts, sosAlerts)
  }, [sosAlerts])

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.recentChecks, recentChecks)
  }, [recentChecks])

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.fosterHomes, fosterHomes)
  }, [fosterHomes])

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.rescuedAnimals, rescuedAnimals)
  }, [rescuedAnimals])

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.fairPens, fairPens)
  }, [fairPens])

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.adoptedPets, adoptedPets)
  }, [adoptedPets])

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.sponsorshipQuotas, sponsorshipQuotas)
  }, [sponsorshipQuotas])

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.transparencyReports, transparencyReports)
  }, [transparencyReports])

  // Integração com o botão Voltar do celular / navegador (History API)
  useEffect(() => {
    if (typeof window === 'undefined') return

    const initialView = getInitialBaiaFromUrl()
      ? 'public-scanned-pen'
      : 'home'
    window.history.replaceState({ view: initialView }, '')

    function handlePopState(event) {
      const targetView = event.state?.view || 'home'
      isPopStateNavigation.current = true
      setActiveView(targetView)
      if (targetView === 'home') {
        setActiveTab('inicio')
      }
    }

    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  function navigateToView(nextView) {
    if (
      typeof window !== 'undefined' &&
      !isPopStateNavigation.current &&
      nextView !== activeView
    ) {
      window.history.pushState({ view: nextView }, '')
    }
    isPopStateNavigation.current = false
    setActiveView(nextView)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function handleResetDemoData() {
    if (typeof window !== 'undefined') {
      Object.values(STORAGE_KEYS).forEach((key) => {
        try {
          window.localStorage.removeItem(key)
        } catch {
          // ignore
        }
      })
    }
    setStaffProfile(INITIAL_STAFF_PROFILE)
    setSosAlerts(SOS_ALERTS)
    setRecentChecks(RECENT_ADOPTION_CHECKS)
    setFosterHomes(FOSTER_HOMES)
    setRescuedAnimals(INITIAL_RESCUED_ANIMALS)
    setFairPens(INITIAL_FAIR_PENS)
    setAdoptedPets(INITIAL_FAIR_ADOPTED_PETS)
    setSponsorshipQuotas(INITIAL_SPONSORSHIP_QUOTAS)
    setTransparencyReports(MONTHLY_TRANSPARENCY_REPORTS)

    api.resetDemoData().catch(() => {
      // fallback local concluído
    })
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
    api
      .updateStaffProfile(nextProfile.id || 'staff-marina', {
        name: nextProfile.name,
        roles: nextProfile.roles,
        photoUrl: nextProfile.photo,
      })
      .catch(() => {})
  }

  function handleStaffLogout() {
    setStaffSession(null)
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

  function handleOpenLaunchExpense() {
    navigateToView('launch-expense')
  }

  function handleOpenTelegramBotConfig() {
    navigateToView('telegram-bot-config')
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
        staffResponsible: `${staffProfile.name} (Equipe VoluntariadPET)`,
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
        onAddExpense={handleAddExpenseToReport}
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
        onOpenAccountability={() =>
          handleOpenAccountability('sponsorship-quotas')
        }
        isStaffMode={
          sponsorshipReturnView === 'staff-menu' || Boolean(staffSession)
        }
      />
    )
  }

  if (activeView === 'accountability') {
    return (
      <MonthlyAccountabilityPage
        onBack={handleBackFromAccountability}
        reports={transparencyReports}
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
      />
    )
  }

  return (
    <div id="inicio" className="mx-auto flow-root min-h-dvh max-w-md">
      <div className="mx-[16px] my-[24px] pb-24 space-y-7">
        <Header onOpenStaffLogin={handleOpenStaffArea} />

        <main className="space-y-8">
          <HeroSection
            availableCount={catalogAnimals.length}
            onViewAnimals={() => handleOpenCatalog(null)}
          />

          <HelpSection
            onOpenAccountability={() => handleOpenAccountability('home')}
            onOpenAdoptionJourney={() => handleOpenAdoptionJourney('home', '')}
            onOpenBecomeFoster={handleOpenBecomeFoster}
            onOpenSponsorshipQuotas={() => handleOpenSponsorshipQuotas('home')}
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
