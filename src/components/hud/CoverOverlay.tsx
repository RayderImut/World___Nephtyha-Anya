import { useEffect, useRef, useState } from 'react'
import { Compass, RotateCcw, Settings } from 'lucide-react'
import { useAppStore } from '../../store/useAppStore'

/**
 * Minimalist peripheral HUD for COVER_360:
 * - Top-left label: `☥ NEPHTHYA ANYA · GOLDEN OASIS`
 * - Top-right controls:
 *   * Icon-only Settings gear button (`editorial-cta`):
 *     - Hover: reveals a refined informative tooltip explaining manual drag sensitivity.
 *     - Click: opens the sensitivity slider & preset controls (0.3x – 2.5x).
 *     - Click outside / Escape: closes the sensitivity popup immediately.
 *   * Front View reset & Language toggle.
 */
export function CoverOverlay() {
  const phase = useAppStore((s) => s.phase)
  const lang = useAppStore((s) => s.lang)
  const lookSensitivity = useAppStore((s) => s.lookSensitivity)
  const setLookSensitivity = useAppStore((s) => s.setLookSensitivity)
  const toggleLang = useAppStore((s) => s.toggleLang)
  const [showSensPanel, setShowSensPanel] = useState(false)
  const [hoverSensBtn, setHoverSensBtn] = useState(false)
  const [showFrontLabel, setShowFrontLabel] = useState(false)
  const sensWrapperRef = useRef<HTMLDivElement>(null)
  const frontLabelTimerRef = useRef<number | null>(null)

  useEffect(() => {
    setHoverSensBtn(false)
    setShowSensPanel(false)
    setShowFrontLabel(false)
  }, [phase])

  useEffect(() => {
    return () => {
      if (frontLabelTimerRef.current !== null) {
        window.clearTimeout(frontLabelTimerRef.current)
      }
    }
  }, [])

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

  if (phase !== 'COVER_360') return null

  const resetFrontView = () => {
    window.dispatchEvent(new CustomEvent('nephthya:reset-cover-view'))
    setShowFrontLabel(true)
    if (frontLabelTimerRef.current !== null) {
      window.clearTimeout(frontLabelTimerRef.current)
    }
    frontLabelTimerRef.current = window.setTimeout(() => {
      setShowFrontLabel(false)
      frontLabelTimerRef.current = null
    }, 1800)
  }

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-5 sm:p-8 select-none">
      {/* Top Peripheral Controls */}
      <div className="flex items-start justify-between gap-4">
        <p className="borderless-eyebrow text-[10px] text-[#7A520B] pt-1">
          ☥ NEPHTHYA ANYA · GOLDEN OASIS
        </p>

        <div className="pointer-events-auto relative flex flex-wrap items-center justify-end gap-4 sm:gap-5">
          {/* Icon-Only Settings Gear Button for Sensitivity */}
          <div
            ref={sensWrapperRef}
            className="relative"
            onMouseEnter={() => setHoverSensBtn(true)}
            onMouseLeave={() => setHoverSensBtn(false)}
          >
            <button
              id="cover-sensitivity-btn"
              type="button"
              onClick={() => setShowSensPanel((v) => !v)}
              aria-label={lang === 'id' ? 'Pengaturan Sensitivitas Kursor' : 'Cursor Sensitivity Settings'}
              aria-expanded={showSensPanel}
              className="editorial-cta text-xs"
            >
              <Settings className="h-4 w-4" />
            </button>

            {/* Refined Informative Hover Tooltip (shown when hovering before clicking) */}
            {hoverSensBtn && !showSensPanel && (
              <div
                role="tooltip"
                className="pointer-events-none absolute right-0 mt-2.5 w-64 rounded-xl px-4 py-3 shadow-xl backdrop-blur-md transition-all duration-200"
                style={{
                  background: 'linear-gradient(145deg, rgba(255, 250, 236, 0.94), rgba(252, 236, 198, 0.9))',
                  border: '1px solid rgba(184, 131, 20, 0.38)',
                  color: '#2A1C13',
                }}
              >
                <p className="font-display text-[10px] font-bold tracking-[0.2em] uppercase text-[#9A6B12]">
                  {lang === 'id' ? 'Kontrol Sensitivitas Kursor' : 'Cursor Sensitivity Control'}
                </p>
                <p className="mt-1 text-[11px] leading-relaxed text-[#4E3624]">
                  {lang === 'id'
                    ? 'Atur kecepatan putar kamera saat kamu klik & seret layar. Klik tombol ini untuk membuka pengaturan.'
                    : 'Adjust how fast the camera rotates when you click & drag the screen. Click this button to customize.'}
                </p>
              </div>
            )}

            {/* Click-Activated Sensitivity Slider Panel */}
            {showSensPanel && (
              <div
                className="absolute right-0 mt-2.5 w-64 rounded-xl p-4 shadow-2xl backdrop-blur-md space-y-3"
                style={{
                  background: 'linear-gradient(145deg, rgba(255, 250, 236, 0.96), rgba(252, 236, 198, 0.94))',
                  border: '1px solid rgba(184, 131, 20, 0.42)',
                  color: '#2A1C13',
                }}
              >
                <div className="flex items-center justify-between text-[10px] font-bold tracking-[0.18em] uppercase text-[#7A520B]">
                  <label htmlFor="cover-sensitivity-slider">
                    {lang === 'id' ? 'Sensitivitas Kursor' : 'Cursor Sensitivity'}
                  </label>
                  <span>{lookSensitivity.toFixed(1)}x</span>
                </div>
                <input
                  id="cover-sensitivity-slider"
                  type="range"
                  min={0.3}
                  max={2.5}
                  step={0.1}
                  value={lookSensitivity}
                  onChange={(e) => setLookSensitivity(parseFloat(e.target.value))}
                  className="w-full accent-[#B88314] cursor-pointer"
                />
                <div className="flex items-center justify-between text-[10px] font-semibold tracking-wider text-[#6E502B]">
                  {[0.5, 1.0, 1.8, 2.5].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setLookSensitivity(preset)}
                      className={`px-1.5 py-0.5 rounded transition-colors ${
                        Math.abs(lookSensitivity - preset) < 0.05
                          ? 'bg-[#B88314]/20 text-[#2A1C13]'
                          : 'hover:text-[#2A1C13]'
                      }`}
                    >
                      {preset.toFixed(1)}x
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <button
            id="cover-reset-view-btn"
            type="button"
            onClick={resetFrontView}
            aria-label={lang === 'id' ? 'Pandangan Depan' : 'Front View'}
            className="editorial-cta text-xs transition-all duration-200"
          >
            <RotateCcw className="h-4 w-4 shrink-0" />
            {showFrontLabel && (
              <span className="whitespace-nowrap">
                {lang === 'id' ? 'Pandangan Depan' : 'Front View'}
              </span>
            )}
          </button>

          <button
            id="cover-lang-toggle"
            type="button"
            onClick={toggleLang}
            className="editorial-cta text-xs"
          >
            {lang.toUpperCase()}
          </button>
        </div>
      </div>

      {/* Bottom Subtle Interaction Hint */}
      <div className="flex flex-wrap items-center justify-end gap-4 text-[11px] text-[#5C3F14]">
        <div className="inline-flex items-center gap-2 tracking-[0.16em] uppercase">
          <Compass className="h-3.5 w-3.5 text-[#B5830E]" />
          <span>
            {lang === 'id' ? 'Seret untuk putar · Klik foto' : 'Drag to rotate · Click photo'}
          </span>
        </div>
      </div>
    </div>
  )
}
