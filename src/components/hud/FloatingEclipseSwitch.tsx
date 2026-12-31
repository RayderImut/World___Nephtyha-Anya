import { useEffect, useRef, useState } from 'react'
import { Compass, DoorOpen, Moon, Settings, Square, Sun } from 'lucide-react'
import { STATIONS, useAppStore } from '../../store/useAppStore'
import { GlobalLanguagePicker } from './GlobalLanguagePicker'

/**
 * Top HUD Bar & Floating Eclipse Switch during SPATIAL_TOUR:
 * - Icon-only Settings gear button (`#tour-sensitivity-btn`) for adjusting cursor drag sensitivity
 *   (especially useful at Pos 02 Concave Hall of Costumes & Pos 04 Gallery), with hover tooltip
 *   and automatic click-outside close.
 * - Live Auto-Play indicator & 1-click Stop pill when Auto-Play Tour is running.
 * - Exit Door button (`#exit-mode-btn`) right beside the Language translator button (`#tour-lang-toggle`).
 * - Instant Divine <-> Twilight switch AT THE SAME POS (`#floating-eclipse-switch`).
 */
export function FloatingEclipseSwitch() {
  const phase = useAppStore((s) => s.phase)
  const activeRealm = useAppStore((s) => s.activeRealm)
  const currentPos = useAppStore((s) => s.currentPos)
  const lang = useAppStore((s) => s.lang)
  const lookSensitivity = useAppStore((s) => s.lookSensitivity)
  const setLookSensitivity = useAppStore((s) => s.setLookSensitivity)
  const triggerInstantRealmSwitch = useAppStore((s) => s.triggerInstantRealmSwitch)
  const returnToDashboardPortal = useAppStore((s) => s.returnToDashboardPortal)
  const autoPlayActive = useAppStore((s) => s.autoPlayActive)
  const autoPlayIntervalSec = useAppStore((s) => s.autoPlayIntervalSec)
  const stopAutoPlayTour = useAppStore((s) => s.stopAutoPlayTour)

  const [showSensPanel, setShowSensPanel] = useState(false)
  const [hoverSensBtn, setHoverSensBtn] = useState(false)
  const [hoverExitBtn, setHoverExitBtn] = useState(false)
  const [hoverRealmBtn, setHoverRealmBtn] = useState(false)
  const sensWrapperRef = useRef<HTMLDivElement>(null)

  // Always clear hover tooltips & popups on phase or realm transitions so nothing ever sticks
  useEffect(() => {
    setHoverExitBtn(false)
    setHoverSensBtn(false)
    setHoverRealmBtn(false)
    setShowSensPanel(false)
  }, [phase, activeRealm])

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

  if (phase !== 'SPATIAL_TOUR') return null

  const isDivine = activeRealm === 'divine'
  const station = STATIONS[currentPos]

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-30 flex flex-wrap items-start justify-between gap-3 px-5 sm:px-8 py-5 select-none">
      {/* Top-Left Minimalist Spatial Breadcrumb */}
      <div className="pointer-events-auto space-y-0.5">
        <button
          type="button"
          onClick={returnToDashboardPortal}
          className="inline-flex items-center gap-2 borderless-eyebrow text-[10px] hover:opacity-100 opacity-90 transition-opacity"
        >
          <Compass className="h-3.5 w-3.5" />
          <span>☥ NEPHTHYA ANYA · UVER ID</span>
        </button>
        <p className="borderless-heading text-xs sm:text-sm font-semibold">
          POS {station.code} — {isDivine ? station.divineName : station.twilightName}
        </p>
      </div>

      {/* Top-Right Controls: Auto-Play Stop Pill + Settings Gear + Exit Door Icon + Globe + Divine/Twilight Switch */}
      <div className="pointer-events-auto flex items-center gap-4 sm:gap-5">
        {autoPlayActive && (
          <button
            id="stop-autoplay-btn"
            type="button"
            onClick={stopAutoPlayTour}
            className="inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-[10.5px] font-bold tracking-[0.16em] uppercase shadow-lg backdrop-blur-md transition-transform hover:scale-105"
            style={{
              background: isDivine
                ? 'linear-gradient(135deg, rgba(255, 250, 236, 0.94), rgba(252, 236, 198, 0.92))'
                : 'linear-gradient(135deg, rgba(16, 22, 42, 0.94), rgba(10, 14, 28, 0.92))',
              border: isDivine
                ? '1px solid rgba(184, 131, 20, 0.5)'
                : '1px solid rgba(92, 238, 255, 0.5)',
              color: isDivine ? '#7A4A03' : '#5CEEFF',
            }}
          >
            <span className="h-2 w-2 rounded-full bg-current animate-pulse" />
            <span>
              AUTO-PLAY · {autoPlayIntervalSec}s
            </span>
            <Square className="h-3 w-3 fill-current" />
          </button>
        )}
        {/* Icon-Only Sensitivity Gear Control */}
        <div
          ref={sensWrapperRef}
          className="relative"
          onMouseEnter={() => setHoverSensBtn(true)}
          onMouseLeave={() => setHoverSensBtn(false)}
        >
          <button
            id="tour-sensitivity-btn"
            type="button"
            onClick={() => setShowSensPanel((v) => !v)}
            aria-label={lang === 'id' ? 'Pengaturan Sensitivitas Kursor' : 'Cursor Sensitivity Settings'}
            aria-expanded={showSensPanel}
            className="editorial-cta text-xs"
          >
            <Settings className="h-4 w-4" />
          </button>

          {hoverSensBtn && !showSensPanel && (
            <div
              role="tooltip"
              className="pointer-events-none absolute right-0 mt-2.5 w-64 rounded-xl px-4 py-3 shadow-xl backdrop-blur-md"
              style={{
                background: isDivine
                  ? 'linear-gradient(145deg, rgba(255, 250, 236, 0.95), rgba(252, 236, 198, 0.92))'
                  : 'linear-gradient(145deg, rgba(16, 20, 38, 0.95), rgba(10, 12, 24, 0.92))',
                border: isDivine
                  ? '1px solid rgba(184, 131, 20, 0.38)'
                  : '1px solid rgba(92, 238, 255, 0.32)',
                color: isDivine ? '#2A1C13' : '#F8FAFF',
              }}
            >
              <p
                className="font-display text-[10px] font-bold tracking-[0.2em] uppercase"
                style={{ color: isDivine ? '#9A6B12' : '#5CEEFF' }}
              >
                {lang === 'id' ? 'Sensitivitas Kursor' : 'Cursor Sensitivity'}
              </p>
              <p
                className="mt-1 text-[11px] leading-relaxed"
                style={{ color: isDivine ? '#4E3624' : '#CFD7EC' }}
              >
                {lang === 'id'
                  ? 'Atur kecepatan seret kamera agar nyaman dan tidak licin. Klik untuk membuka slider.'
                  : 'Adjust camera drag speed for smooth, non-slippery control. Click to open slider.'}
              </p>
            </div>
          )}

          {showSensPanel && (
            <div
              className="absolute right-0 mt-2.5 w-64 rounded-xl p-4 shadow-2xl backdrop-blur-md space-y-3"
              style={{
                background: isDivine
                  ? 'linear-gradient(145deg, rgba(255, 250, 236, 0.96), rgba(252, 236, 198, 0.94))'
                  : 'linear-gradient(145deg, rgba(16, 20, 38, 0.96), rgba(10, 12, 24, 0.94))',
                border: isDivine
                  ? '1px solid rgba(184, 131, 20, 0.42)'
                  : '1px solid rgba(92, 238, 255, 0.36)',
                color: isDivine ? '#2A1C13' : '#F8FAFF',
              }}
            >
              <div
                className="flex items-center justify-between text-[10px] font-bold tracking-[0.18em] uppercase"
                style={{ color: isDivine ? '#7A520B' : '#5CEEFF' }}
              >
                <label htmlFor="tour-sensitivity-slider">
                  {lang === 'id' ? 'Sensitivitas Kursor' : 'Cursor Sensitivity'}
                </label>
                <span>{lookSensitivity.toFixed(1)}x</span>
              </div>
              <input
                id="tour-sensitivity-slider"
                type="range"
                min={0.3}
                max={2.5}
                step={0.1}
                value={lookSensitivity}
                onChange={(e) => setLookSensitivity(parseFloat(e.target.value))}
                className={`w-full cursor-pointer ${isDivine ? 'accent-[#B88314]' : 'accent-[#5CEEFF]'}`}
              />
              <div className="flex items-center justify-between text-[10px] font-semibold tracking-wider opacity-85">
                {[0.5, 1.0, 1.5, 2.2].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setLookSensitivity(preset)}
                    className={`px-1.5 py-0.5 rounded transition-colors ${
                      Math.abs(lookSensitivity - preset) < 0.05
                        ? isDivine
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

        {/* Icon-Only Exit Door Button with Interactive Visual Hover Tooltip */}
        <div
          className="relative"
          onMouseEnter={() => setHoverExitBtn(true)}
          onMouseLeave={() => setHoverExitBtn(false)}
        >
          <button
            id="exit-mode-btn"
            type="button"
            onClick={() => {
              setHoverExitBtn(false)
              returnToDashboardPortal()
            }}
            aria-label={lang === 'id' ? 'Keluar ke Dashboard Mode' : 'Exit to Dashboard Mode'}
            className="editorial-cta text-xs"
          >
            <DoorOpen className="h-4 w-4" />
          </button>

          {hoverExitBtn && (
            <div
              role="tooltip"
              className="pointer-events-none absolute right-0 mt-2.5 w-56 rounded-xl px-4 py-3 shadow-xl backdrop-blur-md transition-all duration-200"
              style={{
                background: isDivine
                  ? 'linear-gradient(145deg, rgba(255, 250, 236, 0.96), rgba(252, 236, 198, 0.93))'
                  : 'linear-gradient(145deg, rgba(16, 20, 38, 0.95), rgba(10, 12, 24, 0.93))',
                border: isDivine
                  ? '1px solid rgba(184, 131, 20, 0.42)'
                  : '1px solid rgba(92, 238, 255, 0.36)',
                color: isDivine ? '#2A1C13' : '#F8FAFF',
              }}
            >
              <p
                className="font-display text-[10px] font-bold tracking-[0.2em] uppercase"
                style={{ color: isDivine ? '#9A6B12' : '#5CEEFF' }}
              >
                {lang === 'id' ? 'Keluar ke Dashboard Mode' : 'Exit to Dashboard Mode'}
              </p>
              <p
                className="mt-1 text-[11px] leading-relaxed"
                style={{ color: isDivine ? '#4E3624' : '#CFD7EC' }}
              >
                {lang === 'id'
                  ? 'Kembali ke gerbang pemilihan Mode Divine & Twilight.'
                  : 'Return to the Divine & Twilight mode selection portal.'}
              </p>
            </div>
          )}
        </div>

        <GlobalLanguagePicker isBright={isDivine} id="tour-lang-toggle" />

        <div
          className="relative"
          onMouseEnter={() => setHoverRealmBtn(true)}
          onMouseLeave={() => setHoverRealmBtn(false)}
        >
          <button
            id="floating-eclipse-switch"
            type="button"
            onClick={triggerInstantRealmSwitch}
            aria-label="Switch realm between Divine and Twilight"
            className="editorial-cta text-xs"
          >
            {isDivine ? (
              <Sun className="h-4 w-4 text-[#C69214]" />
            ) : (
              <Moon className="h-4 w-4 text-[#00F0FF]" />
            )}
            <span>{isDivine ? 'DIVINE ☥' : 'TWILIGHT ☥'}</span>
          </button>

          {hoverRealmBtn && (
            <div
              role="tooltip"
              className="pointer-events-none absolute right-0 mt-2.5 w-64 rounded-xl px-4 py-3 shadow-2xl backdrop-blur-md transition-all duration-200"
              style={{
                background: isDivine
                  ? 'linear-gradient(145deg, rgba(255, 250, 236, 0.96), rgba(252, 236, 198, 0.94))'
                  : 'linear-gradient(145deg, rgba(16, 20, 38, 0.96), rgba(10, 12, 24, 0.94))',
                border: isDivine
                  ? '1px solid rgba(184, 131, 20, 0.45)'
                  : '1px solid rgba(92, 238, 255, 0.4)',
                color: isDivine ? '#2A1C13' : '#F8FAFF',
              }}
            >
              <p
                className="font-display text-[10px] font-bold tracking-[0.2em] uppercase"
                style={{ color: isDivine ? '#9A6B12' : '#5CEEFF' }}
              >
                {isDivine
                  ? lang === 'id'
                    ? 'Beralih ke Mode Twilight'
                    : 'Switch to Twilight Mode'
                  : lang === 'id'
                    ? 'Beralih ke Mode Divine'
                    : 'Switch to Divine Mode'}
              </p>
              <p
                className="mt-1 text-[11px] leading-relaxed"
                style={{ color: isDivine ? '#4E3624' : '#CFD7EC' }}
              >
                {isDivine
                  ? lang === 'id'
                    ? 'Klik untuk berpindah ke dunia malam berbintang Obsidian Eclipse & melanjutkan pos terakhirmu.'
                    : 'Click to cross into the starry Obsidian Eclipse realm & resume your last station.'
                  : lang === 'id'
                    ? 'Klik untuk berpindah ke kuil fajar emas Golden Dawn & melanjutkan pos terakhirmu.'
                    : 'Click to cross into the sunlit Golden Dawn temple & resume your last station.'}
              </p>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
