import type { RealmMode } from '../types/data'

/**
 * Web Audio API Procedural Soundscape Engine:
 * - Default MUTED (strictly respects browser autoplay policy).
 * - Mode Divine (`DIVINE AMBIENT`): Silky warm low-passed pad + soft felt-piano chimes
 *   in a cozy low-mid register (C3–G4) with gentle echo tail — zero harsh/piercing highs.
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
    // MODE DIVINE: Silky Warm Ambient Pad + Soft Felt-Piano Chimes (Zero Ear Fatigue)
    // =========================================================================
    const divineBus = ctx.createGain()
    divineBus.gain.value = this.currentRealm === 'divine' ? 0.72 : 0
    divineBus.connect(master)
    this.divineGain = divineBus

    // Warm master lowpass filter removes any sharp or piercing high frequencies
    const divineWarmth = ctx.createBiquadFilter()
    divineWarmth.type = 'lowpass'
    divineWarmth.frequency.value = 580
    divineWarmth.Q.value = 0.45
    divineWarmth.connect(divineBus)

    // Subtle dreamy echo tail so chimes melt smoothly into the background
    const delayNode = ctx.createDelay(1.0)
    delayNode.delayTime.value = 0.42
    const delayFeedback = ctx.createGain()
    delayFeedback.gain.value = 0.25
    const delayWet = ctx.createGain()
    delayWet.gain.value = 0.26
    delayNode.connect(delayFeedback)
    delayFeedback.connect(delayNode)
    delayNode.connect(delayWet)
    delayWet.connect(divineWarmth)

    // Soft breathing warm pad (low-mid C3 + G3 + B3 warm Cmaj7 chord, gentle LFO swell)
    const padFreqs = [130.81, 196.0, 246.94]
    const padFilter = ctx.createBiquadFilter()
    padFilter.type = 'lowpass'
    padFilter.frequency.value = 310
    padFilter.Q.value = 0.4

    const padGain = ctx.createGain()
    padGain.gain.value = 0.032

    const lfo = ctx.createOscillator()
    const lfoGain = ctx.createGain()
    lfo.type = 'sine'
    lfo.frequency.value = 0.11
    lfoGain.gain.value = 0.008
    lfo.connect(lfoGain)
    lfoGain.connect(padGain.gain)
    lfo.start()

    padFilter.connect(padGain)
    padGain.connect(divineWarmth)

    padFreqs.forEach((f, idx) => {
      const osc = ctx.createOscillator()
      osc.type = 'sine'
      osc.frequency.value = f
      osc.detune.value = idx === 1 ? 3 : idx === 2 ? -3 : 0
      osc.connect(padFilter)
      osc.start()
    })

    // Gentle low-mid felt-chime melody (C4–G4 max, zero piercing high register)
    const divineMelody = [261.63, 329.63, 293.66, 392.0, 329.63, 246.94, 293.66, 220.0]
    let dStep = 0
    this.divineTimer = window.setInterval(() => {
      if (this.isMuted || this.currentRealm !== 'divine' || !this.ctx || this.ctx.state !== 'running') return
      const now = this.ctx.currentTime
      const freq = divineMelody[dStep % divineMelody.length]
      dStep += 1

      const osc = ctx.createOscillator()
      const noteFilter = ctx.createBiquadFilter()
      const env = ctx.createGain()

      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, now)

      noteFilter.type = 'lowpass'
      noteFilter.frequency.setValueAtTime(520, now)
      noteFilter.frequency.exponentialRampToValueAtTime(240, now + 2.8)

      // Velvety soft attack (150ms) + long cozy fade (3.2s)
      env.gain.setValueAtTime(0.0001, now)
      env.gain.linearRampToValueAtTime(0.025, now + 0.15)
      env.gain.exponentialRampToValueAtTime(0.0001, now + 3.2)

      osc.connect(noteFilter)
      noteFilter.connect(env)
      env.connect(divineWarmth)
      env.connect(delayNode)
      osc.start(now)
      osc.stop(now + 3.35)
    }, 2900)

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
    this.divineGain.gain.setTargetAtTime(realm === 'divine' ? 0.72 : 0, now, 0.35)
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
