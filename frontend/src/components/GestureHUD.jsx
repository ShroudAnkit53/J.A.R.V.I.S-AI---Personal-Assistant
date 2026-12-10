import { useEffect, useRef, useState } from 'react'

// Hand skeleton bone connections for MediaPipe (21 landmarks)
const CONNECTIONS = [
  [0, 1], [1, 2], [2, 3], [3, 4],       // Thumb
  [0, 5], [5, 6], [6, 7], [7, 8],       // Index
  [5, 9], [9, 10], [10, 11], [11, 12],  // Middle
  [9, 13], [13, 14], [14, 15], [15, 16],// Ring
  [13, 17], [17, 18], [18, 19], [19, 20], // Pinky
  [0, 17],                              // Palm base
]

export default function GestureHUD({
  active,
  loading = false,
  trackingState = { detected: false, gesture: 'IDLE', pinchPercent: 0, handCount: 0 },
  videoElement,
  landmarksRef,
  error = null,
  onClose,
}) {
  const canvasRef = useRef(null)
  const videoContainerRef = useRef(null)
  const [minimized, setMinimized] = useState(false)

  const isClapGesture = trackingState.gesture === 'CLAP_DETECTED'

  // Attach the video element into the DOM container if provided
  useEffect(() => {
    if (!active || !videoElement || !videoContainerRef.current) return
    const container = videoContainerRef.current
    if (!container.contains(videoElement)) {
      videoElement.style.width = '100%'
      videoElement.style.height = '100%'
      videoElement.style.objectFit = 'cover'
      videoElement.style.transform = 'scaleX(-1)' // Mirror camera
      videoElement.style.filter = 'brightness(0.9) contrast(1.2) sepia(0.5) hue-rotate(85deg) saturate(1.8)'
      videoElement.style.opacity = '0.5'
      videoElement.style.display = 'block'
      container.innerHTML = ''
      container.appendChild(videoElement)
    }
  }, [active, videoElement])

  // Continuous Canvas Draw Loop for Landmarks & HUD
  useEffect(() => {
    if (!active) return

    let animId = null
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')

    const draw = () => {
      animId = requestAnimationFrame(draw)
      const w = canvas.width
      const h = canvas.height

      ctx.clearRect(0, 0, w, h)

      const landmarks = landmarksRef?.current

      if (landmarks && landmarks.length > 0) {
        // Draw Skeleton Lines
        ctx.strokeStyle = '#00ffb2'
        ctx.lineWidth = 2.5
        ctx.shadowColor = '#00ffb2'
        ctx.shadowBlur = 8

        CONNECTIONS.forEach(([startIdx, endIdx]) => {
          const p1 = landmarks[startIdx]
          const p2 = landmarks[endIdx]
          if (!p1 || !p2) return

          // Mirror X for front camera
          const x1 = (1 - p1.x) * w
          const y1 = p1.y * h
          const x2 = (1 - p2.x) * w
          const y2 = p2.y * h

          ctx.beginPath()
          ctx.moveTo(x1, y1)
          ctx.lineTo(x2, y2)
          ctx.stroke()
        })

        // Draw Landmark Nodes
        landmarks.forEach((p, idx) => {
          const x = (1 - p.x) * w
          const y = p.y * h

          ctx.beginPath()
          const isTip = [4, 8, 12, 16, 20].includes(idx)
          ctx.arc(x, y, isTip ? 4 : 2, 0, Math.PI * 2)
          ctx.fillStyle = isTip ? '#ffffff' : '#ffc837'
          ctx.fill()
        })

        ctx.shadowBlur = 0

        // Highlight pinch distance between thumb (4) and index (8)
        const t = landmarks[4]
        const i = landmarks[8]
        if (t && i) {
          const tx = (1 - t.x) * w
          const ty = t.y * h
          const ix = (1 - i.x) * w
          const iy = i.y * h

          ctx.setLineDash([3, 3])
          ctx.strokeStyle = '#ff4d6d'
          ctx.lineWidth = 2
          ctx.beginPath()
          ctx.moveTo(tx, ty)
          ctx.lineTo(ix, iy)
          ctx.stroke()
          ctx.setLineDash([])
        }
      } else {
        // Standby scan text
        ctx.font = '10px monospace'
        ctx.fillStyle = 'rgba(0, 255, 178, 0.6)'
        ctx.textAlign = 'center'
        ctx.fillText('AWAITING HAND GESTURE...', w / 2, h / 2)
      }
    }

    draw()

    return () => {
      if (animId) cancelAnimationFrame(animId)
    }
  }, [active, landmarksRef])

  if (!active && !loading && !error) return null

  return (
    <div
      style={{
        position: 'fixed',
        bottom: 24,
        right: 24,
        zIndex: 90,
        background: isClapGesture ? 'rgba(0, 40, 30, 0.95)' : 'rgba(6, 18, 14, 0.9)',
        border: `1px solid ${isClapGesture ? '#00ffb2' : '#ffaa00'}`,
        borderRadius: 10,
        padding: 10,
        backdropFilter: 'blur(16px)',
        boxShadow: isClapGesture
          ? '0 0 40px rgba(0, 255, 178, 0.7)'
          : '0 0 24px rgba(255, 170, 0, 0.3)',
        fontFamily: 'var(--font-mono)',
        color: isClapGesture ? '#00ffb2' : '#ffc837',
        width: minimized ? 200 : 260,
        transition: 'all 0.2s ease',
      }}
    >
      {/* Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: '1px solid rgba(255, 170, 0, 0.25)',
          paddingBottom: 6,
          marginBottom: 8,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, letterSpacing: 1 }}>
          <span
            style={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              background: isClapGesture ? '#00ffb2' : loading ? '#ffd23f' : trackingState.detected ? '#00ffb2' : '#ffaa00',
              boxShadow: `0 0 ${isClapGesture ? '14px' : '8px'} ${isClapGesture ? '#00ffb2' : loading ? '#ffd23f' : trackingState.detected ? '#00ffb2' : '#ffaa00'}`,
              animation: isClapGesture ? 'pulse-glow 0.4s infinite' : 'none',
            }}
          />
          {loading ? 'INITIALIZING OPTICS...' : 'GESTURE OPTICS'}
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          <button
            onClick={() => setMinimized((m) => !m)}
            style={{
              background: 'none',
              border: 'none',
              color: '#ffc837',
              cursor: 'pointer',
              fontSize: 12,
              padding: '0 4px',
            }}
            title={minimized ? 'Expand' : 'Minimize'}
          >
            {minimized ? '▲' : '▼'}
          </button>
          <button
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              color: 'rgba(255, 170, 0, 0.6)',
              cursor: 'pointer',
              fontSize: 12,
              padding: '0 4px',
            }}
            title="Disable Gestures"
          >
            ✕
          </button>
        </div>
      </div>

      {/* Main Vision Body */}
      {!minimized && (
        <>
          <div
            style={{
              position: 'relative',
              width: '100%',
              height: 160,
              background: '#020705',
              borderRadius: 6,
              overflow: 'hidden',
              border: '1px solid rgba(0, 255, 178, 0.3)',
              marginBottom: 8,
            }}
          >
            {/* Live Camera Feed Layer */}
            <div
              ref={videoContainerRef}
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                height: '100%',
                zIndex: 1,
              }}
            />

            {/* Hand tracking skeleton canvas overlay */}
            <canvas
              ref={canvasRef}
              width={240}
              height={160}
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                height: '100%',
                zIndex: 2,
                display: 'block',
              }}
            />

            {/* Sci-Fi HUD Crosshairs */}
            <div style={{ position: 'absolute', top: 4, left: 4, fontSize: 9, color: 'var(--accent)', zIndex: 3, opacity: 0.6 }}>┌</div>
            <div style={{ position: 'absolute', top: 4, right: 4, fontSize: 9, color: 'var(--accent)', zIndex: 3, opacity: 0.6 }}>┐</div>
            <div style={{ position: 'absolute', bottom: 4, left: 4, fontSize: 9, color: 'var(--accent)', zIndex: 3, opacity: 0.6 }}>└</div>
            <div style={{ position: 'absolute', bottom: 4, right: 4, fontSize: 9, color: 'var(--accent)', zIndex: 3, opacity: 0.6 }}>┘</div>
          </div>

          {/* Telemetry Metrics */}
          <div style={{ fontSize: 10, display: 'flex', flexDirection: 'column', gap: 4 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'rgba(255,200,55,0.7)' }}>TARGET:</span>
              <span style={{ color: trackingState.detected ? '#00ffb2' : '#ff4d6d', fontWeight: 600 }}>
                {trackingState.detected ? 'HAND LOCKED' : 'SEARCHING...'}
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'rgba(255,200,55,0.7)' }}>MODE:</span>
              <span style={{
                color: isClapGesture ? '#00ffb2' : '#ffffff',
                fontWeight: 'bold',
                textShadow: isClapGesture ? '0 0 8px #00ffb2' : 'none',
              }}>
                {isClapGesture ? '👏 CLAP DETECTED!' : trackingState.gesture}
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ color: 'rgba(255,200,55,0.7)' }}>PINCH SPREAD:</span>
              <span style={{ color: '#00ffb2' }}>{trackingState.pinchPercent}%</span>
            </div>

            {/* Pinch progress bar */}
            <div
              style={{
                width: '100%',
                height: 4,
                background: 'rgba(255,170,0,0.15)',
                borderRadius: 2,
                overflow: 'hidden',
                marginTop: 2,
              }}
            >
              <div
                style={{
                  width: `${trackingState.pinchPercent}%`,
                  height: '100%',
                  background: 'linear-gradient(90deg, #00ffb2, #ffe680)',
                  transition: 'width 0.1s ease',
                }}
              />
            </div>
          </div>

          <div
            style={{
              marginTop: 8,
              paddingTop: 6,
              borderTop: '1px solid rgba(255, 170, 0, 0.15)',
              fontSize: 9,
              color: 'rgba(214, 255, 240, 0.7)',
              lineHeight: 1.3,
            }}
          >
            ✦ <b>Move Hand:</b> Smooth Spin Orb<br />
            ✦ <b>Pinch Fingers:</b> Smooth Zoom
          </div>
        </>
      )}

      {minimized && (
        <div style={{ fontSize: 10, display: 'flex', justifyContent: 'space-between' }}>
          <span>{trackingState.detected ? 'LOCKED' : 'SCANNING'}</span>
          <span style={{ color: '#00ffb2' }}>{trackingState.gesture}</span>
        </div>
      )}
    </div>
  )
}
