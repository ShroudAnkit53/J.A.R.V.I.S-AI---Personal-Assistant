// Sci-Fi Web Audio Synthesizer for JARVIS UI
let audioCtx = null

function getAudioContext() {
  if (typeof window === 'undefined') return null
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext
    if (AudioContextClass) {
      audioCtx = new AudioContextClass()
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {})
  }
  return audioCtx
}

export const sounds = {
  /**
   * High-tech hover blip
   */
  hover: () => {
    try {
      const ctx = getAudioContext()
      if (!ctx) return
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()

      osc.type = 'sine'
      osc.frequency.setValueAtTime(800, ctx.currentTime)
      osc.frequency.exponentialRampToValueAtTime(1400, ctx.currentTime + 0.04)

      gain.gain.setValueAtTime(0.03, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.04)

      osc.connect(gain)
      gain.connect(ctx.destination)

      osc.start()
      osc.stop(ctx.currentTime + 0.04)
    } catch {
      // Audio autoplay policy fallback
    }
  },

  /**
   * Crisp UI click confirmation
   */
  click: () => {
    try {
      const ctx = getAudioContext()
      if (!ctx) return
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()

      osc.type = 'triangle'
      osc.frequency.setValueAtTime(1200, ctx.currentTime)
      osc.frequency.exponentialRampToValueAtTime(400, ctx.currentTime + 0.06)

      gain.gain.setValueAtTime(0.08, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.06)

      osc.connect(gain)
      gain.connect(ctx.destination)

      osc.start()
      osc.stop(ctx.currentTime + 0.06)
    } catch {}
  },

  /**
   * Cinematic arc-reactor power up chord for boot initialization
   */
  boot: () => {
    try {
      const ctx = getAudioContext()
      if (!ctx) return

      const now = ctx.currentTime

      // Sub-bass sweep
      const subOsc = ctx.createOscillator()
      const subGain = ctx.createGain()
      subOsc.type = 'sine'
      subOsc.frequency.setValueAtTime(60, now)
      subOsc.frequency.exponentialRampToValueAtTime(240, now + 1.2)
      subGain.gain.setValueAtTime(0.2, now)
      subGain.gain.exponentialRampToValueAtTime(0.001, now + 1.4)
      subOsc.connect(subGain)
      subGain.connect(ctx.destination)
      subOsc.start(now)
      subOsc.stop(now + 1.4)

      // High futuristic harmonic chime
      const freqs = [520, 650, 780, 1040]
      freqs.forEach((f, i) => {
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.type = 'sine'
        osc.frequency.setValueAtTime(f, now + 0.2 + i * 0.15)
        gain.gain.setValueAtTime(0.05, now + 0.2 + i * 0.15)
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.9 + i * 0.15)
        osc.connect(gain)
        gain.connect(ctx.destination)
        osc.start(now + 0.2 + i * 0.15)
        osc.stop(now + 0.9 + i * 0.15)
      })
    } catch {}
  },

  /**
   * Holographic gesture recognition ping
   */
  gestureEngaged: () => {
    try {
      const ctx = getAudioContext()
      if (!ctx) return
      const now = ctx.currentTime

      const osc = ctx.createOscillator()
      const gain = ctx.createGain()

      osc.type = 'sine'
      osc.frequency.setValueAtTime(440, now)
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.18)

      gain.gain.setValueAtTime(0.08, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2)

      osc.connect(gain)
      gain.connect(ctx.destination)

      osc.start(now)
      osc.stop(now + 0.2)
    } catch {}
  },
}
