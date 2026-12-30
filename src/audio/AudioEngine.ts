import type { RealmMode } from '../types/data'

/**
 * Web Audio API Procedural Soundscape Engine:
 * - Default MUTED (strictly respects browser autoplay policy).
 * - Mode Divine (`DIVINE HARP`): Warm sunlit harmonic pad + gentle pentatonic harp plucks.
 * - Mode Twilight (`TWILIGHT PULSE`): Bold, confident, driving dark-synth bassline +
 *   stylish rhythmic arpeggio & subtle cinematic kick pulse (clean, energetic, zero eerie drone).
 * - Smooth crossfade when switching realms mid-tour.
 */
class ProceduralAudioEngine {
  private ctx: AudioContext | null = null
  private masterGain: GainNode | null = null
  private divineGain: GainNode | null = null
  private twilightGain: GainNode | null = null
  private divineTimer: number | null = null
  private twilightTimer: number | null = null
  private started = false
  private currentRealm: RealmMode = 'twilight'
  private isMuted = true

  private init() {
    if (this.started) return
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return

    const ctx = new AudioCtx()
    this.ctx = ctx

    const master = ctx.createGain()
    master.gain.value = 0
    master.connect(ctx.destination)
    this.masterGain = master

    // =========================================================================
    // MODE DIVINE: Warm Sunlit Fifth Pad + Gentle Golden Pentatonic Harp
    // =========================================================================
    const divineBus = ctx.createGain()
    divineBus.gain.value = this.currentRealm === 'divine' ? 1 : 0
    divineBus.connect(master)
    this.divineGain = divineBus

    const dOsc1 = ctx.createOscillator()
    dOsc1.type = 'sine'
    dOsc1.frequency.value = 261.63 // C4
    const dOsc2 = ctx.createOscillator()
    dOsc2.type = 'triangle'
    dOsc2.frequency.value = 392.0 // G4

    const dFilter = ctx.createBiquadFilter()
    dFilter.type = 'lowpass'
    dFilter.frequency.value = 720

    const dPadGain = ctx.createGain()
    dPadGain.gain.value = 0.05

    dOsc1.connect(dFilter)
    dOsc2.connect(dFilter)
    dFilter.connect(dPadGain)
    dPadGain.connect(divineBus)
    dOsc1.start()
    dOsc2.start()

    const divineNotes = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5]
    let dStep = 0
    this.divineTimer = window.setInterval(() => {
      if (this.isMuted || this.currentRealm !== 'divine' || !this.ctx || this.ctx.state !== 'running') return
      const now = this.ctx.currentTime
      const freq = divineNotes[dStep % divineNotes.length]
      dStep += 1

      const osc = this.ctx.createOscillator()
      const env = this.ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, now)

      env.gain.setValueAtTime(0.0001, now)
      env.gain.linearRampToValueAtTime(0.042, now + 0.08)
      env.gain.exponentialRampToValueAtTime(0.0001, now + 2.4)

      osc.connect(env)
      env.connect(divineBus)
      osc.start(now)
      osc.stop(now + 2.5)
    }, 2200)

    // =========================================================================
    // MODE TWILIGHT: Bold, Confident, Driving Dark-Synthwave Groove (112 BPM)
    // =========================================================================
    const twilightBus = ctx.createGain()
    twilightBus.gain.value = this.currentRealm === 'twilight' ? 1 : 0
    twilightBus.connect(master)
    this.twilightGain = twilightBus

    // Clean warm harmonic chord foundation (D minor 9 — stylish, never dissonant)
    const bassProg = [73.42, 73.42, 58.27, 58.27, 65.41, 65.41, 55.0, 65.41] // D2, Bb1, C2, A1->C2
    const leadArp = [293.66, 349.23, 440.0, 523.25, 587.33, 440.0, 392.0, 349.23] // D4 F4 A4 C5 D5 A4 G4 F4
    let tStep = 0

    // 112 BPM eighth-note step = ~268ms
    this.twilightTimer = window.setInterval(() => {
      if (this.isMuted || this.currentRealm !== 'twilight' || !this.ctx || this.ctx.state !== 'running') return
      const now = this.ctx.currentTime
      const stepInBar = tStep % 8
      const chordIdx = Math.floor(tStep / 8) % bassProg.length
      const bassFreq = bassProg[chordIdx]
      const arpFreq = leadArp[stepInBar]
      tStep += 1

      // 1. Punchy filtered synthwave bass pulse on every eighth note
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

      // 2. Confident cinematic kick accent on beats 1 and 3 (steps 0 and 4)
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

      // 3. Bold crisp synth arpeggio pluck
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

    this.started = true
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted
    if (!muted) {
      this.init()
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume()
      }
    }
    if (!this.ctx || !this.masterGain) return
    const now = this.ctx.currentTime
    this.masterGain.gain.cancelScheduledValues(now)
    this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.78, now, 0.22)
  }

  public setRealm(realm: RealmMode) {
    this.currentRealm = realm
    if (!this.ctx || !this.divineGain || !this.twilightGain) return
    const now = this.ctx.currentTime
    this.divineGain.gain.cancelScheduledValues(now)
    this.twilightGain.gain.cancelScheduledValues(now)
    this.divineGain.gain.setTargetAtTime(realm === 'divine' ? 1 : 0, now, 0.32)
    this.twilightGain.gain.setTargetAtTime(realm === 'twilight' ? 1 : 0, now, 0.32)
  }

  public dispose() {
    if (this.divineTimer !== null) {
      window.clearInterval(this.divineTimer)
      this.divineTimer = null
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

export const AudioEngine = new ProceduralAudioEngine()
