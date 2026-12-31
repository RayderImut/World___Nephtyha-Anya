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
        const realmTitle = isDivine ? st.divineName : st.twilightName
        return (
          <div
            key={st.code}
            className="relative flex items-center"
            onMouseEnter={() => setHoveredCode(st.code)}
            onMouseLeave={() => setHoveredCode((prev) => (prev === st.code ? null : prev))}
          >
            {/* Aesthetic Custom Realm-Themed Hover Card (replaces ugly native browser title box) */}
            {isHovered && (
              <div
                role="tooltip"
                className="pointer-events-none absolute right-full mr-3 whitespace-nowrap rounded-xl px-3.5 py-2 shadow-xl backdrop-blur-md transition-all duration-200"
                style={{
                  background: isDivine
                    ? 'linear-gradient(145deg, rgba(255, 250, 236, 0.96), rgba(252, 236, 198, 0.94))'
                    : 'linear-gradient(145deg, rgba(16, 20, 38, 0.96), rgba(10, 12, 24, 0.94))',
                  border: isDivine
                    ? '1px solid rgba(184, 131, 20, 0.45)'
                    : '1px solid rgba(92, 238, 255, 0.42)',
                }}
              >
                <p
                  className="font-display text-[10px] font-bold tracking-[0.22em] uppercase"
                  style={{ color: isDivine ? '#9A6B12' : '#5CEEFF' }}
                >
                  POS {st.code} · {lang === 'id' ? st.labelId : st.labelEn}
                </p>
                <p
                  className="text-[11px] font-medium mt-0.5"
                  style={{ color: isDivine ? '#4E3624' : '#DCE6F8' }}
                >
                  {realmTitle}
                </p>
              </div>
            )}

            <button
              id={`constellation-pos-${st.code}`}
              type="button"
              onClick={() => {
                setHoveredCode(null)
                jumpToPos(st.index)
              }}
              aria-label={`POS ${st.code} — ${realmTitle}`}
              className="group flex items-center gap-2.5 focus:outline-none"
            >
              {active && !isHovered && (
                <span
                  className="hidden sm:inline-block text-[10px] tracking-[0.2em] uppercase font-semibold transition-opacity"
                  style={{
                    color: 'var(--realm-accent)',
                    textShadow: 'var(--realm-shadow)',
                  }}
                >
                  {st.code} · {lang === 'id' ? st.labelId : st.labelEn}
                </span>
              )}

              <span
                className="block rounded-full transition-all duration-300"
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
          </div>
        )
      })}
    </nav>
  )
}
