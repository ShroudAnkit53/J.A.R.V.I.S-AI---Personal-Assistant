import { useEffect, useRef, useState, useCallback } from 'react'

/**
 * Loads a MediaPipe script from CDN if not already loaded
 */
function loadScript(src) {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) { resolve(); return }
    const script = document.createElement('script')
    script.src = src
    script.crossOrigin = 'anonymous'
    script.onload = () => resolve()
    script.onerror = (err) => reject(err)
    document.head.appendChild(script)
  })
}

export function useHandGesture({ enabled = false, onGesture = null }) {
  const [active, setActive] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [trackingState, setTrackingState] = useState({
    detected: false,
    gesture: 'IDLE',
    pinchPercent: 0,
    handCount: 0,
    clapLock: false,
  })

  const videoRef = useRef(null)
  const streamRef = useRef(null)
  const handsInstanceRef = useRef(null)
  const animFrameRef = useRef(null)
  const onGestureRef = useRef(onGesture)
  const landmarksRef = useRef(null)

  // Single-hand tracking refs
  const prevLandmarksRef = useRef(null)
  const prevPinchDistRef = useRef(null)
  const smoothDeltaRef = useRef({ dx: 0, dy: 0 })

  // Clap detection — state machine: APART → TOGETHER edge = clap
  const handStateRef = useRef('UNKNOWN')  // 'APART' | 'TOGETHER' | 'UNKNOWN'
  const lastClapTimeRef = useRef(0)       // timestamp of last fired clap event
  const clapLockRef = useRef(false)       // true while showing "CLAP DETECTED" banner
  const CLAP_COOLDOWN_MS = 1800           // min ms between clap events
  const CLAP_APART_THRESHOLD = 0.28      // distance: hands considered "apart" above this
  const CLAP_CLOSE_THRESHOLD = 0.16      // distance: hands considered "together" below this

  const isRunningRef = useRef(false)

  useEffect(() => { onGestureRef.current = onGesture }, [onGesture])

  const stopCamera = useCallback(() => {
    isRunningRef.current = false
    if (animFrameRef.current) { cancelAnimationFrame(animFrameRef.current); animFrameRef.current = null }
    if (streamRef.current) { streamRef.current.getTracks().forEach(t => t.stop()); streamRef.current = null }
    if (videoRef.current) videoRef.current.srcObject = null
    if (handsInstanceRef.current) { try { handsInstanceRef.current.close() } catch {} handsInstanceRef.current = null }
    setActive(false)
    setLoading(false)
    setTrackingState({ detected: false, gesture: 'IDLE', pinchPercent: 0, handCount: 0, clapLock: false })
    landmarksRef.current = null
    prevLandmarksRef.current = null
    prevPinchDistRef.current = null
    handStateRef.current = 'UNKNOWN'
    lastClapTimeRef.current = 0
    clapLockRef.current = false
  }, [])

  const startCamera = useCallback(async () => {
    if (isRunningRef.current) return
    setError(null)
    setLoading(true)

    try {
      if (!window.Hands) {
        await loadScript('https://cdn.jsdelivr.net/npm/@mediapipe/hands/hands.js')
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 320 }, height: { ideal: 240 }, facingMode: 'user' },
        audio: false,
      })
      streamRef.current = stream

      let video = videoRef.current
      if (!video) {
        video = document.createElement('video')
        video.setAttribute('playsinline', '')
        video.muted = true
        videoRef.current = video
      }
      video.srcObject = stream
      await video.play()

      const hands = new window.Hands({
        locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`,
      })
      hands.setOptions({
        maxNumHands: 2,
        modelComplexity: 1,
        minDetectionConfidence: 0.55,
        minTrackingConfidence: 0.55,
      })

      hands.onResults((results) => {
        if (!isRunningRef.current) return

        const handCount = results.multiHandLandmarks?.length ?? 0

        if (handCount === 0) {
          setTrackingState(prev => ({ ...prev, detected: false, gesture: clapLockRef.current ? 'CLAP_DETECTED' : 'IDLE', handCount: 0 }))
          landmarksRef.current = null
          prevLandmarksRef.current = null
          prevPinchDistRef.current = null
          return
        }

        const hand = results.multiHandLandmarks[0]
        landmarksRef.current = hand

        // ── CLAP DETECTION — state machine (APART → TOGETHER = clap) ──────────
        let isClap = false
        if (handCount >= 2) {
          // Use landmark 9 (middle MCP = palm center) for each hand
          const p1 = results.multiHandLandmarks[0][9]
          const p2 = results.multiHandLandmarks[1][9]
          const dist = Math.sqrt((p1.x - p2.x) ** 2 + (p1.y - p2.y) ** 2)
          const now = Date.now()

          if (dist > CLAP_APART_THRESHOLD) {
            // Hands are clearly apart — prime the trigger
            if (handStateRef.current !== 'APART') {
              handStateRef.current = 'APART'
            }
          } else if (dist < CLAP_CLOSE_THRESHOLD) {
            // Hands just came together — fire clap if we were previously APART
            if (
              handStateRef.current === 'APART' &&
              !clapLockRef.current &&
              now - lastClapTimeRef.current > CLAP_COOLDOWN_MS
            ) {
              isClap = true
              lastClapTimeRef.current = now
              clapLockRef.current = true
              handStateRef.current = 'TOGETHER'

              // Release clap lock after 1.2s
              setTimeout(() => {
                clapLockRef.current = false
                setTrackingState(prev => ({ ...prev, gesture: 'ROTATING', clapLock: false }))
              }, 1200)
            } else if (handStateRef.current !== 'TOGETHER') {
              handStateRef.current = 'TOGETHER'
            }
          }
        } else {
          // Only 1 hand — reset state machine
          handStateRef.current = 'UNKNOWN'
        }

        // ── SINGLE-HAND: PINCH + ROTATION ───────────────────────────────────
        const thumbTip = hand[4]
        const indexTip = hand[8]
        const palmCenter = hand[9]

        const pdx = thumbTip.x - indexTip.x
        const pdy = thumbTip.y - indexTip.y
        const pinchDist = Math.sqrt(pdx * pdx + pdy * pdy)
        const pinchPercent = Math.min(100, Math.max(0, Math.round((pinchDist / 0.22) * 100)))

        let currentGesture = clapLockRef.current || isClap ? 'CLAP_DETECTED' : 'ROTATING'
        let zoomDelta = 0
        let dx = 0
        let dy = 0

        if (!clapLockRef.current && prevPinchDistRef.current != null) {
          const pinchChange = pinchDist - prevPinchDistRef.current
          if (Math.abs(pinchChange) > 0.004) {
            currentGesture = 'PINCH_ZOOM'
            zoomDelta = -pinchChange * 20.0
          }
        }
        prevPinchDistRef.current = pinchDist

        if (!clapLockRef.current && prevLandmarksRef.current != null) {
          const rawDx = -(palmCenter.x - prevLandmarksRef.current.x)
          const rawDy = (palmCenter.y - prevLandmarksRef.current.y)
          const alpha = 0.55
          smoothDeltaRef.current.dx = alpha * rawDx + (1 - alpha) * smoothDeltaRef.current.dx
          smoothDeltaRef.current.dy = alpha * rawDy + (1 - alpha) * smoothDeltaRef.current.dy
          const DEADZONE = 0.001
          dx = Math.abs(smoothDeltaRef.current.dx) > DEADZONE ? smoothDeltaRef.current.dx : 0
          dy = Math.abs(smoothDeltaRef.current.dy) > DEADZONE ? smoothDeltaRef.current.dy : 0
        }
        prevLandmarksRef.current = { x: palmCenter.x, y: palmCenter.y }

        setTrackingState({
          detected: true,
          gesture: currentGesture,
          pinchPercent,
          handCount,
          clapLock: clapLockRef.current || isClap,
        })

        if (onGestureRef.current) {
          onGestureRef.current({
            dx: dx * 8.5,
            dy: dy * 8.5,
            zoomDelta,
            pinchPercent,
            isClap,
            landmarks: hand,
          })
        }
      })

      handsInstanceRef.current = hands
      isRunningRef.current = true
      setActive(true)
      setLoading(false)

      let isProcessing = false
      const processFrame = async () => {
        if (!isRunningRef.current) return
        if (video.readyState >= 2 && !isProcessing) {
          isProcessing = true
          try { await hands.send({ image: video }) }
          catch (e) { console.warn('Frame error:', e) }
          finally { isProcessing = false }
        }
        if (isRunningRef.current) animFrameRef.current = requestAnimationFrame(processFrame)
      }
      animFrameRef.current = requestAnimationFrame(processFrame)

    } catch (err) {
      console.error('Camera/MediaPipe error:', err)
      setError(err.name === 'NotAllowedError'
        ? 'Camera permission was denied. Please allow camera access.'
        : err.message)
      stopCamera()
    }
  }, [stopCamera])

  useEffect(() => {
    if (enabled) { startCamera() } else { stopCamera() }
    return () => { stopCamera() }
  }, [enabled, startCamera, stopCamera])

  return { active, loading, error, trackingState, videoElement: videoRef.current, landmarksRef, startCamera, stopCamera }
}
