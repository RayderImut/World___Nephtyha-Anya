import { useEffect, useState } from 'react'
import { Volume2, VolumeX } from 'lucide-react'
import { AudioEngine, REALM_AUDIO_TITLES } from '../../audio/AudioEngine'
import { useAppStore } from '../../store/useAppStore'

export function AudioToggle() {
  const phase = useAppStore((s) => s.phase)
  const activeRealm = useAppStore((s) => s.activeRealm)
  const hoveredDashboardRealm = useAppStore((s) => s.hoveredDashboardRealm)
  const isAudioMuted = useAppStore((s) => s.isAudioMuted)
  const toggleAudioMuted = useAppStore((s) => s.toggleAudioMuted)
  const lang = useAppStore((s) => s.lang)

  const [hovered, setHovered] = useState(false)

  // Dynamically resolve the effective realm across Cover, Dashboard hover/lock, and Spatial Tour
  const effectiveRealm =
    phase === 'COVER_360'
      ? 'divine'
      : phase === 'DASHBOARD_PORTAL'
        ? hoveredDashboardRealm ?? activeRealm
        : activeRealm

  useEffect(() => {
    AudioEngine.setRealm(effectiveRealm)
  }, [effectiveRealm])

  // Clear hover tooltip cleanly on phase/realm transitions
  useEffect(() => {
    setHovered(false)
  }, [phase, activeRealm])

  if (phase === 'PRELOADER') return null

  const isDivine = effectiveRealm === 'divine'
  const trackLabel = isAudioMuted ? 'AUDIO: MUTED' : REALM_AUDIO_TITLES[effectiveRealm]

  return (
    <div
      className="fixed bottom-5 left-5 sm:left-8 z-30 select-none"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <button
        id="ambient-audio-toggle"
        type="button"
        onClick={toggleAudioMuted}
        aria-label={isAudioMuted ? 'Unmute ambient soundscape' : `Mute ${trackLabel}`}
        className="editorial-cta p-2.5"
      >
        {isAudioMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
      </button>

      {hovered && (
        <div
          role="tooltip"
          className="pointer-events-none absolute left-0 bottom-full mb-2.5 whitespace-nowrap rounded-xl px-3.5 py-2 shadow-2xl backdrop-blur-md transition-all duration-200"
          style={{
            background: isDivine
              ? 'linear-gradient(145deg, rgba(255, 250, 236, 0.96), rgba(252, 236, 198, 0.94))'
              : 'linear-gradient(145deg, rgba(16, 20, 38, 0.96), rgba(10, 12, 24, 0.94))',
            border: isDivine
              ? '1px solid rgba(184, 131, 20, 0.42)'
              : '1px solid rgba(92, 238, 255, 0.36)',
            color: isDivine ? '#2A1C13' : '#F8FAFF',
          }}
        >
          <p
            className="font-display text-[10px] font-bold tracking-[0.2em] uppercase"
            style={{ color: isDivine ? '#9A6B12' : '#5CEEFF' }}
          >
            {trackLabel}
          </p>
          <p className="mt-0.5 text-[10.5px] opacity-80">
            {isAudioMuted
              ? lang === 'id'
                ? 'Klik untuk menyalakan musik latar'
                : 'Click to enable background music'
              : lang === 'id'
                ? 'Klik untuk membisukan musik'
                : 'Click to mute background music'}
          </p>
        </div>
      )}
    </div>
  )
}
