import { useEffect, useState } from 'react'
import { STATIONS, useAppStore } from '../../store/useAppStore'

/**
 * Constellation Progress HUD:
 * Minimalist vertical constellation indicator (Pos 00 - 07) on the right edge
 * with active solar-gold (Divine) or neon-cyan (Twilight) glow, custom realm-themed
 * hover cards (zero ugly native browser tooltip boxes), and one-click Quick-Jump.
 */
export function ConstellationHUD() {
  const phase = useAppStore((s) => s.phase)
  const activeRealm = useAppStore((s) => s.activeRealm)
  const currentPos = useAppStore((s) => s.currentPos)
  const pos07SkyView = useAppStore((s) => s.pos07SkyView)
  const lang = useAppStore((s) => s.lang)
  const jumpToPos = useAppStore((s) => s.jumpToPos)
  const [hoveredCode, setHoveredCode] = useState<string | null>(null)

  useEffect(() => {
    setHoveredCode(null)
  }, [phase, activeRealm, currentPos, pos07SkyView])

  if (phase !== 'SPATIAL_TOUR' || pos07SkyView !== null) return null

  const isDivine = activeRealm === 'divine'

  return (
    <nav
      aria-label="Spatial Station Constellation"
      className="fixed right-4 sm:right-6 top-1/2 -translate-y-1/2 z-30 flex flex-col items-end gap-3.5 select-none"
    >
      {STATIONS.map((st) => {
        const active = currentPos === st.index
        const isHovered = hoveredCode === st.code
        const shortLabel = `Pos ${st.index}: ${lang === 'id' ? st.labelId : st.labelEn}`
        return (
          <button
            key={st.code}
            id={`constellation-pos-${st.code}`}
            type="button"
            onMouseEnter={() => setHoveredCode(st.code)}
            onMouseLeave={() => setHoveredCode((prev) => (prev === st.code ? null : prev))}
            onClick={() => {
              setHoveredCode(null)
              jumpToPos(st.index)
            }}
            aria-label={shortLabel}
            className="group flex items-center gap-2.5 focus:outline-none"
          >
            <span
              className={`hidden sm:inline-block text-[10.5px] tracking-[0.18em] uppercase transition-all duration-150 ${
                active || isHovered
                  ? 'opacity-100 translate-x-0 font-semibold'
                  : 'opacity-0 translate-x-2 pointer-events-none'
              }`}
              style={{
                color: active || isHovered ? 'var(--realm-accent)' : 'var(--realm-ink)',
                textShadow: 'var(--realm-shadow)',
              }}
            >
              {shortLabel}
            </span>

            <span
              className="block rounded-full transition-all duration-200"
              style={{
                width: active || isHovered ? '10px' : '6px',
                height: active || isHovered ? '10px' : '6px',
                background:
                  active || isHovered
                    ? isDivine
                      ? '#D4AF37'
                      : '#00F0FF'
                    : isDivine
                      ? 'rgba(140,109,70,0.45)'
                      : 'rgba(158,147,184,0.45)',
                boxShadow:
                  active || isHovered
                    ? isDivine
                      ? '0 0 14px rgba(212,175,55,0.9)'
                      : '0 0 14px rgba(0,240,255,0.95)'
                    : 'none',
              }}
            />
          </button>
        )
      })}
    </nav>
  )
}
