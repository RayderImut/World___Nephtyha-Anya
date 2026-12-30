import { useMemo, useState } from 'react'
import { ArrowLeft, Info } from 'lucide-react'
import { useAppStore } from '../../store/useAppStore'
import { REALM_ASSETS, resolveImageSrc } from '../../utils/AssetRegistry'

/**
 * Minimalist peripheral HUD for Phase 2 (`DASHBOARD_PORTAL`) & 3s Transition (`TRANSITION_3S`):
 * - Top-left: Return to Cover 360°
 * - Top-right: Single Info (`i`) button — reveals dashboard guide tooltip cleanly on hover/click.
 */
export function DashboardSplitUI() {
  const phase = useAppStore((s) => s.phase)
  const lang = useAppStore((s) => s.lang)
  const activeRealm = useAppStore((s) => s.activeRealm)
  const hoveredRealm = useAppStore((s) => s.hoveredDashboardRealm)
  const transitionProgress = useAppStore((s) => s.transitionProgress)
  const setPhase = useAppStore((s) => s.setPhase)
  const [showInfo, setShowInfo] = useState(false)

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
    <div className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-start justify-between px-6 py-5 select-none">
      <button
        type="button"
        onClick={() => setPhase('COVER_360')}
        className="pointer-events-auto editorial-cta text-xs"
        style={{ color: isBright ? '#2A1C13' : '#F8FAFF' }}
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>{lang === 'id' ? 'Kembali ke Cover' : 'Back to Cover'}</span>
      </button>

      {/* Single Info (i) Button with Hover / Click Tooltip */}
      <div
        className="pointer-events-auto relative"
        onMouseEnter={() => setShowInfo(true)}
        onMouseLeave={() => setShowInfo(false)}
      >
        <button
          id="dashboard-info-btn"
          type="button"
          onClick={() => setShowInfo((v) => !v)}
          aria-label={lang === 'id' ? 'Informasi Navigasi Dashboard' : 'Dashboard Navigation Info'}
          aria-expanded={showInfo}
          className="editorial-cta text-xs"
          style={{ color: isBright ? '#2A1C13' : '#F8FAFF' }}
        >
          <Info className="h-4 w-4" />
        </button>

        {showInfo && (
          <div
            role="tooltip"
            className="absolute right-0 mt-2.5 w-72 rounded-xl px-4 py-3.5 shadow-2xl backdrop-blur-md transition-all duration-200 space-y-2.5"
            style={{
              background: isBright
                ? 'linear-gradient(145deg, rgba(255, 250, 236, 0.96), rgba(252, 236, 198, 0.93))'
                : 'linear-gradient(145deg, rgba(16, 20, 38, 0.95), rgba(10, 12, 24, 0.93))',
              border: isBright
                ? '1px solid rgba(184, 131, 20, 0.42)'
                : '1px solid rgba(92, 238, 255, 0.36)',
              color: isBright ? '#2A1C13' : '#F8FAFF',
            }}
          >
            <p
              className="font-display text-[10px] font-bold tracking-[0.22em] uppercase"
              style={{ color: isBright ? '#9A6B12' : '#5CEEFF' }}
            >
              {lang === 'id' ? 'Panduan Portal Dual-Realm' : 'Dual-Realm Portal Guide'}
            </p>
            <ul
              className="space-y-1.5 text-[11px] leading-relaxed"
              style={{ color: isBright ? '#4E3624' : '#CFD7EC' }}
            >
              <li className="flex items-start gap-2">
                <span className="font-bold shrink-0" style={{ color: isBright ? '#B5830E' : '#5CEEFF' }}>↑↓</span>
                <span>
                  {lang === 'id'
                    ? 'Arahkan ke atas (Divine) atau bawah (Twilight).'
                    : 'Aim up (Divine) or down (Twilight).'}
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-bold shrink-0" style={{ color: isBright ? '#B5830E' : '#5CEEFF' }}>↔</span>
                <span>
                  {lang === 'id'
                    ? 'Seret kiri / kanan (±90°) untuk menoleh lengkungan.'
                    : 'Drag left / right (±90°) to pan the curved arc.'}
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-bold shrink-0" style={{ color: isBright ? '#B5830E' : '#FF4D9A' }}>2×</span>
                <span>
                  {lang === 'id'
                    ? 'Klik 2 kali pada papan tema untuk masuk ke realm.'
                    : 'Double-click a theme board to enter the realm.'}
                </span>
              </li>
            </ul>
          </div>
        )}
      </div>
    </div>
  )
}
