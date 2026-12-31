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
      <button
        id="pos07-danger-zone-btn"
        type="button"
        onClick={() => {
          setHovered(false)
          setPos07SkyView('danger_zone')
        }}
        aria-label="Enter Danger Zone 3D Vault"
        className="group flex h-11 w-11 items-center justify-center rounded-full shadow-xl backdrop-blur-md transition-all duration-300 hover:scale-110"
        style={{
          background: isDivine
            ? 'linear-gradient(145deg, rgba(255, 241, 212, 0.92), rgba(254, 215, 170, 0.88))'
            : 'linear-gradient(145deg, rgba(46, 14, 26, 0.92), rgba(24, 10, 22, 0.94))',
          border: isDivine
            ? '1.5px solid rgba(220, 38, 38, 0.65)'
            : '1.5px solid rgba(255, 77, 109, 0.78)',
          boxShadow: hovered
            ? '0 0 24px rgba(239, 68, 68, 0.65)'
            : '0 8px 22px rgba(220, 38, 38, 0.32)',
        }}
      >
        <AlertTriangle
          className="h-5 w-5 animate-pulse"
          style={{ color: isDivine ? '#DC2626' : '#FF4D6D' }}
        />
      </button>

      {hovered && (
        <div
          role="tooltip"
          className="pointer-events-none absolute bottom-full right-0 mb-3 w-72 rounded-2xl px-4 py-3.5 shadow-2xl backdrop-blur-md transition-all duration-200"
          style={{
            background: isDivine
              ? 'linear-gradient(145deg, rgba(255, 246, 236, 0.97), rgba(254, 226, 226, 0.95))'
              : 'linear-gradient(145deg, rgba(36, 12, 24, 0.97), rgba(18, 8, 20, 0.96))',
            border: isDivine
              ? '1.5px solid rgba(220, 38, 38, 0.55)'
              : '1.5px solid rgba(255, 77, 109, 0.62)',
            color: isDivine ? '#2A1414' : '#FFF1F4',
          }}
        >
          <div className="flex items-center gap-2">
            <AlertTriangle
              className="h-4 w-4 shrink-0"
              style={{ color: isDivine ? '#DC2626' : '#FF4D6D' }}
            />
            <p
              className="font-display text-xs font-extrabold tracking-[0.24em] uppercase"
              style={{ color: isDivine ? '#B91C1C' : '#FF4D6D' }}
            >
              DANGER ZONE
            </p>
          </div>
          <div
            className="my-2 h-px w-full"
            style={{
              background: isDivine
                ? 'linear-gradient(90deg, rgba(220,38,38,0.55), transparent)'
                : 'linear-gradient(90deg, rgba(255,77,109,0.65), transparent)',
            }}
          />
          <p
            className="text-[11.5px] leading-relaxed"
            style={{ color: isDivine ? '#4C1D1D' : '#F8D4DC' }}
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
