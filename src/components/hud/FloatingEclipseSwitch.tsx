import { Compass, Moon, Sun } from 'lucide-react'
import { STATIONS, useAppStore } from '../../store/useAppStore'

/**
 * Top-right Floating Eclipse Switch (Sun/Moon Ankh) during SPATIAL_TOUR:
 * Instantly flips Divine <-> Twilight AT THE SAME POS (including inside Pos 04)
 * with RealmMorphShader radial shockwave, plus compact EN/ID & Dashboard portal links.
 */
export function FloatingEclipseSwitch() {
  const phase = useAppStore((s) => s.phase)
  const activeRealm = useAppStore((s) => s.activeRealm)
  const currentPos = useAppStore((s) => s.currentPos)
  const lang = useAppStore((s) => s.lang)
  const triggerInstantRealmSwitch = useAppStore((s) => s.triggerInstantRealmSwitch)
  const toggleLang = useAppStore((s) => s.toggleLang)
  const setPhase = useAppStore((s) => s.setPhase)

  if (phase !== 'SPATIAL_TOUR') return null

  const isDivine = activeRealm === 'divine'
  const station = STATIONS[currentPos]

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-start justify-between px-5 sm:px-8 py-5 select-none">
      {/* Top-Left Minimalist Spatial Breadcrumb */}
      <div className="pointer-events-auto space-y-0.5">
        <button
          type="button"
          onClick={() => setPhase('DASHBOARD_PORTAL')}
          className="inline-flex items-center gap-2 borderless-eyebrow text-[10px] hover:opacity-100 opacity-90 transition-opacity"
        >
          <Compass className="h-3.5 w-3.5" />
          <span>☥ NEPHTHYA ANYA · UVER ID</span>
        </button>
        <p className="borderless-heading text-xs sm:text-sm font-semibold">
          POS {station.code} — {isDivine ? station.divineName : station.twilightName}
        </p>
      </div>

      {/* Top-Right Controls: Lang + Sun/Moon Ankh Floating Eclipse Switch */}
      <div className="pointer-events-auto flex items-center gap-5">
        <button
          id="tour-lang-toggle"
          type="button"
          onClick={toggleLang}
          className="editorial-cta text-xs"
        >
          {lang.toUpperCase()}
        </button>

        <button
          id="floating-eclipse-switch"
          type="button"
          onClick={triggerInstantRealmSwitch}
          aria-label="Switch realm between Divine and Twilight"
          className="editorial-cta text-xs"
        >
          {isDivine ? (
            <Sun className="h-4 w-4 text-[#D4AF37]" />
          ) : (
            <Moon className="h-4 w-4 text-[#00F0FF]" />
          )}
          <span>{isDivine ? 'DIVINE ☥' : 'TWILIGHT ☥'}</span>
        </button>
      </div>
    </header>
  )
}
