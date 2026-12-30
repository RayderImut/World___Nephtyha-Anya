import { Compass, RotateCcw } from 'lucide-react'
import { useAppStore } from '../../store/useAppStore'

/**
 * Minimalist peripheral HUD for COVER_360:
 * All primary Cover identity & hero explanation now float inside 3D world space
 * right beside the main Cover character (`Cover360Scene.tsx`) rather than sticking to screen.
 */
export function CoverOverlay() {
  const phase = useAppStore((s) => s.phase)
  const lang = useAppStore((s) => s.lang)
  const toggleLang = useAppStore((s) => s.toggleLang)

  if (phase !== 'COVER_360') return null

  const resetFrontView = () => {
    window.dispatchEvent(new CustomEvent('nephthya:reset-cover-view'))
  }

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-5 sm:p-8 select-none">
      {/* Top Peripheral Controls: Reset Front View & Language Toggle */}
      <div className="flex items-center justify-between">
        <p className="borderless-eyebrow text-[10px] text-[#7A520B]">
          ☥ NEPHTHYA ANYA · 360° GOLDEN OASIS
        </p>

        <div className="pointer-events-auto flex items-center gap-5">
          <button
            id="cover-reset-view-btn"
            type="button"
            onClick={resetFrontView}
            className="editorial-cta text-xs"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>{lang === 'id' ? 'Pandangan Depan' : 'Front View'}</span>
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

      {/* Bottom Subtle Interaction Hint (leaves room on left for AudioToggle) */}
      <div className="flex flex-wrap items-center justify-end gap-4 text-[11px] text-[#5C3F14]">
        <div className="inline-flex items-center gap-2 tracking-[0.16em] uppercase">
          <Compass className="h-3.5 w-3.5 text-[#B5830E]" />
          <span>
            {lang === 'id'
              ? 'Gerakkan kursor ke kiri/kanan untuk memutar 360° · Gulir ke bawah untuk masuk Mode Dashboard'
              : 'Move cursor left/right to rotate 360° · Scroll down to enter Dashboard Mode'}
          </span>
        </div>
      </div>
    </div>
  )
}
