import { useEffect, useRef, useState, useCallback } from 'react'

/**
 * Hook to detect claps via audio (microphone transient impulse detection)
 */
export function useAudioClap({ enabled = true, onClap = null, sensitivity = 0.6 }) {
  const [listening, setListening] = useState(false)
  const [clapDetected, setClapDetected] = useState(false)
  const [error, setError] = useState(null)
  const audioCtxRef = useRef(null)
  const analyserRef = useRef(null)
  const streamRef = useRef(null)
  const animFrameRef = useRef(null)
  const onClapRef = useRef(onClap)
  const lastClapTimeRef = useRef(0)
  const prevEnergyRef = useRef(0)

  useEffect(() => {
    onClapRef.current = onClap
  }, [onClap])

  const stop = useCallback(() => {
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current)
      animFrameRef.current = null
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        try { track.stop() } catch {}
      })
      streamRef.current = null
    }
    if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
      try {
        audioCtxRef.current.close()
      } catch {}
      audioCtxRef.current = null
    }
    setListening(false)
  }, [])

  const start = useCallback(async () => {
    try {
      const AudioCtxClass = window.AudioContext || window.webkitAudioContext
      if (!AudioCtxClass || !navigator.mediaDevices?.getUserMedia) {
        return
      }

      // Try raw audio first, fallback to standard audio constraint
      let stream
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: false,
            noiseSuppression: false,
            autoGainControl: false,
          },
        })
      } catch {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      }
      streamRef.current = stream

      const ctx = new AudioCtxClass()
      audioCtxRef.current = ctx

      // Modern browsers start AudioContext suspended until user gesture
      if (ctx.state === 'suspended') {
        const resumeCtx = () => {
          if (audioCtxRef.current && audioCtxRef.current.state === 'suspended') {
            audioCtxRef.current.resume().catch(() => {})
          }
        }
        window.addEventListener('click', resumeCtx, { once: true })
        window.addEventListener('keydown', resumeCtx, { once: true })
        window.addEventListener('pointerdown', resumeCtx, { once: true })
      }

      const source = ctx.createMediaStreamSource(stream)
      const analyser = ctx.createAnalyser()
      analyser.fftSize = 256
      analyser.smoothingTimeConstant = 0.1
      source.connect(analyser)
      analyserRef.current = analyser

      setListening(true)
      setError(null)

      const buffer = new Float32Array(analyser.fftSize)

      const detect = () => {
        if (!analyserRef.current) return
        analyserRef.current.getFloatTimeDomainData(buffer)

        // Calculate peak amplitude and RMS energy
        let peak = 0
        let sumSq = 0
        for (let i = 0; i < buffer.length; i++) {
          const val = Math.abs(buffer[i])
          if (val > peak) peak = val
          sumSq += val * val
        }
        const rms = Math.sqrt(sumSq / buffer.length) || 0.001

        const now = Date.now()
        // A clap is characterized by a sharp transient rise and high peak-to-RMS ratio
        const threshold = Math.max(0.20, 0.44 - sensitivity * 0.26)
        const energyDelta = peak - prevEnergyRef.current
        const crestFactor = peak / (rms + 0.0001)

        if (
          peak > threshold &&
          energyDelta > 0.16 &&
          crestFactor > 2.0 &&
          now - lastClapTimeRef.current > 1200 // 1.2s debounce
        ) {
          lastClapTimeRef.current = now
          setClapDetected(true)
          setTimeout(() => setClapDetected(false), 900)

          if (onClapRef.current) {
            onClapRef.current({ type: 'audio', peak, energyDelta, rms })
          }
        }

        prevEnergyRef.current = rms
        animFrameRef.current = requestAnimationFrame(detect)
      }

      animFrameRef.current = requestAnimationFrame(detect)
    } catch (err) {
      console.warn('Microphone access for clap detection skipped or denied:', err)
      setError(err.message || 'Microphone unavailable')
      setListening(false)
    }
  }, [sensitivity])

  useEffect(() => {
    if (enabled) {
      start()
    } else {
      stop()
    }
    return () => {
      stop()
    }
  }, [enabled, start, stop])

  return {
    listening,
    clapDetected,
    error,
    start,
    stop,
  }
}

