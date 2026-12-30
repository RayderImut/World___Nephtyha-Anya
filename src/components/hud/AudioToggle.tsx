import { Volume2, VolumeX } from 'lucide-react'
import { useAppStore } from '../../store/useAppStore'

export function AudioToggle() {
  const phase = useAppStore((s) => s.phase)
  const activeRealm = useAppStore((s) => s.activeRealm)
  const isAudioMuted = useAppStore((s) => s.isAudioMuted)
  const toggleAudioMuted = useAppStore((s) => s.toggleAudioMuted)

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
      <span>
        {isAudioMuted
          ? 'AUDIO: MUTED'
          : activeRealm === 'divine'
            ? 'DIVINE HARP'
            : 'TWILIGHT SYNTH'}
      </span>
    </button>
  )
}
