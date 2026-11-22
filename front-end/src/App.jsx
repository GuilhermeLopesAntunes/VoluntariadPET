import { useState } from 'react'
import { Header } from './components/Header'
import { HeroSection } from './components/HeroSection'
import { HelpSection } from './components/HelpSection'
import { AdoptionFairSection } from './components/AdoptionFairSection'
import { BottomNavBar } from './components/BottomNavBar'
import { StaffLoginPage } from './components/StaffLoginPage'
import { StaffMenuPage } from './components/StaffMenuPage'
import { FosterHomesPage } from './components/FosterHomesPage'
import { AdoptionFairQrPage } from './components/AdoptionFairQrPage'
import {
  AVAILABLE_ADOPTION_COUNT,
  FAIR_PETS_TODAY,
} from './data/homepageData'
import { INITIAL_STAFF_PROFILE } from './data/staffMenuData'

function App() {
  const [activeView, setActiveView] = useState('home')
  const [activeTab, setActiveTab] = useState('inicio')
  const [staffSession, setStaffSession] = useState(null)
  const [staffProfile, setStaffProfile] = useState(INITIAL_STAFF_PROFILE)

  function scrollToSection(sectionId) {
    const element = document.getElementById(sectionId)
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  function handleTabChange(tabId) {
    setActiveTab(tabId)

    if (tabId === 'inicio') {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } else if (tabId === 'adotar') {
      scrollToSection('feira-adocao')
    } else if (tabId === 'ajudar' || tabId === 'transparencia') {
      scrollToSection('ajudar')
    }
  }

  function handleOpenStaffArea() {
    setActiveView(staffSession ? 'staff-menu' : 'staff-login')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function handleStaffLoginSuccess(sessionData) {
    setStaffSession(sessionData)
    setActiveView('staff-menu')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function handleStaffLogout() {
    setStaffSession(null)
    setActiveView('home')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function handleOpenFosterHomes() {
    setActiveView('foster-homes')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function handleOpenFairQr() {
    setActiveView('fair-qr')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function handleBackToStaffMenu() {
    setActiveView('staff-menu')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function handleBackToHome() {
    setActiveView('home')
    window.scrollTo({ top: 0, behavior: 'smooth' })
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
        onUpdateProfile={setStaffProfile}
        onOpenFosterHomes={handleOpenFosterHomes}
        onOpenFairQr={handleOpenFairQr}
        onBackHome={handleBackToHome}
        onLogout={handleStaffLogout}
      />
    )
  }

  if (activeView === 'foster-homes') {
    return <FosterHomesPage onBack={handleBackToStaffMenu} />
  }

  if (activeView === 'fair-qr') {
    return <AdoptionFairQrPage onBack={handleBackToStaffMenu} />
  }

  return (
    <div id="inicio" className="mx-auto flow-root min-h-dvh max-w-md">
      <div className="mx-[16px] my-[24px] pb-24 space-y-7">
        <Header onOpenStaffLogin={handleOpenStaffArea} />

        <main className="space-y-8">
          <HeroSection
            availableCount={AVAILABLE_ADOPTION_COUNT}
            onViewAnimals={() => handleTabChange('adotar')}
          />

          <HelpSection />

          <AdoptionFairSection pets={FAIR_PETS_TODAY} />
        </main>
      </div>

      <BottomNavBar activeTab={activeTab} onTabChange={handleTabChange} />
    </div>
  )
}

export default App
