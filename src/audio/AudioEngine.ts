import type { RealmMode } from '../types/data'

/**
 * Dual-Realm Hybrid Audio Engine:
 * - Default MUTED (strictly respects browser autoplay policy).
 * - Mode Divine (`DIVINE · CLEAN SOUL`): Deeply peaceful, serene celestial piano & soft
 *   ambient soundtrack ("Clean Soul" by Kevin MacLeod, Royalty-Free — zero tutorial/elevator vibe).
 * - Mode Twilight (`TWILIGHT · OBSIDIAN PULSE`): Restored original bold, confident, driving
 *   112 BPM dark-synthwave bassline + rhythmic arpeggio & cinematic kick pulse.
 * - Smooth automatic crossfade when switching between Divine and Twilight realms.
 */
export const REALM_AUDIO_TITLES: Record<RealmMode, string> = {
  divine: 'DIVINE · CLEAN SOUL',
  twilight: 'TWILIGHT · OBSIDIAN PULSE',
}

class DualRealmAudioEngine {
  private divineAudio: HTMLAudioElement | null = null
  private ctx: AudioContext | null = null
  private masterGain: GainNode | null = null
  private twilightGain: GainNode | null = null
  private twilightTimer: number | null = null
  private started = false
  private currentRealm: RealmMode = 'twilight'
  private isMuted = true
  private fadeRaf: number | null = null
  private divineVol = 0
  private readonly targetDivineVol = 0.34

  private init() {
    if (this.started) return

    // 1. Mode Divine: Serene, deeply calming celestial piano soundtrack (Royalty-Free)
    const divine = new Audio(
      'https://incompetech.com/music/royalty-free/mp3-royaltyfree/Clean%20Soul.mp3'
    )
    divine.loop = true
    divine.preload = 'auto'
    divine.volume = 0
    this.divineAudio = divine

    // 2. Mode Twilight: Restored original driving 112 BPM dark-synthwave groove
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (AudioCtx) {
      const ctx = new AudioCtx()
      this.ctx = ctx

      const master = ctx.createGain()
      master.gain.value = 0
      master.connect(ctx.destination)
      this.masterGain = master

      const twilightBus = ctx.createGain()
      twilightBus.gain.value = this.currentRealm === 'twilight' ? 1 : 0
      twilightBus.connect(master)
      this.twilightGain = twilightBus

      const bassProg = [73.42, 73.42, 58.27, 58.27, 65.41, 65.41, 55.0, 65.41] // D2, Bb1, C2, A1->C2
      const leadArp = [293.66, 349.23, 440.0, 523.25, 587.33, 440.0, 392.0, 349.23] // D4 F4 A4 C5 D5 A4 G4 F4
      let tStep = 0

      this.twilightTimer = window.setInterval(() => {
        if (this.isMuted || this.currentRealm !== 'twilight' || !this.ctx || this.ctx.state !== 'running') return
        const now = this.ctx.currentTime
        const stepInBar = tStep % 8
        const chordIdx = Math.floor(tStep / 8) % bassProg.length
        const bassFreq = bassProg[chordIdx]
        const arpFreq = leadArp[stepInBar]
        tStep += 1

        // Punchy filtered synthwave bass pulse
        const bassOsc = this.ctx.createOscillator()
        const bassFilter = this.ctx.createBiquadFilter()
        const bassEnv = this.ctx.createGain()

        bassOsc.type = 'sawtooth'
        bassOsc.frequency.setValueAtTime(bassFreq, now)

        bassFilter.type = 'lowpass'
        bassFilter.Q.value = 3.2
        bassFilter.frequency.setValueAtTime(stepInBar % 2 === 0 ? 520 : 340, now)
        bassFilter.frequency.exponentialRampToValueAtTime(140, now + 0.22)

        bassEnv.gain.setValueAtTime(0.0001, now)
        bassEnv.gain.linearRampToValueAtTime(stepInBar % 2 === 0 ? 0.13 : 0.085, now + 0.015)
        bassEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.24)

        bassOsc.connect(bassFilter)
        bassFilter.connect(bassEnv)
        bassEnv.connect(twilightBus)
        bassOsc.start(now)
        bassOsc.stop(now + 0.26)

        // Cinematic kick pulse on beats 1 and 3
        if (stepInBar === 0 || stepInBar === 4) {
          const kickOsc = this.ctx.createOscillator()
          const kickEnv = this.ctx.createGain()
          kickOsc.type = 'sine'
          kickOsc.frequency.setValueAtTime(135, now)
          kickOsc.frequency.exponentialRampToValueAtTime(42, now + 0.12)

          kickEnv.gain.setValueAtTime(0.16, now)
          kickEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.16)

          kickOsc.connect(kickEnv)
          kickEnv.connect(twilightBus)
          kickOsc.start(now)
          kickOsc.stop(now + 0.18)
        }

        // Crisp synth arpeggio pluck
        const leadOsc = this.ctx.createOscillator()
        const leadFilter = this.ctx.createBiquadFilter()
        const leadEnv = this.ctx.createGain()

        leadOsc.type = 'triangle'
        leadOsc.frequency.setValueAtTime(arpFreq, now)

        leadFilter.type = 'lowpass'
        leadFilter.frequency.setValueAtTime(1850, now)
        leadFilter.frequency.exponentialRampToValueAtTime(520, now + 0.2)

        leadEnv.gain.setValueAtTime(0.0001, now)
        leadEnv.gain.linearRampToValueAtTime(0.055, now + 0.018)
        leadEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.24)

        leadOsc.connect(leadFilter)
        leadFilter.connect(leadEnv)
        leadEnv.connect(twilightBus)
        leadOsc.start(now)
        leadOsc.stop(now + 0.26)
      }, 268)
    }

    this.started = true
  }

  private ensureDivinePlaying() {
    if (!this.divineAudio) return
    if (this.divineAudio.paused) {
      void this.divineAudio.play().catch(() => {
        // Browser may defer until next user gesture
      })
    }
  }

  private startDivineFadeLoop() {
    if (this.fadeRaf !== null) return

    const step = () => {
      const target = !this.isMuted && this.currentRealm === 'divine' ? this.targetDivineVol : 0
      this.divineVol += (target - this.divineVol) * 0.08
      if (Math.abs(target - this.divineVol) < 0.002) this.divineVol = target

      if (this.divineAudio) {
        this.divineAudio.volume = Math.max(0, Math.min(1, this.divineVol))
        if (this.divineVol > 0.002) {
          this.ensureDivinePlaying()
        } else if (!this.divineAudio.paused && target === 0) {
          this.divineAudio.pause()
        }
      }

      if (this.divineVol !== target) {
        this.fadeRaf = window.requestAnimationFrame(step)
      } else {
        this.fadeRaf = null
      }
    }

    this.fadeRaf = window.requestAnimationFrame(step)
  }

  private syncTwilightGain() {
    if (!this.ctx || !this.masterGain || !this.twilightGain) return
    const now = this.ctx.currentTime
    this.masterGain.gain.cancelScheduledValues(now)
    this.twilightGain.gain.cancelScheduledValues(now)
    this.masterGain.gain.setTargetAtTime(this.isMuted ? 0 : 0.78, now, 0.22)
    this.twilightGain.gain.setTargetAtTime(this.currentRealm === 'twilight' ? 1 : 0, now, 0.28)
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted
    if (!muted) {
      this.init()
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume()
      }
      if (this.currentRealm === 'divine') {
        this.ensureDivinePlaying()
      }
    }
    this.syncTwilightGain()
    this.startDivineFadeLoop()
  }

  public setRealm(realm: RealmMode) {
    this.currentRealm = realm
    if (!this.isMuted) {
      this.init()
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume()
      }
      if (realm === 'divine') {
        this.ensureDivinePlaying()
      }
    }
    this.syncTwilightGain()
    this.startDivineFadeLoop()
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
    if (this.twilightTimer !== null) {
      window.clearInterval(this.twilightTimer)
      this.twilightTimer = null
    }
    if (this.ctx) {
      void this.ctx.close()
      this.ctx = null
    }
    this.started = false
  }
}

export const AudioEngine = new DualRealmAudioEngine()
