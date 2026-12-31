import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, Info, Lock, Moon, Play, Settings, Sun, Unlock } from 'lucide-react'
import { useAppStore } from '../../store/useAppStore'
import { REALM_ASSETS, resolveImageSrc } from '../../utils/AssetRegistry'
import { GlobalLanguagePicker } from './GlobalLanguagePicker'

/**
 * Minimalist peripheral HUD for Phase 2 (`DASHBOARD_PORTAL`) & 3s Transition (`TRANSITION_3S`):
 * - Top-left: Return to Cover
 * - Top-right: Interactive Auto-Play Tour button (Divine/Twilight + 1s/3s/5s/Custom),
 *   Global Language Globe, Icon-only Settings gear, and Single Info (`i`) button.
 * - Bottom-center (when single-click locked): Compact unlock pill.
 */
export function DashboardSplitUI() {
  const phase = useAppStore((s) => s.phase)
  const lang = useAppStore((s) => s.lang)
  const activeRealm = useAppStore((s) => s.activeRealm)
  const hoveredRealm = useAppStore((s) => s.hoveredDashboardRealm)
  const transitionProgress = useAppStore((s) => s.transitionProgress)
  const lookSensitivity = useAppStore((s) => s.lookSensitivity)
  const setLookSensitivity = useAppStore((s) => s.setLookSensitivity)
  const startAutoPlayTour = useAppStore((s) => s.startAutoPlayTour)

  const [showInfo, setShowInfo] = useState(false)
  const [showSensPanel, setShowSensPanel] = useState(false)
  const [hoverSensBtn, setHoverSensBtn] = useState(false)
  const [showPlayPanel, setShowPlayPanel] = useState(false)
  const [hoverPlayBtn, setHoverPlayBtn] = useState(false)
  const [playRealm, setPlayRealm] = useState<'divine' | 'twilight'>('divine')
  const [playPreset, setPlayPreset] = useState<1 | 3 | 5 | 'custom'>(5)
  const [customSec, setCustomSec] = useState('7')
  const [lockedRealm, setLockedRealm] = useState<'divine' | 'twilight' | null>(null)
  const sensWrapperRef = useRef<HTMLDivElement>(null)
  const playWrapperRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setShowInfo(false)
    setHoverSensBtn(false)
    setShowSensPanel(false)
    setShowPlayPanel(false)
    setHoverPlayBtn(false)
    setLockedRealm(null)
  }, [phase])

  useEffect(() => {
    const onLockChange = (e: Event) => {
      const detail = (e as CustomEvent<{ realm: 'divine' | 'twilight' | null }>).detail
      setLockedRealm(detail?.realm ?? null)
    }
    window.addEventListener('nephthya:dashboard-lock-change', onLockChange)
    return () => window.removeEventListener('nephthya:dashboard-lock-change', onLockChange)
  }, [])

  useEffect(() => {
    if (!showSensPanel && !showPlayPanel) return
    const onPointerDownOutside = (e: PointerEvent) => {
      const target = e.target as Node
      if (showSensPanel && sensWrapperRef.current && !sensWrapperRef.current.contains(target)) {
        setShowSensPanel(false)
      }
      if (showPlayPanel && playWrapperRef.current && !playWrapperRef.current.contains(target)) {
        setShowPlayPanel(false)
      }
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowSensPanel(false)
        setShowPlayPanel(false)
      }
    }
    document.addEventListener('pointerdown', onPointerDownOutside, true)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDownOutside, true)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [showSensPanel, showPlayPanel])

  const divineClick = REALM_ASSETS.divine.dashboard_click
  const twilightClick = REALM_ASSETS.twilight.dashboard_click

  const divineClickSrc = useMemo(
    () => resolveImageSrc(divineClick.path, 'divine', 'character', divineClick.title, divineClick.subtitle, 102),
    [divineClick]
  )
  const twilightClickSrc = useMemo(
    () => resolveImageSrc(twilightClick.path, 'twilight', 'character', twilightClick.title, twilightClick.subtitle, 202),
    [twilightClick]
  )

  if (phase !== 'DASHBOARD_PORTAL' && phase !== 'TRANSITION_3S') return null

  if (phase === 'TRANSITION_3S') {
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

  const isBright = hoveredRealm === 'divine'

  const handleLaunchAutoPlay = () => {
    const parsedCustom = Math.max(1, Math.min(60, Number(customSec) || 5))
    const chosenSec = playPreset === 'custom' ? parsedCustom : playPreset
    setShowPlayPanel(false)
    setHoverPlayBtn(false)
    startAutoPlayTour(playRealm, chosenSec)
  }

  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-start justify-between px-6 py-5 select-none">
      <button
        type="button"
        onClick={() => window.dispatchEvent(new CustomEvent('nephthya:return-to-cover'))}
        className="pointer-events-auto editorial-cta text-xs"
        style={{ color: isBright ? '#2A1C13' : '#F8FAFF' }}
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>{lang === 'id' ? 'Kembali ke Cover' : 'Back to Cover'}</span>
      </button>

      {/* Top-Right: Interactive Auto-Play Button + Global Language Globe + Sensitivity Gear + Info (i) */}
      <div className="pointer-events-auto flex items-center gap-4">
        {/* Interactive Auto-Play Button & Config Popover */}
        <div
          ref={playWrapperRef}
          className="relative"
          onMouseEnter={() => setHoverPlayBtn(true)}
          onMouseLeave={() => setHoverPlayBtn(false)}
        >
          <button
            id="dashboard-autoplay-btn"
            type="button"
            onClick={() => {
              setHoverPlayBtn(false)
              setShowSensPanel(false)
              setShowInfo(false)
              setShowPlayPanel((v) => !v)
            }}
            aria-label={lang === 'id' ? 'Putar Website Otomatis (Auto-Play)' : 'Auto-Play Tour'}
            aria-expanded={showPlayPanel}
            className="group flex h-9 w-9 items-center justify-center rounded-full shadow-lg backdrop-blur-md transition-all duration-300 hover:scale-110"
            style={{
              background: isBright
                ? 'linear-gradient(135deg, rgba(246, 211, 101, 0.92), rgba(251, 191, 36, 0.85))'
                : 'linear-gradient(135deg, rgba(92, 238, 255, 0.88), rgba(168, 85, 247, 0.85))',
              border: isBright
                ? '1.5px solid rgba(184, 131, 20, 0.65)'
                : '1.5px solid rgba(92, 238, 255, 0.72)',
              color: '#0B1020',
              boxShadow: isBright
                ? '0 0 18px rgba(212, 175, 55, 0.45)'
                : '0 0 18px rgba(92, 238, 255, 0.45)',
            }}
          >
            <Play className="h-4 w-4 fill-current ml-0.5 transition-transform duration-200 group-hover:scale-110" />
          </button>

          {hoverPlayBtn && !showPlayPanel && (
            <div
              role="tooltip"
              className="pointer-events-none absolute right-0 mt-2.5 w-64 rounded-xl px-4 py-3 shadow-2xl backdrop-blur-md z-40"
              style={{
                background: isBright
                  ? 'linear-gradient(145deg, rgba(255, 250, 236, 0.97), rgba(252, 236, 198, 0.95))'
                  : 'linear-gradient(145deg, rgba(16, 20, 38, 0.97), rgba(10, 12, 24, 0.95))',
                border: isBright
                  ? '1px solid rgba(184, 131, 20, 0.45)'
                  : '1px solid rgba(92, 238, 255, 0.42)',
                color: isBright ? '#2A1C13' : '#F8FAFF',
              }}
            >
              <p
                className="font-display text-[10px] font-bold tracking-[0.22em] uppercase"
                style={{ color: isBright ? '#9A6B12' : '#5CEEFF' }}
              >
                {lang === 'id' ? 'Putar Otomatis (Auto-Play)' : 'Auto-Play Spatial Tour'}
              </p>
              <p
                className="mt-1 text-[11px] leading-relaxed"
                style={{ color: isBright ? '#4E3624' : '#CFD7EC' }}
              >
                {lang === 'id'
                  ? 'Klik untuk memilih mode Divine atau Twilight dan atur jeda detik perpindahan antar pos secara otomatis.'
                  : 'Click to pick Divine or Twilight mode and set the automatic interval in seconds between stations.'}
              </p>
            </div>
          )}

          {showPlayPanel && (
            <div
              className="absolute right-0 mt-2.5 w-80 rounded-2xl p-4 shadow-2xl backdrop-blur-md space-y-4 z-50"
              style={{
                background: isBright
                  ? 'linear-gradient(145deg, rgba(255, 250, 236, 0.98), rgba(252, 236, 198, 0.96))'
                  : 'linear-gradient(145deg, rgba(16, 20, 38, 0.98), rgba(10, 12, 24, 0.96))',
                border: isBright
                  ? '1px solid rgba(184, 131, 20, 0.48)'
                  : '1px solid rgba(92, 238, 255, 0.45)',
                color: isBright ? '#2A1C13' : '#F8FAFF',
              }}
            >
              <div>
                <p
                  className="font-display text-[10px] font-bold tracking-[0.22em] uppercase"
                  style={{ color: isBright ? '#9A6B12' : '#5CEEFF' }}
                >
                  {lang === 'id' ? 'Mode Putar Otomatis' : 'Auto-Play Tour Setup'}
                </p>
                <p className="text-[11px] opacity-80 mt-0.5">
                  {lang === 'id'
                    ? 'Pilih mode & jeda detik untuk menjelajah Pos 00 – Pos 07 otomatis.'
                    : 'Choose a realm & seconds per station to tour Pos 00 – Pos 07 automatically.'}
                </p>
              </div>

              {/* Left / Right Mode Picker: Divine vs Twilight */}
              <div className="space-y-1.5">
                <p className="text-[10px] font-bold tracking-[0.18em] uppercase opacity-75">
                  {lang === 'id' ? '1. Pilih Mode' : '1. Choose Realm'}
                </p>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setPlayRealm('divine')}
                    className="flex items-center justify-center gap-2 rounded-xl py-2.5 px-3 text-xs font-bold tracking-[0.14em] uppercase transition-all"
                    style={{
                      background:
                        playRealm === 'divine'
                          ? 'linear-gradient(135deg, rgba(246, 211, 101, 0.55), rgba(251, 191, 36, 0.42))'
                          : isBright
                            ? 'rgba(184, 131, 20, 0.08)'
                            : 'rgba(255, 255, 255, 0.06)',
                      border:
                        playRealm === 'divine'
                          ? '1.5px solid #D4AF37'
                          : '1px solid transparent',
                      color: playRealm === 'divine' ? (isBright ? '#6B4203' : '#FFE58F') : undefined,
                    }}
                  >
                    <Sun className="h-3.5 w-3.5" />
                    <span>Divine</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPlayRealm('twilight')}
                    className="flex items-center justify-center gap-2 rounded-xl py-2.5 px-3 text-xs font-bold tracking-[0.14em] uppercase transition-all"
                    style={{
                      background:
                        playRealm === 'twilight'
                          ? 'linear-gradient(135deg, rgba(92, 238, 255, 0.32), rgba(255, 77, 154, 0.28))'
                          : isBright
                            ? 'rgba(184, 131, 20, 0.08)'
                            : 'rgba(255, 255, 255, 0.06)',
                      border:
                        playRealm === 'twilight'
                          ? '1.5px solid #5CEEFF'
                          : '1px solid transparent',
                      color: playRealm === 'twilight' ? (isBright ? '#0E4D64' : '#8CF4FF') : undefined,
                    }}
                  >
                    <Moon className="h-3.5 w-3.5" />
                    <span>Twilight</span>
                  </button>
                </div>
              </div>

              {/* Duration Selector: 1s, 3s, 5s, or Custom */}
              <div className="space-y-1.5">
                <p className="text-[10px] font-bold tracking-[0.18em] uppercase opacity-75">
                  {lang === 'id' ? '2. Jeda Waktu per Pos (Detik)' : '2. Interval per Station (Sec)'}
                </p>
                <div className="grid grid-cols-4 gap-1.5">
                  {([1, 3, 5] as const).map((sec) => {
                    const active = playPreset === sec
                    return (
                      <button
                        key={sec}
                        type="button"
                        onClick={() => setPlayPreset(sec)}
                        className="rounded-lg py-1.5 text-xs font-bold transition-all"
                        style={{
                          background: active
                            ? isBright
                              ? '#D4AF37'
                              : '#5CEEFF'
                            : isBright
                              ? 'rgba(184, 131, 20, 0.12)'
                              : 'rgba(255, 255, 255, 0.08)',
                          color: active ? '#0B1020' : undefined,
                        }}
                      >
                        {sec}s
                      </button>
                    )
                  })}
                  <button
                    type="button"
                    onClick={() => setPlayPreset('custom')}
                    className="rounded-lg py-1.5 text-[11px] font-bold transition-all"
                    style={{
                      background:
                        playPreset === 'custom'
                          ? isBright
                            ? '#D4AF37'
                            : '#5CEEFF'
                          : isBright
                            ? 'rgba(184, 131, 20, 0.12)'
                            : 'rgba(255, 255, 255, 0.08)',
                      color: playPreset === 'custom' ? '#0B1020' : undefined,
                    }}
                  >
                    Custom
                  </button>
                </div>

                {playPreset === 'custom' && (
                  <div className="flex items-center gap-2 pt-1">
                    <input
                      type="number"
                      min={1}
                      max={60}
                      value={customSec}
                      onChange={(e) => setCustomSec(e.target.value)}
                      className="w-20 rounded-lg px-2.5 py-1 text-xs font-bold outline-none"
                      style={{
                        background: isBright ? 'rgba(184, 131, 20, 0.14)' : 'rgba(92, 238, 255, 0.14)',
                        border: isBright
                          ? '1px solid rgba(184, 131, 20, 0.4)'
                          : '1px solid rgba(92, 238, 255, 0.35)',
                      }}
                    />
                    <span className="text-[11px] opacity-80">
                      {lang === 'id' ? 'detik / pos (1–60)' : 'seconds / station (1–60)'}
                    </span>
                  </div>
                )}
              </div>

              {/* Launch Auto-Play Button */}
              <button
                id="dashboard-start-autoplay-btn"
                type="button"
                onClick={handleLaunchAutoPlay}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl py-2.5 px-4 text-xs font-extrabold tracking-[0.2em] uppercase shadow-lg transition-transform hover:scale-[1.02]"
                style={{
                  background:
                    playRealm === 'divine'
                      ? 'linear-gradient(135deg, #F6D365, #D4AF37)'
                      : 'linear-gradient(135deg, #5CEEFF, #818CF8)',
                  color: '#0B1020',
                }}
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                <span>{lang === 'id' ? 'Mulai Putar Otomatis' : 'Start Auto-Play'}</span>
              </button>
            </div>
          )}
        </div>

        <GlobalLanguagePicker isBright={isBright} id="dashboard-lang-toggle" />
        <div
          ref={sensWrapperRef}
          className="relative"
          onMouseEnter={() => setHoverSensBtn(true)}
          onMouseLeave={() => setHoverSensBtn(false)}
        >
          <button
            id="dashboard-sensitivity-btn"
            type="button"
            onClick={() => setShowSensPanel((v) => !v)}
            aria-label={lang === 'id' ? 'Pengaturan Sensitivitas Kursor' : 'Cursor Sensitivity Settings'}
            aria-expanded={showSensPanel}
            className="editorial-cta text-xs"
            style={{ color: isBright ? '#2A1C13' : '#F8FAFF' }}
          >
            <Settings className="h-4 w-4" />
          </button>

          {hoverSensBtn && !showSensPanel && (
            <div
              role="tooltip"
              className="pointer-events-none absolute right-0 mt-2.5 w-64 rounded-xl px-4 py-3 shadow-2xl backdrop-blur-md"
              style={{
                background: isBright
                  ? 'linear-gradient(145deg, rgba(255, 250, 236, 0.96), rgba(252, 236, 198, 0.93))'
                  : 'linear-gradient(145deg, rgba(16, 20, 38, 0.95), rgba(10, 12, 24, 0.93))',
                border: isBright
                  ? '1px solid rgba(184, 131, 20, 0.42)'
                  : '1px solid rgba(92, 238, 255, 0.36)',
                color: isBright ? '#2A1C13' : '#F8FAFF',
              }}
            >
              <p
                className="font-display text-[10px] font-bold tracking-[0.2em] uppercase"
                style={{ color: isBright ? '#9A6B12' : '#5CEEFF' }}
              >
                {lang === 'id' ? 'Sensitivitas Kursor' : 'Cursor Sensitivity'}
              </p>
              <p
                className="mt-1 text-[11px] leading-relaxed"
                style={{ color: isBright ? '#4E3624' : '#CFD7EC' }}
              >
                {lang === 'id'
                  ? 'Atur kecepatan seret kiri/kanan pada papan Dashboard. Klik untuk membuka slider.'
                  : 'Adjust left/right drag speed on the Dashboard board. Click to open slider.'}
              </p>
            </div>
          )}

          {showSensPanel && (
            <div
              className="absolute right-0 mt-2.5 w-64 rounded-xl p-4 shadow-2xl backdrop-blur-md space-y-3"
              style={{
                background: isBright
                  ? 'linear-gradient(145deg, rgba(255, 250, 236, 0.96), rgba(252, 236, 198, 0.94))'
                  : 'linear-gradient(145deg, rgba(16, 20, 38, 0.96), rgba(10, 12, 24, 0.94))',
                border: isBright
                  ? '1px solid rgba(184, 131, 20, 0.42)'
                  : '1px solid rgba(92, 238, 255, 0.36)',
                color: isBright ? '#2A1C13' : '#F8FAFF',
              }}
            >
              <div
                className="flex items-center justify-between text-[10px] font-bold tracking-[0.18em] uppercase"
                style={{ color: isBright ? '#7A520B' : '#5CEEFF' }}
              >
                <label htmlFor="dashboard-sensitivity-slider">
                  {lang === 'id' ? 'Sensitivitas Kursor' : 'Cursor Sensitivity'}
                </label>
                <span>{lookSensitivity.toFixed(1)}x</span>
              </div>
              <input
                id="dashboard-sensitivity-slider"
                type="range"
                min={0.3}
                max={2.5}
                step={0.1}
                value={lookSensitivity}
                onChange={(e) => setLookSensitivity(parseFloat(e.target.value))}
                className={`w-full cursor-pointer ${isBright ? 'accent-[#B88314]' : 'accent-[#5CEEFF]'}`}
              />
              <div className="flex items-center justify-between text-[10px] font-semibold tracking-wider opacity-85">
                {[0.5, 1.0, 1.5, 2.2].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setLookSensitivity(preset)}
                    className={`px-1.5 py-0.5 rounded transition-colors ${
                      Math.abs(lookSensitivity - preset) < 0.05
                        ? isBright
                          ? 'bg-[#B88314]/25 font-bold'
                          : 'bg-[#5CEEFF]/25 font-bold'
                        : 'hover:opacity-100'
                    }`}
                  >
                    {preset.toFixed(1)}x
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Single Info (i) Button with Hover / Click Tooltip */}
        <div
          className="relative"
          onMouseEnter={() => setShowInfo(true)}
          onMouseLeave={() => setShowInfo(false)}
        >
          <button
            id="dashboard-info-btn"
            type="button"
            onClick={() => setShowInfo((v) => !v)}
            aria-label={lang === 'id' ? 'Informasi Navigasi Dashboard' : 'Dashboard Navigation Info'}
            aria-expanded={showInfo}
            className="editorial-cta text-xs"
            style={{ color: isBright ? '#2A1C13' : '#F8FAFF' }}
          >
            <Info className="h-4 w-4" />
          </button>

          {showInfo && (
          <div
            role="tooltip"
            className="absolute right-0 mt-2.5 w-72 rounded-xl px-4 py-3.5 shadow-2xl backdrop-blur-md transition-all duration-200 space-y-2.5"
            style={{
              background: isBright
                ? 'linear-gradient(145deg, rgba(255, 250, 236, 0.96), rgba(252, 236, 198, 0.93))'
                : 'linear-gradient(145deg, rgba(16, 20, 38, 0.95), rgba(10, 12, 24, 0.93))',
              border: isBright
                ? '1px solid rgba(184, 131, 20, 0.42)'
                : '1px solid rgba(92, 238, 255, 0.36)',
              color: isBright ? '#2A1C13' : '#F8FAFF',
            }}
          >
            <p
              className="font-display text-[10px] font-bold tracking-[0.22em] uppercase"
              style={{ color: isBright ? '#9A6B12' : '#5CEEFF' }}
            >
              {lang === 'id' ? 'Panduan Portal Dual-Realm' : 'Dual-Realm Portal Guide'}
            </p>
            <ul
              className="space-y-1.5 text-[11px] leading-relaxed"
              style={{ color: isBright ? '#4E3624' : '#CFD7EC' }}
            >
              <li className="flex items-start gap-2">
                <span className="font-bold shrink-0" style={{ color: isBright ? '#B5830E' : '#5CEEFF' }}>↑↓</span>
                <span>
                  {lang === 'id'
                    ? 'Arahkan ke atas (Divine) atau bawah (Twilight).'
                    : 'Aim up (Divine) or down (Twilight).'}
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-bold shrink-0" style={{ color: isBright ? '#B5830E' : '#5CEEFF' }}>↔</span>
                <span>
                  {lang === 'id'
                    ? 'Seret kiri / kanan (±90°) untuk menoleh lengkungan.'
                    : 'Drag left / right (±90°) to pan the curved arc.'}
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-bold shrink-0" style={{ color: isBright ? '#B5830E' : '#5CEEFF' }}>1×</span>
                <span>
                  {lang === 'id'
                    ? 'Klik 1 kali pada Divine atau Twilight untuk mengunci mode & bebas melihat pemandangan atas/bawah/samping.'
                    : 'Single-click Divine or Twilight to lock the view and look freely all around.'}
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-bold shrink-0" style={{ color: isBright ? '#B5830E' : '#FF4D9A' }}>2×</span>
                <span>
                  {lang === 'id'
                    ? 'Klik 2 kali pada papan tema untuk masuk ke realm.'
                    : 'Double-click a theme board to enter the realm.'}
                </span>
              </li>
            </ul>
          </div>
        )}
        </div>
      </div>

      {/* Bottom-center compact Lock status & Unlock button when single-click realm lock is active */}
      {lockedRealm && (
        <div className="pointer-events-auto fixed bottom-6 left-1/2 -translate-x-1/2 z-30">
          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent('nephthya:dashboard-unlock'))}
            className="inline-flex items-center gap-2.5 rounded-full px-4 py-2 text-[11px] font-semibold tracking-[0.16em] uppercase shadow-2xl backdrop-blur-md transition-all duration-200 hover:scale-[1.03]"
            style={{
              background:
                lockedRealm === 'divine'
                  ? 'linear-gradient(135deg, rgba(255, 250, 236, 0.94), rgba(252, 236, 198, 0.92))'
                  : 'linear-gradient(135deg, rgba(16, 20, 38, 0.94), rgba(10, 12, 24, 0.92))',
              border:
                lockedRealm === 'divine'
                  ? '1px solid rgba(184, 131, 20, 0.55)'
                  : '1px solid rgba(92, 238, 255, 0.52)',
              color: lockedRealm === 'divine' ? '#7A4A03' : '#8CF4FF',
            }}
          >
            <Lock className="h-3.5 w-3.5" />
            <span>
              {lockedRealm === 'divine'
                ? lang === 'id'
                  ? 'Mode Divine Terkunci · Bebas Lihat Sekeliling'
                  : 'Divine Locked · Free Look Active'
                : lang === 'id'
                  ? 'Mode Twilight Terkunci · Bebas Lihat Sekeliling'
                  : 'Twilight Locked · Free Look Active'}
            </span>
            <span className="inline-flex items-center gap-1 opacity-80 border-l pl-2.5 border-current">
              <Unlock className="h-3 w-3" />
              <span>{lang === 'id' ? 'Buka' : 'Unlock'}</span>
            </span>
          </button>
        </div>
      )}
    </div>
  )
}
