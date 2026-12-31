import { useEffect } from 'react'
import { Volume2, VolumeX } from 'lucide-react'
import { AudioEngine, REALM_AUDIO_TITLES } from '../../audio/AudioEngine'
import { useAppStore } from '../../store/useAppStore'

export function AudioToggle() {
  const phase = useAppStore((s) => s.phase)
  const activeRealm = useAppStore((s) => s.activeRealm)
  const hoveredDashboardRealm = useAppStore((s) => s.hoveredDashboardRealm)
  const isAudioMuted = useAppStore((s) => s.isAudioMuted)
  const toggleAudioMuted = useAppStore((s) => s.toggleAudioMuted)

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

  if (phase === 'PRELOADER') return null

  return (
    <button
      id="ambient-audio-toggle"
      type="button"
      onClick={toggleAudioMuted}
      aria-label={isAudioMuted ? 'Unmute ambient soundscape' : 'Mute ambient soundscape'}
      className="fixed bottom-5 left-5 sm:left-8 z-30 editorial-cta text-[11px] select-none"
    >
      {isAudioMuted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
      <span>{isAudioMuted ? 'AUDIO: MUTED' : REALM_AUDIO_TITLES[effectiveRealm]}</span>
    </button>
  )
}
