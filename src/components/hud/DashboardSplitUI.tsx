import { useMemo } from 'react'
import { ArrowLeft } from 'lucide-react'
import { useAppStore } from '../../store/useAppStore'
import { REALM_ASSETS, resolveImageSrc } from '../../utils/AssetRegistry'

/**
 * Minimalist peripheral HUD for Phase 2 (`DASHBOARD_PORTAL`) & 3s Transition (`TRANSITION_3S`):
 * The actual Divine / Twilight split-selection UI now floats in 3D world space inside
 * `DashboardPortal3D.tsx` (NOT attached to the screen!).
 */
export function DashboardSplitUI() {
  const phase = useAppStore((s) => s.phase)
  const lang = useAppStore((s) => s.lang)
  const activeRealm = useAppStore((s) => s.activeRealm)
  const hoveredRealm = useAppStore((s) => s.hoveredDashboardRealm)
  const transitionProgress = useAppStore((s) => s.transitionProgress)
  const setPhase = useAppStore((s) => s.setPhase)

  const divineClick = REALM_ASSETS.divine.dashboard_click
  const twilightClick = REALM_ASSETS.twilight.dashboard_click

  const divineClickSrc = useMemo(
    () => resolveImageSrc(divineClick.path, 'divine', 'character', divineClick.title, divineClick.subtitle, 102),
    [divineClick]
  )
  const twilightClickSrc = useMemo(
    () => resolveImageSrc(twilightClick.path, 'twilight', 'character', twilightClick.title, twilightClick.subtitle, 202),
    [twilightClick]
  )

  if (phase !== 'DASHBOARD_PORTAL' && phase !== 'TRANSITION_3S') return null

  // During 3s transition: zoom-in & fade-out of chosen transition character
  if (phase === 'TRANSITION_3S') {
    const isDiv = activeRealm === 'divine'
    const zoomScale = 1 + transitionProgress * 1.45
    const fadeOpacity = Math.max(0, 1 - transitionProgress * 1.25)

    return (
      <div className="pointer-events-none fixed inset-0 z-30 flex items-center justify-center overflow-hidden select-none">
        <img
          src={isDiv ? divineClickSrc : twilightClickSrc}
          alt={isDiv ? divineClick.title : twilightClick.title}
          className="h-[82vh] max-w-[92vw] object-contain"
          style={{
            transform: `scale(${zoomScale.toFixed(3)})`,
            opacity: fadeOpacity,
          }}
        />
        <div
          className="absolute bottom-10 text-center transition-opacity duration-500"
          style={{ opacity: fadeOpacity }}
        >
          <p className="borderless-eyebrow">
            {isDiv ? 'ENTERING GOLDEN DAWN · POS 00' : 'ENTERING OBSIDIAN ECLIPSE · POS 00'}
          </p>
        </div>
      </div>
    )
  }

  const isBright = hoveredRealm === 'divine'

  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-center justify-between px-6 py-5 select-none">
      <button
        type="button"
        onClick={() => setPhase('COVER_360')}
        className="pointer-events-auto editorial-cta text-xs"
        style={{ color: isBright ? '#2A1C13' : '#F8FAFF' }}
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>{lang === 'id' ? 'Kembali ke Cover 360°' : 'Back to Cover 360°'}</span>
      </button>

      <p
        className="text-[10px] font-semibold tracking-[0.22em] uppercase"
        style={{ color: isBright ? '#8C5E12' : '#9FD8F0' }}
      >
        {lang === 'id'
          ? 'Arahkan kursor ke atas (Divine) atau ke bawah (Twilight) · Klik untuk masuk'
          : 'Aim cursor up (Divine) or down (Twilight) · Click to enter'}
      </p>
    </div>
  )
}
