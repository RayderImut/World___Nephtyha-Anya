import { STATIONS, useAppStore } from '../../store/useAppStore'

/**
 * Constellation Progress HUD:
 * Minimalist vertical constellation indicator (Pos 00 - 07) on the right edge
 * with active solar-gold (Divine) or neon-cyan (Twilight) glow and one-click Quick-Jump.
 */
export function ConstellationHUD() {
  const phase = useAppStore((s) => s.phase)
  const activeRealm = useAppStore((s) => s.activeRealm)
  const currentPos = useAppStore((s) => s.currentPos)
  const lang = useAppStore((s) => s.lang)
  const jumpToPos = useAppStore((s) => s.jumpToPos)

  if (phase !== 'SPATIAL_TOUR') return null

  const isDivine = activeRealm === 'divine'

  return (
    <nav
      aria-label="Spatial Station Constellation"
      className="fixed right-4 sm:right-6 top-1/2 -translate-y-1/2 z-30 flex flex-col items-end gap-3.5 select-none"
    >
      {STATIONS.map((st) => {
        const active = currentPos === st.index
        return (
          <button
            key={st.code}
            id={`constellation-pos-${st.code}`}
            type="button"
            onClick={() => jumpToPos(st.index)}
            title={`POS ${st.code} — ${isDivine ? st.divineName : st.twilightName}`}
            className="group flex items-center gap-2.5 focus:outline-none"
          >
            <span
              className={`hidden sm:inline-block text-[10px] tracking-[0.2em] uppercase transition-all ${
                active ? 'opacity-100 translate-x-0 font-semibold' : 'opacity-0 translate-x-2 group-hover:opacity-85 group-hover:translate-x-0'
              }`}
              style={{
                color: active ? 'var(--realm-accent)' : 'var(--realm-ink)',
                textShadow: 'var(--realm-shadow)',
              }}
            >
              {st.code} · {lang === 'id' ? st.labelId : st.labelEn}
            </span>

            <span
              className="block rounded-full transition-all duration-300"
              style={{
                width: active ? '10px' : '6px',
                height: active ? '10px' : '6px',
                background: active
                  ? isDivine
                    ? '#D4AF37'
                    : '#00F0FF'
                  : isDivine
                    ? 'rgba(140,109,70,0.45)'
                    : 'rgba(158,147,184,0.45)',
                boxShadow: active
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
