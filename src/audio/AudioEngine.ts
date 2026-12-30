import type { RealmMode } from '../types/data'

/**
 * Web Audio API Procedural Ambient Soundscape Engine:
 * - Default MUTED (strictly respects browser autoplay policy).
 * - Mode Divine: Soft warm morning wind + gentle golden pentatonic harp plucks.
 * - Mode Twilight: Deep obsidian sub-drone + crystalline dark ambient synth shimmer.
 * - Smooth 1.0s crossfade when switching realms mid-tour.
 */
class ProceduralAudioEngine {
  private ctx: AudioContext | null = null
  private masterGain: GainNode | null = null
  private divineGain: GainNode | null = null
  private twilightGain: GainNode | null = null
  private harpTimer: number | null = null
  private started = false
  private currentRealm: RealmMode = 'twilight'
  private isMuted = true

  private init() {
    if (this.started) return
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return

    const ctx = new AudioCtx()
    this.ctx = ctx

    const master = ctx.createGain()
    master.gain.value = 0
    master.connect(ctx.destination)
    this.masterGain = master

    // Divine Bus: warm airy fifth pad + filtered breeze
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
    dPadGain.gain.value = 0.055

    dOsc1.connect(dFilter)
    dOsc2.connect(dFilter)
    dFilter.connect(dPadGain)
    dPadGain.connect(divineBus)
    dOsc1.start()
    dOsc2.start()

    // Twilight Bus: obsidian dark drone + subtle detuned shimmer
    const twilightBus = ctx.createGain()
    twilightBus.gain.value = this.currentRealm === 'twilight' ? 1 : 0
    twilightBus.connect(master)
    this.twilightGain = twilightBus

    const tOsc1 = ctx.createOscillator()
    tOsc1.type = 'sawtooth'
    tOsc1.frequency.value = 73.42 // D2
    const tOsc2 = ctx.createOscillator()
    tOsc2.type = 'sine'
    tOsc2.frequency.value = 110.0 // A2

    const tFilter = ctx.createBiquadFilter()
    tFilter.type = 'lowpass'
    tFilter.frequency.value = 240

    const tPadGain = ctx.createGain()
    tPadGain.gain.value = 0.065

    tOsc1.connect(tFilter)
    tOsc2.connect(tFilter)
    tFilter.connect(tPadGain)
    tPadGain.connect(twilightBus)
    tOsc1.start()
    tOsc2.start()

    // Gentle periodic melodic notes (Divine harp vs Twilight crystal chime)
    const divineNotes = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5]
    const twilightNotes = [293.66, 349.23, 440.0, 523.25, 622.25]
    let step = 0

    this.harpTimer = window.setInterval(() => {
      if (this.isMuted || !this.ctx || this.ctx.state !== 'running') return
      const now = this.ctx.currentTime
      const isDiv = this.currentRealm === 'divine'
      const pool = isDiv ? divineNotes : twilightNotes
      const freq = pool[step % pool.length]
      step += 1

      const osc = this.ctx.createOscillator()
      const env = this.ctx.createGain()
      osc.type = isDiv ? 'sine' : 'triangle'
      osc.frequency.setValueAtTime(freq, now)

      env.gain.setValueAtTime(0.0001, now)
      env.gain.linearRampToValueAtTime(isDiv ? 0.042 : 0.032, now + 0.08)
      env.gain.exponentialRampToValueAtTime(0.0001, now + (isDiv ? 2.4 : 3.0))

      osc.connect(env)
      env.connect(isDiv ? divineBus : twilightBus)
      osc.start(now)
      osc.stop(now + 3.1)
    }, 2200)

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
    this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.75, now, 0.25)
  }

  public setRealm(realm: RealmMode) {
    this.currentRealm = realm
    if (!this.ctx || !this.divineGain || !this.twilightGain) return
    const now = this.ctx.currentTime
    this.divineGain.gain.cancelScheduledValues(now)
    this.twilightGain.gain.cancelScheduledValues(now)
    this.divineGain.gain.setTargetAtTime(realm === 'divine' ? 1 : 0, now, 0.35)
    this.twilightGain.gain.setTargetAtTime(realm === 'twilight' ? 1 : 0, now, 0.35)
  }

  public dispose() {
    if (this.harpTimer !== null) {
      window.clearInterval(this.harpTimer)
      this.harpTimer = null
    }
    if (this.ctx) {
      void this.ctx.close()
      this.ctx = null
    }
    this.started = false
  }
}

export const AudioEngine = new ProceduralAudioEngine()
