import { useEffect, useState } from 'react'
import { ArrowRight, LogOut } from 'lucide-react'
import { useAppStore } from '../../store/useAppStore'

/**
 * Pos04ChamberHUD — Completely Hidden Bottom Dock while inside Pos 04 Chamber:
 * - Zero visible pill or bar by default so the 100+ gallery stays 100% unobstructed.
 * - Slides smoothly upward only when the cursor moves to the bottom edge of the screen.
 */
export function Pos04ChamberHUD() {
  const phase = useAppStore((s) => s.phase)
  const activeRealm = useAppStore((s) => s.activeRealm)
  const lang = useAppStore((s) => s.lang)
  const isInsidePos04 = useAppStore((s) => s.isInsidePos04)
  const exitPos04Chamber = useAppStore((s) => s.exitPos04Chamber)
  const [revealed, setRevealed] = useState(false)

  useEffect(() => {
    if (phase !== 'SPATIAL_TOUR' || !isInsidePos04) {
      setRevealed(false)
      return
    }

    const onPointerMove = (e: PointerEvent) => {
      const distFromBottom = window.innerHeight - e.clientY
      if (distFromBottom <= 95) {
        setRevealed(true)
      } else if (distFromBottom > 180) {
        setRevealed(false)
      }
    }

    window.addEventListener('pointermove', onPointerMove, { passive: true })
    return () => window.removeEventListener('pointermove', onPointerMove)
  }, [phase, isInsidePos04])

  if (phase !== 'SPATIAL_TOUR' || !isInsidePos04) return null

  const isDivine = activeRealm === 'divine'

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-30 flex flex-col items-center px-6 pb-5 pt-4 select-none transition-all duration-300 ease-out"
      onMouseEnter={() => setRevealed(true)}
      onMouseLeave={() => setRevealed(false)}
      style={{ pointerEvents: 'none' }}
    >
      {/* Sliding Chamber Info & Controls Dock (100% hidden until cursor approaches bottom edge) */}
      <div
        className={`spatial-info-veil-compact pointer-events-auto flex flex-col items-center gap-2.5 max-w-2xl transition-all duration-300 ease-out ${
          revealed
            ? 'translate-y-0 opacity-100'
            : 'translate-y-[125%] opacity-0 pointer-events-none'
        }`}
      >
        <p className="borderless-eyebrow text-[10px] text-center">
          {isDivine
            ? 'THE LOTUS REFLECTIVE CHAMBER · 100+ ARCHIVES · 360° DRAG & SLIDE'
            : 'THE OBSIDIAN REFLECTIVE CHAMBER · 100+ ARCHIVES · 360° DRAG & SLIDE'}
        </p>
        <p className="borderless-muted text-xs text-center max-w-xl">
          {lang === 'id'
            ? 'Seret (drag & slide) untuk putar 360° · Atur sensitivitas di ikon gerigi kanan atas · Klik gambar untuk Lightbox 2K'
            : 'Drag & slide to rotate 360° · Adjust sensitivity via top-right gear · Click any image for 2K Lightbox'}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-8 pt-1">
          <button
            id="pos04-exit-btn"
            type="button"
            onClick={() => exitPos04Chamber(false)}
            className="editorial-cta text-xs"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>{lang === 'id' ? 'Keluar ke Gerbang Pos 04' : 'Exit to Pos 04 Gate'}</span>
          </button>

          <button
            id="pos04-continue-pos05-btn"
            type="button"
            onClick={() => exitPos04Chamber(true)}
            className="editorial-cta text-xs"
          >
            <span>{lang === 'id' ? 'Lanjut ke Pos 05' : 'Continue to Pos 05'}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  )
}
