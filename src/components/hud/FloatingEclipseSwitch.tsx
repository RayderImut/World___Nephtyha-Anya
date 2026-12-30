import { Compass, DoorOpen, Moon, Sun } from 'lucide-react'
import { STATIONS, useAppStore } from '../../store/useAppStore'

/**
 * Top HUD Bar & Floating Eclipse Switch during SPATIAL_TOUR:
 * - Exit Door button (`#exit-mode-btn`) right beside the Language translator button (`#tour-lang-toggle`),
 *   styled identically (`editorial-cta text-xs`), returning cleanly to the Divine / Twilight Dashboard selection.
 * - Instant Divine <-> Twilight switch AT THE SAME POS (`#floating-eclipse-switch`).
 */
export function FloatingEclipseSwitch() {
  const phase = useAppStore((s) => s.phase)
  const activeRealm = useAppStore((s) => s.activeRealm)
  const currentPos = useAppStore((s) => s.currentPos)
  const lang = useAppStore((s) => s.lang)
  const triggerInstantRealmSwitch = useAppStore((s) => s.triggerInstantRealmSwitch)
  const toggleLang = useAppStore((s) => s.toggleLang)
  const returnToDashboardPortal = useAppStore((s) => s.returnToDashboardPortal)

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

      {/* Top-Right Controls: Exit Door (beside ID/EN translator) + ID/EN + Divine/Twilight Switch */}
      <div className="pointer-events-auto flex items-center gap-4 sm:gap-6">
        <button
          id="exit-mode-btn"
          type="button"
          onClick={returnToDashboardPortal}
          title={
            lang === 'id'
              ? 'Keluar ke pemilihan Mode Divine / Twilight'
              : 'Exit to Divine / Twilight Mode Selection'
          }
          aria-label={
            lang === 'id'
              ? 'Keluar ke pemilihan Mode Divine atau Twilight'
              : 'Exit to Divine or Twilight Mode Selection'
          }
          className="editorial-cta text-xs"
        >
          <DoorOpen className="h-4 w-4" />
          <span>{lang === 'id' ? 'KELUAR' : 'EXIT'}</span>
        </button>

        <button
          id="tour-lang-toggle"
          type="button"
          onClick={toggleLang}
          title={lang === 'id' ? 'Ganti Bahasa (ID / EN)' : 'Switch Language (EN / ID)'}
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
            <Sun className="h-4 w-4 text-[#C69214]" />
          ) : (
            <Moon className="h-4 w-4 text-[#00F0FF]" />
          )}
          <span>{isDivine ? 'DIVINE ☥' : 'TWILIGHT ☥'}</span>
        </button>
      </div>
    </header>
  )
}
