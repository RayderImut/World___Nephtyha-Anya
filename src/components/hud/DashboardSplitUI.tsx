import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, Info, Settings } from 'lucide-react'
import { useAppStore } from '../../store/useAppStore'
import { REALM_ASSETS, resolveImageSrc } from '../../utils/AssetRegistry'
import { GlobalLanguagePicker } from './GlobalLanguagePicker'

/**
 * Minimalist peripheral HUD for Phase 2 (`DASHBOARD_PORTAL`) & 3s Transition (`TRANSITION_3S`):
 * - Top-left: Return to Cover
 * - Top-right: Icon-only Settings gear (cursor sensitivity with click-outside close) + Single Info (`i`) button.
 */
export function DashboardSplitUI() {
  const phase = useAppStore((s) => s.phase)
  const lang = useAppStore((s) => s.lang)
  const activeRealm = useAppStore((s) => s.activeRealm)
  const hoveredRealm = useAppStore((s) => s.hoveredDashboardRealm)
  const transitionProgress = useAppStore((s) => s.transitionProgress)
  const lookSensitivity = useAppStore((s) => s.lookSensitivity)
  const setLookSensitivity = useAppStore((s) => s.setLookSensitivity)
  const [showInfo, setShowInfo] = useState(false)
  const [showSensPanel, setShowSensPanel] = useState(false)
  const [hoverSensBtn, setHoverSensBtn] = useState(false)
  const sensWrapperRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setShowInfo(false)
    setHoverSensBtn(false)
    setShowSensPanel(false)
  }, [phase])

  useEffect(() => {
    if (!showSensPanel) return
    const onPointerDownOutside = (e: PointerEvent) => {
      if (sensWrapperRef.current && !sensWrapperRef.current.contains(e.target as Node)) {
        setShowSensPanel(false)
      }
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowSensPanel(false)
    }
    document.addEventListener('pointerdown', onPointerDownOutside, true)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDownOutside, true)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [showSensPanel])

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
        onClick={() => window.dispatchEvent(new CustomEvent('nephthya:return-to-cover'))}
        className="pointer-events-auto editorial-cta text-xs"
        style={{ color: isBright ? '#2A1C13' : '#F8FAFF' }}
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>{lang === 'id' ? 'Kembali ke Cover' : 'Back to Cover'}</span>
      </button>

      {/* Top-Right: Icon-Only Sensitivity Gear + Global Language Globe + Single Info (i) Button */}
      <div className="pointer-events-auto flex items-center gap-4">
        <GlobalLanguagePicker isBright={isBright} id="dashboard-lang-toggle" />
        <div
          ref={sensWrapperRef}
          className="relative"
          onMouseEnter={() => setHoverSensBtn(true)}
          onMouseLeave={() => setHoverSensBtn(false)}
        >
          <button
            id="dashboard-sensitivity-btn"
            type="button"
            onClick={() => setShowSensPanel((v) => !v)}
            aria-label={lang === 'id' ? 'Pengaturan Sensitivitas Kursor' : 'Cursor Sensitivity Settings'}
            aria-expanded={showSensPanel}
            className="editorial-cta text-xs"
            style={{ color: isBright ? '#2A1C13' : '#F8FAFF' }}
          >
            <Settings className="h-4 w-4" />
          </button>

          {hoverSensBtn && !showSensPanel && (
            <div
              role="tooltip"
              className="pointer-events-none absolute right-0 mt-2.5 w-64 rounded-xl px-4 py-3 shadow-2xl backdrop-blur-md"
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
                className="font-display text-[10px] font-bold tracking-[0.2em] uppercase"
                style={{ color: isBright ? '#9A6B12' : '#5CEEFF' }}
              >
                {lang === 'id' ? 'Sensitivitas Kursor' : 'Cursor Sensitivity'}
              </p>
              <p
                className="mt-1 text-[11px] leading-relaxed"
                style={{ color: isBright ? '#4E3624' : '#CFD7EC' }}
              >
                {lang === 'id'
                  ? 'Atur kecepatan seret kiri/kanan pada papan Dashboard. Klik untuk membuka slider.'
                  : 'Adjust left/right drag speed on the Dashboard board. Click to open slider.'}
              </p>
            </div>
          )}

          {showSensPanel && (
            <div
              className="absolute right-0 mt-2.5 w-64 rounded-xl p-4 shadow-2xl backdrop-blur-md space-y-3"
              style={{
                background: isBright
                  ? 'linear-gradient(145deg, rgba(255, 250, 236, 0.96), rgba(252, 236, 198, 0.94))'
                  : 'linear-gradient(145deg, rgba(16, 20, 38, 0.96), rgba(10, 12, 24, 0.94))',
                border: isBright
                  ? '1px solid rgba(184, 131, 20, 0.42)'
                  : '1px solid rgba(92, 238, 255, 0.36)',
                color: isBright ? '#2A1C13' : '#F8FAFF',
              }}
            >
              <div
                className="flex items-center justify-between text-[10px] font-bold tracking-[0.18em] uppercase"
                style={{ color: isBright ? '#7A520B' : '#5CEEFF' }}
              >
                <label htmlFor="dashboard-sensitivity-slider">
                  {lang === 'id' ? 'Sensitivitas Kursor' : 'Cursor Sensitivity'}
                </label>
                <span>{lookSensitivity.toFixed(1)}x</span>
              </div>
              <input
                id="dashboard-sensitivity-slider"
                type="range"
                min={0.3}
                max={2.5}
                step={0.1}
                value={lookSensitivity}
                onChange={(e) => setLookSensitivity(parseFloat(e.target.value))}
                className={`w-full cursor-pointer ${isBright ? 'accent-[#B88314]' : 'accent-[#5CEEFF]'}`}
              />
              <div className="flex items-center justify-between text-[10px] font-semibold tracking-wider opacity-85">
                {[0.5, 1.0, 1.5, 2.2].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setLookSensitivity(preset)}
                    className={`px-1.5 py-0.5 rounded transition-colors ${
                      Math.abs(lookSensitivity - preset) < 0.05
                        ? isBright
                          ? 'bg-[#B88314]/25 font-bold'
                          : 'bg-[#5CEEFF]/25 font-bold'
                        : 'hover:opacity-100'
                    }`}
                  >
                    {preset.toFixed(1)}x
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Single Info (i) Button with Hover / Click Tooltip */}
        <div
          className="relative"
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
    </div>
  )
}
