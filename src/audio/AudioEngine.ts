import type { RealmMode } from '../types/data'

/**
 * Dual-Realm Non-Copyright Music Engine:
 * - Default MUTED (strictly respects browser autoplay policy).
 * - Mode Divine (`DIVINE`): "Apero Hour" (Kevin MacLeod, Royalty-Free) —
 *   warm, sunlit, breezy acoustic lounge — zero eerie drones, zero harsh highs.
 * - Mode Twilight (`TWILIGHT`): "Vibing Over Venus" (Kevin MacLeod, Royalty-Free) —
 *   silky, stylish, relaxing midnight chill-lounge groove.
 * - Smooth automatic crossfade when switching between Divine and Twilight realms.
 */
export const REALM_AUDIO_TITLES: Record<RealmMode, string> = {
  divine: 'DIVINE · APERO HOUR',
  twilight: 'TWILIGHT · VIBING OVER VENUS',
}

class DualRealmAudioEngine {
  private divineAudio: HTMLAudioElement | null = null
  private twilightAudio: HTMLAudioElement | null = null
  private started = false
  private currentRealm: RealmMode = 'twilight'
  private isMuted = true
  private fadeRaf: number | null = null
  private divineVol = 0
  private twilightVol = 0
  private readonly targetMaxVol = 0.36

  private init() {
    if (this.started) return

    // Stream smooth royalty-free MP3 tracks directly (keeps repo lightweight & fast)
    const divine = new Audio(
      'https://incompetech.com/music/royalty-free/mp3-royaltyfree/Apero%20Hour.mp3'
    )
    divine.loop = true
    divine.preload = 'auto'
    divine.volume = 0
    this.divineAudio = divine

    const twilight = new Audio(
      'https://incompetech.com/music/royalty-free/mp3-royaltyfree/Vibing%20Over%20Venus.mp3'
    )
    twilight.loop = true
    twilight.preload = 'auto'
    twilight.volume = 0
    this.twilightAudio = twilight

    this.started = true
  }

  private ensurePlaying(audio: HTMLAudioElement | null) {
    if (!audio) return
    if (audio.paused) {
      void audio.play().catch(() => {
        // Browser may defer playback until next user gesture
      })
    }
  }

  private startFadeLoop() {
    if (this.fadeRaf !== null) return

    const step = () => {
      const targetDivine = !this.isMuted && this.currentRealm === 'divine' ? this.targetMaxVol : 0
      const targetTwilight = !this.isMuted && this.currentRealm === 'twilight' ? this.targetMaxVol : 0

      this.divineVol += (targetDivine - this.divineVol) * 0.08
      this.twilightVol += (targetTwilight - this.twilightVol) * 0.08

      if (Math.abs(targetDivine - this.divineVol) < 0.002) this.divineVol = targetDivine
      if (Math.abs(targetTwilight - this.twilightVol) < 0.002) this.twilightVol = targetTwilight

      if (this.divineAudio) {
        this.divineAudio.volume = Math.max(0, Math.min(1, this.divineVol))
        if (this.divineVol > 0.002) {
          this.ensurePlaying(this.divineAudio)
        } else if (!this.divineAudio.paused && targetDivine === 0) {
          this.divineAudio.pause()
        }
      }

      if (this.twilightAudio) {
        this.twilightAudio.volume = Math.max(0, Math.min(1, this.twilightVol))
        if (this.twilightVol > 0.002) {
          this.ensurePlaying(this.twilightAudio)
        } else if (!this.twilightAudio.paused && targetTwilight === 0) {
          this.twilightAudio.pause()
        }
      }

      const settled =
        this.divineVol === targetDivine && this.twilightVol === targetTwilight

      if (!settled) {
        this.fadeRaf = window.requestAnimationFrame(step)
      } else {
        this.fadeRaf = null
      }
    }

    this.fadeRaf = window.requestAnimationFrame(step)
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted
    if (!muted) {
      this.init()
      if (this.currentRealm === 'divine') {
        this.ensurePlaying(this.divineAudio)
      } else {
        this.ensurePlaying(this.twilightAudio)
      }
    }
    this.startFadeLoop()
  }

  public setRealm(realm: RealmMode) {
    this.currentRealm = realm
    if (!this.isMuted) {
      this.init()
      if (realm === 'divine') {
        this.ensurePlaying(this.divineAudio)
      } else {
        this.ensurePlaying(this.twilightAudio)
      }
    }
    this.startFadeLoop()
  }

  public dispose() {
    if (this.fadeRaf !== null) {
      window.cancelAnimationFrame(this.fadeRaf)
      this.fadeRaf = null
    }
    if (this.divineAudio) {
      this.divineAudio.pause()
      this.divineAudio.src = ''
      this.divineAudio = null
    }
    if (this.twilightAudio) {
      this.twilightAudio.pause()
      this.twilightAudio.src = ''
      this.twilightAudio = null
    }
    this.started = false
  }
}

export const AudioEngine = new DualRealmAudioEngine()
