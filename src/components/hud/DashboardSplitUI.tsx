import { useMemo } from 'react'
import { ArrowLeft, Moon, Sun } from 'lucide-react'
import { useAppStore } from '../../store/useAppStore'
import { REALM_ASSETS, resolveImageSrc } from '../../utils/AssetRegistry'

/**
 * Phase 2: Pos Dashboard — 50/50 Horizontal Split-Screen Portal
 * - Top Half   : Mode DIVINE (Golden Dawn & Sacred Temple)
 * - Bottom Half: Mode TWILIGHT (Obsidian Eclipse & Corrupted Ruins)
 * - Hover smoothly expands hovered half (62% vs 38%), scales character, and opens Live 3D World Preview behind.
 * - Click swaps character to `dashboard_click.webp` and runs the 3.0s simultaneous zoom-in & fade-out.
 */
export function DashboardSplitUI() {
  const phase = useAppStore((s) => s.phase)
  const lang = useAppStore((s) => s.lang)
  const activeRealm = useAppStore((s) => s.activeRealm)
  const hoveredRealm = useAppStore((s) => s.hoveredDashboardRealm)
  const transitionProgress = useAppStore((s) => s.transitionProgress)
  const setHoveredDashboardRealm = useAppStore((s) => s.setHoveredDashboardRealm)
  const startRealmTransition = useAppStore((s) => s.startRealmTransition)
  const setPhase = useAppStore((s) => s.setPhase)

  const divineIdle = REALM_ASSETS.divine.dashboard_idle
  const divineClick = REALM_ASSETS.divine.dashboard_click
  const twilightIdle = REALM_ASSETS.twilight.dashboard_idle
  const twilightClick = REALM_ASSETS.twilight.dashboard_click

  const divineIdleSrc = useMemo(
    () => resolveImageSrc(divineIdle.path, 'divine', 'character', divineIdle.title, divineIdle.subtitle, 101),
    [divineIdle]
  )
  const divineClickSrc = useMemo(
    () => resolveImageSrc(divineClick.path, 'divine', 'character', divineClick.title, divineClick.subtitle, 102),
    [divineClick]
  )
  const twilightIdleSrc = useMemo(
    () => resolveImageSrc(twilightIdle.path, 'twilight', 'character', twilightIdle.title, twilightIdle.subtitle, 201),
    [twilightIdle]
  )
  const twilightClickSrc = useMemo(
    () => resolveImageSrc(twilightClick.path, 'twilight', 'character', twilightClick.title, twilightClick.subtitle, 202),
    [twilightClick]
  )

  if (phase !== 'DASHBOARD_PORTAL' && phase !== 'TRANSITION_3S') return null

  const isTransitioning = phase === 'TRANSITION_3S'

  // During 3s transition: zoom-in & fade-out of chosen transition character
  if (isTransitioning) {
    const isDiv = activeRealm === 'divine'
    const zoomScale = 1 + transitionProgress * 1.45
    const fadeOpacity = Math.max(0, 1 - transitionProgress * 1.25)

    return (
      <div className="pointer-events-none fixed inset-0 z-30 flex items-center justify-center overflow-hidden select-none">
        <img
          src={isDiv ? divineClickSrc : twilightClickSrc}
          alt={isDiv ? divineClick.title : twilightClick.title}
          className="h-[82vh] max-w-[92vw] object-contain"
          style={{
            transform: `scale(${zoomScale.toFixed(3)})`,
            opacity: fadeOpacity,
          }}
        />
        <div
          className="absolute bottom-10 text-center transition-opacity duration-500"
          style={{ opacity: fadeOpacity }}
        >
          <p className="borderless-eyebrow">
            {isDiv ? 'ENTERING GOLDEN DAWN · POS 00' : 'ENTERING OBSIDIAN ECLIPSE · POS 00'}
          </p>
        </div>
      </div>
    )
  }

  const topHeight = hoveredRealm === 'divine' ? '62%' : hoveredRealm === 'twilight' ? '38%' : '50%'
  const bottomHeight = hoveredRealm === 'twilight' ? '62%' : hoveredRealm === 'divine' ? '38%' : '50%'

  return (
    <div className="fixed inset-0 z-20 flex h-screen w-screen flex-col overflow-hidden select-none">
      {/* Return to Cover 360° */}
      <button
        type="button"
        onClick={() => setPhase('COVER_360')}
        className="fixed top-5 left-6 z-30 editorial-cta text-xs"
        style={{ color: hoveredRealm === 'divine' ? '#2C1E16' : '#F4F0FA' }}
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>{lang === 'id' ? 'Kembali ke Cover 360°' : 'Back to Cover 360°'}</span>
      </button>

      {/* TOP HALF — MODE DIVINE */}
      <section
        id="dashboard-divine-panel"
        onMouseEnter={() => setHoveredDashboardRealm('divine')}
        onMouseLeave={() => setHoveredDashboardRealm(null)}
        onClick={() => startRealmTransition('divine')}
        className="relative flex flex-none w-full cursor-pointer items-center justify-between px-6 sm:px-14 transition-[height,background] duration-500 ease-out overflow-hidden"
        style={{
          height: topHeight,
          background:
            hoveredRealm === 'divine'
              ? 'linear-gradient(180deg, rgba(255,244,235,0.42), rgba(250,214,200,0.22))'
              : 'linear-gradient(180deg, rgba(255,244,235,0.72), rgba(250,214,200,0.52))',
          color: '#2C1E16',
        }}
      >
        {/* Left Borderless Description */}
        <div className="z-10 max-w-xs space-y-2">
          <div className="inline-flex items-center gap-2 text-[11px] font-semibold tracking-[0.26em] uppercase text-[#8C6D46]">
            <Sun className="h-4 w-4 text-[#D4AF37]" />
            <span>MODE DIVINE</span>
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-[0.14em] uppercase text-[#2C1E16]">
            Golden Dawn
          </h2>
          <p className="text-xs sm:text-sm text-[#5A4232] leading-relaxed hidden sm:block">
            {lang === 'id'
              ? 'Kuil suci fajar emas, cahaya mentari pagi, kelopak teratai, dan pesona ceria sang Dewi.'
              : 'Golden dawn temple, warm morning god rays, floating lotus petals, and radiant goddess warmth.'}
          </p>
        </div>

        {/* Center 16:9 Transparent Character */}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <img
            src={divineIdleSrc}
            alt={divineIdle.title}
            className="h-[92%] max-w-[54vw] object-contain transition-transform duration-500 ease-out"
            style={{
              transform: hoveredRealm === 'divine' ? 'scale(1.11) translateY(-4px)' : 'scale(1.0)',
            }}
          />
        </div>

        {/* Right Borderless Model Info */}
        <div className="z-10 max-w-xs text-right space-y-1.5">
          <p className="text-[10px] font-semibold tracking-[0.24em] uppercase text-[#8C6D46]">
            SACRED TEMPLE · SUNLIGHT
          </p>
          <p className="text-xs sm:text-sm text-[#5A4232] hidden md:block">
            {lang === 'id'
              ? 'Gaun putih mutiara, rok sheer transparan, sandal gladiator emas & ornamen surya.'
              : 'Pearl-white high-slit silk, sheer golden drape, gladiator sandals & solar ornaments.'}
          </p>
          <p className="font-display text-xs tracking-[0.22em] uppercase text-[#B5891C] pt-1">
            {lang === 'id' ? 'Klik untuk Masuk →' : 'Click to Enter →'}
          </p>
        </div>
      </section>

      {/* Hairline Horizon Divider */}
      <div
        className="h-[1px] w-full shrink-0 z-20"
        style={{
          background: 'linear-gradient(90deg, #D4AF37, #FFFFFF, #00F0FF, #FF2A85)',
        }}
      />

      {/* BOTTOM HALF — MODE TWILIGHT */}
      <section
        id="dashboard-twilight-panel"
        onMouseEnter={() => setHoveredDashboardRealm('twilight')}
        onMouseLeave={() => setHoveredDashboardRealm(null)}
        onClick={() => startRealmTransition('twilight')}
        className="relative flex w-full cursor-pointer items-center justify-between px-6 sm:px-14 transition-[height,background] duration-500 ease-out overflow-hidden"
        style={{
          height: bottomHeight,
          background:
            hoveredRealm === 'twilight'
              ? 'linear-gradient(180deg, rgba(14,10,26,0.34), rgba(5,4,10,0.48))'
              : 'linear-gradient(180deg, rgba(14,10,26,0.72), rgba(5,4,10,0.86))',
          color: '#F4F0FA',
        }}
      >
        {/* Left Borderless Description */}
        <div className="z-10 max-w-xs space-y-2">
          <div className="inline-flex items-center gap-2 text-[11px] font-semibold tracking-[0.26em] uppercase text-[#00F0FF]">
            <Moon className="h-4 w-4 text-[#FF2A85]" />
            <span>MODE TWILIGHT</span>
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-[0.14em] uppercase text-[#F4F0FA]">
            Obsidian Eclipse
          </h2>
          <p className="text-xs sm:text-sm text-[#B8AED0] leading-relaxed hidden sm:block">
            {lang === 'id'
              ? 'Reruntuhan obsidian gerhana, dual rim light neon cyan-rose, dan sisi corrupted yang berani.'
              : 'Obsidian eclipse ruins, high-contrast cyan-rose rim lighting, and bold corrupted charisma.'}
          </p>
        </div>

        {/* Center 16:9 Transparent Character */}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <img
            src={twilightIdleSrc}
            alt={twilightIdle.title}
            className="h-[92%] max-w-[54vw] object-contain transition-transform duration-500 ease-out"
            style={{
              transform: hoveredRealm === 'twilight' ? 'scale(1.11) translateY(4px)' : 'scale(1.0)',
            }}
          />
        </div>

        {/* Right Borderless Model Info */}
        <div className="z-10 max-w-xs text-right space-y-1.5">
          <p className="text-[10px] font-semibold tracking-[0.24em] uppercase text-[#FF2A85]">
            CORRUPTED RUINS · ECLIPSE
          </p>
          <p className="text-xs sm:text-sm text-[#B8AED0] hidden md:block">
            {lang === 'id'
              ? 'Gaun gelap terkoyak, detail jaring, rantai emas antik, sarung tangan kulit & asap ungu.'
              : 'Tattered obsidian gown, mesh & antique gold chains, leather gloves & rising violet mist.'}
          </p>
          <p className="font-display text-xs tracking-[0.22em] uppercase text-[#00F0FF] pt-1">
            {lang === 'id' ? 'Klik untuk Masuk →' : 'Click to Enter →'}
          </p>
        </div>
      </section>
    </div>
  )
}
