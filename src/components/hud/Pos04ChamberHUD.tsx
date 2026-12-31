import { useEffect, useState } from 'react'
import { ArrowRight, ChevronDown, ChevronUp, LogOut } from 'lucide-react'
import { useAppStore } from '../../store/useAppStore'

/**
 * Pos04ChamberHUD — Ultra-Clean Bottom-Edge Arrow Toggle while inside Pos 04 Gallery:
 * - Both the info panel AND the bottom-edge up-arrow button are hidden by default.
 * - Moving the cursor very close to the bottom browser edge reveals the sleek up-arrow button.
 * - Clicking the up-arrow button expands the Pos 04 info & navigation bar.
 * - Moving the cursor away smoothly hides both the info bar and the arrow button again.
 * - Identical behavior in Mode Divine and Mode Twilight.
 */
export function Pos04ChamberHUD() {
  const phase = useAppStore((s) => s.phase)
  const activeRealm = useAppStore((s) => s.activeRealm)
  const lang = useAppStore((s) => s.lang)
  const isInsidePos04 = useAppStore((s) => s.isInsidePos04)
  const exitPos04Chamber = useAppStore((s) => s.exitPos04Chamber)

  const [arrowVisible, setArrowVisible] = useState(false)
  const [infoOpen, setInfoOpen] = useState(false)

  useEffect(() => {
    if (phase !== 'SPATIAL_TOUR' || !isInsidePos04) {
      setArrowVisible(false)
      setInfoOpen(false)
      return
    }

    const onPointerMove = (e: PointerEvent) => {
      const distFromBottom = window.innerHeight - e.clientY
      if (distFromBottom <= 72) {
        setArrowVisible(true)
      } else if (distFromBottom > 190) {
        setArrowVisible(false)
        setInfoOpen(false)
      } else if (!infoOpen && distFromBottom > 110) {
        setArrowVisible(false)
      }
    }

    window.addEventListener('pointermove', onPointerMove, { passive: true })
    return () => window.removeEventListener('pointermove', onPointerMove)
  }, [phase, isInsidePos04, infoOpen])

  if (phase !== 'SPATIAL_TOUR' || !isInsidePos04) return null

  const isDivine = activeRealm === 'divine'

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-30 flex flex-col items-center px-6 pb-1.5 select-none"
      style={{ pointerEvents: 'none' }}
      onMouseLeave={() => {
        setArrowVisible(false)
        setInfoOpen(false)
      }}
    >
      {/* Hidden Pos 04 Info & Controls Panel (ONLY opens when clicking the bottom-edge arrow button) */}
      <div
        className={`spatial-info-veil-compact mb-2 flex flex-col items-center gap-2.5 max-w-2xl transition-all duration-300 ease-out ${
          infoOpen
            ? 'pointer-events-auto translate-y-0 opacity-100'
            : 'pointer-events-none translate-y-[125%] opacity-0'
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

      {/* Ultra-Low Bottom-Edge Up-Arrow Button (Reveals on bottom-edge hover, opens info on click) */}
      <button
        id="pos04-info-arrow-btn"
        type="button"
        onClick={() => setInfoOpen((v) => !v)}
        onMouseEnter={() => setArrowVisible(true)}
        aria-label={
          infoOpen
            ? lang === 'id'
              ? 'Sembunyikan informasi Pos 04'
              : 'Hide Pos 04 info'
            : lang === 'id'
              ? 'Tampilkan informasi Pos 04'
              : 'Show Pos 04 info'
        }
        className={`flex h-7 w-12 items-center justify-center rounded-full shadow-xl backdrop-blur-md transition-all duration-300 ease-out hover:scale-110 ${
          arrowVisible || infoOpen
            ? 'pointer-events-auto translate-y-0 opacity-100'
            : 'pointer-events-none translate-y-10 opacity-0'
        }`}
        style={{
          background: isDivine
            ? 'linear-gradient(135deg, rgba(255, 250, 236, 0.92), rgba(248, 228, 182, 0.9))'
            : 'linear-gradient(135deg, rgba(16, 22, 42, 0.92), rgba(10, 14, 28, 0.9))',
          border: isDivine
            ? '1px solid rgba(184, 131, 20, 0.55)'
            : '1px solid rgba(92, 238, 255, 0.55)',
          color: isDivine ? '#7A4A03' : '#5CEEFF',
        }}
      >
        {infoOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
      </button>
    </div>
  )
}
