import { ArrowRight, LogOut } from 'lucide-react'
import { useAppStore } from '../../store/useAppStore'

/**
 * Pos04ChamberHUD — Minimalist Interior Controls while inside Pos 04 Chamber.
 * (Stage A Gate Dashboard now floats in 3D world space inside Pos04ReflectiveChamber.tsx!)
 */
export function Pos04ChamberHUD() {
  const phase = useAppStore((s) => s.phase)
  const activeRealm = useAppStore((s) => s.activeRealm)
  const lang = useAppStore((s) => s.lang)
  const isInsidePos04 = useAppStore((s) => s.isInsidePos04)
  const exitPos04Chamber = useAppStore((s) => s.exitPos04Chamber)

  if (phase !== 'SPATIAL_TOUR' || !isInsidePos04) return null

  const isDivine = activeRealm === 'divine'

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-7 z-30 flex flex-col items-center gap-3 px-6 select-none">
      <p className="borderless-eyebrow text-[10px] text-center">
        {isDivine
          ? 'THE LOTUS REFLECTIVE CHAMBER · 100+ ARCHIVES · 360° FREE-LOOK'
          : 'THE OBSIDIAN REFLECTIVE CHAMBER · 100+ ARCHIVES · 360° FREE-LOOK'}
      </p>
      <p className="borderless-muted text-xs text-center max-w-xl">
        {lang === 'id'
          ? 'Putar 360° dengan kursor/seret · Hover baris untuk slow-mo · Klik gambar untuk Lightbox 2K · Klik kolam air untuk riak'
          : 'Look around 360° with cursor/drag · Hover any row for slow-mo · Click any image for 2K Lightbox · Click water for ripples'}
      </p>
      <div className="pointer-events-auto flex items-center gap-8 pt-1">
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
  )
}
