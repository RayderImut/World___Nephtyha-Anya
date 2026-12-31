import { useEffect, useState } from 'react'
import { AlertTriangle, ArrowDown } from 'lucide-react'
import { useAppStore } from '../../store/useAppStore'

/**
 * Pos 07 Bottom-Right Interactive Danger Zone Warning Icon & Danger Zone Return Button:
 * - At Pos 07 ground level: displays warning triangle icon with hover card; clicking launches rocket ascent.
 * - Inside Danger Zone sky view: displays the 'Turun ke Pos 07' button cleanly at the very bottom-right corner.
 */
export function Pos07DangerZoneButton() {
  const phase = useAppStore((s) => s.phase)
  const currentPos = useAppStore((s) => s.currentPos)
  const activeRealm = useAppStore((s) => s.activeRealm)
  const pos07SkyView = useAppStore((s) => s.pos07SkyView)
  const setPos07SkyView = useAppStore((s) => s.setPos07SkyView)
  const lang = useAppStore((s) => s.lang)
  const [hovered, setHovered] = useState(false)

  useEffect(() => {
    setHovered(false)
  }, [phase, currentPos, activeRealm, pos07SkyView])

  if (phase !== 'SPATIAL_TOUR' || currentPos !== 7) return null

  const isDivine = activeRealm === 'divine'

  // When inside Danger Zone, place the 'Turun ke Pos 07' button at the very bottom-right corner
  if (pos07SkyView === 'danger_zone') {
    return (
      <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40 select-none">
        <button
          id="descend-danger-zone-btn"
          type="button"
          onClick={() => setPos07SkyView(null)}
          className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold tracking-[0.16em] uppercase shadow-2xl backdrop-blur-md transition-transform duration-200 hover:scale-105"
          style={{
            background: isDivine
              ? 'linear-gradient(145deg, rgba(255, 250, 236, 0.96), rgba(252, 236, 198, 0.94))'
              : 'linear-gradient(145deg, rgba(16, 22, 42, 0.96), rgba(10, 14, 28, 0.94))',
            border: isDivine
              ? '1px solid rgba(184, 131, 20, 0.5)'
              : '1px solid rgba(92, 238, 255, 0.48)',
            color: isDivine ? '#2A1C13' : '#F4F8FF',
          }}
        >
          <ArrowDown className="h-4 w-4" />
          <span>{lang === 'id' ? 'Turun ke Pos 07' : 'Descend to Pos 07'}</span>
        </button>
      </div>
    )
  }

  if (pos07SkyView !== null) return null

  return (
    <div
      className="fixed bottom-5 right-5 sm:bottom-7 sm:right-7 z-30 select-none"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div className="relative flex items-center justify-center">
        {/* Radiating blush aura ring when hovered */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -inset-2 rounded-full transition-all duration-300"
          style={{
            opacity: hovered ? 1 : 0,
            transform: hovered ? 'scale(1.18)' : 'scale(0.85)',
            background: isDivine
              ? 'radial-gradient(circle, rgba(251, 113, 133, 0.55) 0%, rgba(244, 63, 94, 0.25) 55%, transparent 75%)'
              : 'radial-gradient(circle, rgba(255, 126, 182, 0.65) 0%, rgba(255, 77, 148, 0.3) 55%, transparent 75%)',
            filter: 'blur(6px)',
          }}
        />
        <button
          id="pos07-danger-zone-btn"
          type="button"
          onClick={() => {
            setHovered(false)
            setPos07SkyView('danger_zone')
          }}
          aria-label="Enter Danger Zone 3D Vault"
          className="group relative flex h-12 w-12 items-center justify-center rounded-full shadow-xl backdrop-blur-md transition-all duration-300 hover:scale-110"
          style={{
            background: isDivine
              ? 'linear-gradient(145deg, rgba(255, 241, 212, 0.94), rgba(254, 215, 170, 0.9))'
              : 'linear-gradient(145deg, #FF85BC 0%, #FF4D94 58%, #E11D74 100%)',
            border: isDivine
              ? hovered
                ? '1.5px solid rgba(244, 63, 94, 0.92)'
                : '1.5px solid rgba(220, 38, 38, 0.68)'
              : hovered
                ? '1.5px solid rgba(255, 224, 238, 0.98)'
                : '1.5px solid rgba(255, 182, 217, 0.9)',
            boxShadow: isDivine
              ? hovered
                ? '0 0 18px rgba(251, 113, 133, 0.95), 0 0 38px rgba(244, 63, 94, 0.78), 0 0 64px rgba(251, 113, 133, 0.52)'
                : '0 8px 22px rgba(220, 38, 38, 0.34)'
              : hovered
                ? '0 0 20px rgba(255, 133, 188, 0.98), 0 0 42px rgba(255, 77, 148, 0.85), 0 0 70px rgba(255, 118, 178, 0.6)'
                : '0 0 18px rgba(255, 92, 168, 0.65), 0 6px 20px rgba(225, 29, 116, 0.45)',
          }}
        >
          <AlertTriangle
            className="h-5 w-5 animate-pulse transition-transform duration-300 group-hover:scale-110"
            style={{
              color: isDivine ? '#DC2626' : '#FFF7FB',
              filter: isDivine
                ? hovered
                  ? 'drop-shadow(0 0 8px rgba(244, 63, 94, 0.85))'
                  : 'none'
                : 'drop-shadow(0 0 8px rgba(255, 240, 248, 0.95))',
            }}
          />
        </button>
      </div>

      {hovered && (
        <div
          role="tooltip"
          className="pointer-events-none absolute bottom-full right-0 mb-3.5 w-72 rounded-2xl px-4 py-3.5 shadow-2xl backdrop-blur-md transition-all duration-200"
          style={{
            background: isDivine
              ? 'linear-gradient(145deg, rgba(255, 246, 236, 0.97), rgba(254, 226, 226, 0.95))'
              : 'linear-gradient(145deg, rgba(48, 16, 36, 0.96), rgba(26, 10, 26, 0.95))',
            border: isDivine
              ? '1.5px solid rgba(244, 63, 94, 0.65)'
              : '1.5px solid rgba(255, 126, 182, 0.78)',
            boxShadow: isDivine
              ? '0 10px 30px rgba(244, 63, 94, 0.28)'
              : '0 10px 32px rgba(255, 77, 148, 0.36)',
            color: isDivine ? '#2A1414' : '#FFF1F7',
          }}
        >
          <div className="flex items-center gap-2">
            <AlertTriangle
              className="h-4 w-4 shrink-0"
              style={{ color: isDivine ? '#E11D48' : '#FF85BC' }}
            />
            <p
              className="font-display text-xs font-extrabold tracking-[0.24em] uppercase"
              style={{ color: isDivine ? '#BE123C' : '#FF99C8' }}
            >
              DANGER ZONE
            </p>
          </div>
          <div
            className="my-2 h-px w-full"
            style={{
              background: isDivine
                ? 'linear-gradient(90deg, rgba(244,63,94,0.58), transparent)'
                : 'linear-gradient(90deg, rgba(255,133,188,0.72), transparent)',
            }}
          />
          <p
            className="text-[11.5px] leading-relaxed"
            style={{ color: isDivine ? '#4C1D1D' : '#FDE2EE' }}
          >
            {lang === 'id'
              ? 'Area yang sangat berbahaya jika dimasuki sembarangan. Zona terlarang di ujung dunia Nephthya Anya — harap berhati-hati sebelum melangkah lebih jauh.'
              : 'A highly dangerous area if entered carelessly. Forbidden zone at the edge of Nephthya Anya’s realm — proceed with extreme caution.'}
          </p>
        </div>
      )}
    </div>
  )
}
