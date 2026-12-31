import { useEffect } from 'react'
import { AudioEngine } from './audio/AudioEngine'
import { AudioToggle } from './components/hud/AudioToggle'
import { CinemaVideoDirector } from './components/hud/CinemaVideoDirector'
import { ConstellationHUD } from './components/hud/ConstellationHUD'
import { CoverOverlay } from './components/hud/CoverOverlay'
import { DashboardSplitUI } from './components/hud/DashboardSplitUI'
import { FloatingEclipseSwitch } from './components/hud/FloatingEclipseSwitch'
import { LightboxModal } from './components/hud/LightboxModal'
import { PhaseTransitionVeil } from './components/hud/PhaseTransitionVeil'
import { Pos04ChamberHUD } from './components/hud/Pos04ChamberHUD'
import { Pos07DangerZoneButton } from './components/hud/Pos07DangerZoneButton'
import { PreloaderOverlay } from './components/hud/PreloaderOverlay'
import { RayderPortfolioModal } from './components/hud/RayderPortfolioModal'
import { ToastNotification } from './components/hud/ToastNotification'
import { VideoModal } from './components/hud/VideoModal'
import { SceneManager } from './components/three/SceneManager'
import { useAppStore } from './store/useAppStore'

export function App() {
  const phase = useAppStore((s) => s.phase)
  const activeRealm = useAppStore((s) => s.activeRealm)
  const lang = useAppStore((s) => s.lang)
  const isAudioMuted = useAppStore((s) => s.isAudioMuted)
  const loadAllData = useAppStore((s) => s.loadAllData)

  // Hydrate all 7 JSON datasets on boot
  useEffect(() => {
    void loadAllData()
  }, [loadAllData])

  const hoveredDashboardRealm = useAppStore((s) => s.hoveredDashboardRealm)

  // Sync HTML data-theme & lang attributes
  useEffect(() => {
    const visualTheme =
      phase === 'PRELOADER' || phase === 'COVER_360'
        ? 'divine'
        : phase === 'DASHBOARD_PORTAL'
          ? hoveredDashboardRealm === 'divine'
            ? 'divine'
            : 'twilight'
          : activeRealm
    const root = document.documentElement
    root.setAttribute('data-theme', visualTheme)
    root.setAttribute('lang', lang)
    const metaTheme = document.querySelector('meta[name="theme-color"]')
    if (metaTheme) {
      metaTheme.setAttribute(
        'content',
        phase === 'PRELOADER'
          ? '#FFF6D6'
          : visualTheme === 'divine'
            ? '#F0D9B5'
            : '#1E2336'
      )
    }
    AudioEngine.setRealm(visualTheme)
  }, [phase, activeRealm, hoveredDashboardRealm, lang])

  // Sync AudioEngine mute state
  useEffect(() => {
    AudioEngine.setMuted(isAudioMuted)
  }, [isAudioMuted])

  // Global Escape handler for modals & Pos 04 interior chamber
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      const st = useAppStore.getState()
      if (st.isPortfolioOpen) {
        st.setPortfolioOpen(false)
      } else if (st.activeVideo) {
        st.setActiveVideo(null)
      } else if (st.lightboxItem) {
        st.setLightboxItem(null)
      } else if (st.isInsidePos04) {
        st.exitPos04Chamber(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  return (
    <div className="relative w-full min-h-screen">
      {/* Persistent 3D WebGL Spatial World */}
      <SceneManager />

      {/* Virtual Scroll Track (active only during SPATIAL_TOUR for Lenis + ScrollTrigger) */}
      {phase === 'SPATIAL_TOUR' && (
        <div
          id="spatial-scroll-spacer"
          aria-hidden="true"
          className="relative z-10 pointer-events-none w-full"
          style={{ height: '900vh' }}
        />
      )}

      {/* Phase Overlays & Global HUD */}
      <PreloaderOverlay />
      <CoverOverlay />
      <DashboardSplitUI />
      <FloatingEclipseSwitch />
      <ConstellationHUD />
      <Pos04ChamberHUD />
      <Pos07DangerZoneButton />
      <AudioToggle />
      <CinemaVideoDirector />
      <VideoModal />
      <LightboxModal />
      <RayderPortfolioModal />
      <PhaseTransitionVeil />
      <ToastNotification />
    </div>
  )
}

export default App
