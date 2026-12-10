import { useState, useCallback, useRef, useEffect } from 'react'
import GoldenOrb3D from './GoldenOrb3D.jsx'
import GestureHUD from './GestureHUD.jsx'
import { useHandGesture } from '../hooks/useHandGesture.js'
import { useAudioClap } from '../hooks/useAudioClap.js'
import { sounds } from '../utils/soundEffects.js'

function getTimeGreeting() {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

export default function IntroGateway({ initialName = 'Sir', onEnter }) {
  const [userName, setUserName] = useState(() => {
    return localStorage.getItem('jarvis_user_name') || initialName || 'Sir'
  })
  const [gestureEnabled, setGestureEnabled] = useState(false)
  const [gestureDelta, setGestureDelta] = useState(null)
  const [isBooting, setIsBooting] = useState(false)
  const [isTestingVoice, setIsTestingVoice] = useState(false)
  const [clapEvent, setClapEvent] = useState(null) // null | { message: string, source?: string }
  const isLaunchingRef = useRef(false)

  // Handle entering dashboard
  const handleLaunch = useCallback(() => {
    if (isLaunchingRef.current) return
    isLaunchingRef.current = true

    sounds.boot()
    setIsBooting(true)
    const finalName = userName.trim() || 'Sir'
    localStorage.setItem('jarvis_user_name', finalName)

    setTimeout(() => {
      onEnter?.(finalName)
    }, 1100)
  }, [userName, onEnter])

  // Triggered by camera-detected or audio-detected clap
  const handleClapDetected = useCallback((source = 'UNKNOWN') => {
    if (isLaunchingRef.current) return
    sounds.gestureEngaged()
    setClapEvent({ message: 'CLAP RECOGNIZED // AUTHORIZING ACCESS...', source })
    setTimeout(() => {
      handleLaunch()
    }, 650)
  }, [handleLaunch])

  // Audio Clap Detection hook (microphone transient impulse)
  const handleAudioClap = useCallback((info) => {
    handleClapDetected('AUDIO')
  }, [handleClapDetected])

  const {
    listening: audioListening,
    clapDetected: audioClapDetected,
    error: audioError,
  } = useAudioClap({
    enabled: true,
    onClap: handleAudioClap,
    sensitivity: 0.65,
  })

  // Watch audioClapDetected state for extra safety
  useEffect(() => {
    if (audioClapDetected && !isLaunchingRef.current) {
      handleClapDetected('AUDIO')
    }
  }, [audioClapDetected, handleClapDetected])

  // Hand gesture callback
  const handleGesture = useCallback((delta) => {
    setGestureDelta({
      dx: delta.dx,
      dy: delta.dy,
      zoomDelta: delta.zoomDelta,
    })

    // Camera clap detected by useHandGesture (velocity-based)
    if (delta.isClap) {
      handleClapDetected('VISION')
    }
  }, [handleClapDetected])

  const {
    active: gestureActive,
    loading: gestureLoading,
    trackingState,
    videoElement,
    landmarksRef,
    error: gestureError,
  } = useHandGesture({
    enabled: gestureEnabled,
    onGesture: handleGesture,
  })

  // Watch trackingState.gesture directly so we never miss a vision clap
  useEffect(() => {
    if (trackingState.gesture === 'CLAP_DETECTED' && !isLaunchingRef.current) {
      handleClapDetected('VISION')
    }
  }, [trackingState.gesture, handleClapDetected])

  // Voice greeting preview
  const handleTestGreeting = () => {
    sounds.click()
    if (!window.speechSynthesis) return
    window.speechSynthesis.cancel()
    setIsTestingVoice(true)

    const displayName = userName.trim() || 'Sir'
    const greetingText = `${getTimeGreeting()}, ${displayName}. All JARVIS core systems are primed and standing by.`
    const utterance = new SpeechSynthesisUtterance(greetingText)
    utterance.rate = 1.05
    utterance.pitch = 0.95

    const voices = window.speechSynthesis.getVoices()
    const preferred = voices.find((v) => /daniel|google uk english male|male/i.test(v.name))
    if (preferred) utterance.voice = preferred

    utterance.onend = () => setIsTestingVoice(false)
    utterance.onerror = () => setIsTestingVoice(false)
    window.speechSynthesis.speak(utterance)
  }

  const toggleGesture = () => {
    sounds.click()
    if (!gestureEnabled) {
      sounds.gestureEngaged()
      setGestureEnabled(true)
    } else {
      setGestureEnabled(false)
    }
  }

  const timeGreeting = getTimeGreeting()
  const displayGreeting = `${timeGreeting}, ${userName.trim() || 'Sir'}!`

  // Camera clap sensor status for telemetry bar
  const clapSensorStatus = !gestureEnabled
    ? 'WEBCAM OFF'
    : gestureLoading
    ? 'INITIALIZING...'
    : gestureActive
    ? '🟢 ARMED'
    : 'STANDBY'

  return (
    <div
      style={{
        position: 'relative',
        width: '100vw',
        height: '100vh',
        background: 'radial-gradient(circle at 50% 50%, #0c1c14 0%, #030a07 60%, #000000 100%)',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        fontFamily: 'var(--font-body)',
        color: '#ffea80',
        transition: 'opacity 0.8s ease, filter 0.8s ease',
        opacity: isBooting ? 0 : 1,
        filter: isBooting ? 'brightness(2) blur(8px)' : 'none',
      }}
    >
      {/* 1. Fullscreen 3D Golden Orb Canvas */}
      <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', zIndex: 1 }}>
        <GoldenOrb3D interactive={true} gestureDelta={gestureDelta} />
      </div>

      {/* 2. Top Holographic Header */}
      <div
        style={{
          position: 'relative',
          zIndex: 10,
          padding: '16px 30px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          borderBottom: '1px solid rgba(255, 170, 0, 0.25)',
          background: 'linear-gradient(180deg, rgba(3,10,7,0.75) 0%, transparent 100%)',
          backdropFilter: 'blur(8px)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div
            style={{
              width: 38,
              height: 38,
              borderRadius: '50%',
              border: '2px solid #ffaa00',
              boxShadow: '0 0 14px rgba(255, 170, 0, 0.6)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontFamily: 'var(--font-display)',
              color: '#ffe680',
              fontWeight: 700,
              fontSize: 14,
              animation: 'spin-slow 12s linear infinite',
            }}
          >
            ⚡
          </div>
          <div>
            <div
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: 18,
                letterSpacing: 4,
                color: '#ffc837',
                textShadow: '0 0 12px rgba(255, 170, 0, 0.6)',
              }}
            >
              JARVIS // NEURAL CORE
            </div>
            <div style={{ fontSize: 11, color: '#ffaa00', letterSpacing: 2, fontFamily: 'var(--font-mono)' }}>
              SYSTEM READY &bull; QUANTUM ORB ACTIVE
            </div>
          </div>
        </div>

        {/* Gesture Toggle */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <button
            onClick={toggleGesture}
            onMouseEnter={sounds.hover}
            style={{
              background: gestureEnabled ? 'rgba(255, 170, 0, 0.2)' : 'rgba(10, 30, 22, 0.6)',
              border: `1px solid ${gestureEnabled ? '#00ffb2' : 'rgba(255, 170, 0, 0.4)'}`,
              borderRadius: 24,
              padding: '8px 16px',
              color: gestureEnabled ? '#00ffb2' : '#ffc837',
              fontFamily: 'var(--font-mono)',
              fontSize: 12,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              boxShadow: gestureEnabled ? '0 0 14px rgba(0, 255, 178, 0.4)' : 'none',
              transition: 'all 0.2s ease',
            }}
          >
            <span
              style={{
                width: 8,
                height: 8,
                borderRadius: '50%',
                background: gestureEnabled ? '#00ffb2' : '#ff4d6d',
                boxShadow: `0 0 8px ${gestureEnabled ? '#00ffb2' : '#ff4d6d'}`,
              }}
            />
            {gestureEnabled ? 'GESTURE CONTROL ACTIVE (WEBCAM)' : 'ENABLE HAND GESTURE (WEBCAM)'}
          </button>
        </div>
      </div>

      {/* 3. Main Center Floating UI Overlay */}
      <div
        style={{
          position: 'relative',
          zIndex: 10,
          flex: 1,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '0 40px',
          pointerEvents: 'none',
        }}
      >
        {/* Left Column: Interactive Controls Card + Clap Detection Box Below It */}
        <div
          style={{
            pointerEvents: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
            width: 350,
            maxWidth: '100%',
            animation: 'fade-in-up 0.6s ease',
          }}
        >
          {/* Interactive Controls Card */}
          <div
            style={{
              background: 'rgba(5, 16, 12, 0.78)',
              border: '1px solid rgba(255, 170, 0, 0.35)',
              borderRadius: 12,
              padding: '20px',
              backdropFilter: 'blur(16px)',
              boxShadow: '0 0 30px rgba(0,0,0,0.8), inset 0 0 20px rgba(255, 170, 0, 0.05)',
            }}
          >
            <div
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: 13,
                letterSpacing: 2,
                color: '#ffc837',
                marginBottom: 12,
                borderBottom: '1px solid rgba(255, 170, 0, 0.2)',
                paddingBottom: 6,
              }}
            >
              INTERACTIVE CONTROLS
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 12.5, color: '#d6fff0' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ fontSize: 18 }}>👏</span>
                <div>
                  <b style={{ color: '#00ffb2' }}>Audio Clap:</b> Clap hands near microphone for instant voice authorization.
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ fontSize: 18 }}>📷</span>
                <div>
                  <b style={{ color: '#00ffb2' }}>Camera Clap:</b> Enable webcam &amp; clap hands in view of camera.
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ fontSize: 18 }}>🖱️</span>
                <div>
                  <b style={{ color: '#ffea80' }}>Mouse Spin:</b> Click &amp; drag to rotate the 3D orb with momentum.
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ fontSize: 18 }}>🔍</span>
                <div>
                  <b style={{ color: '#ffea80' }}>Mouse Zoom:</b> Use scroll wheel to zoom into the core reactor.
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ fontSize: 18 }}>✋</span>
                <div>
                  <b style={{ color: '#00ffb2' }}>Hand Gesture:</b> Wave hand to spin orb. Pinch fingers to zoom.
                </div>
              </div>
            </div>

            {gestureError && (
              <div
                style={{
                  marginTop: 12,
                  padding: '8px 10px',
                  background: 'rgba(255, 77, 109, 0.15)',
                  border: '1px solid #ff4d6d',
                  borderRadius: 6,
                  fontSize: 11,
                  color: '#ff4d6d',
                }}
              >
                ⚠ {gestureError}
              </div>
            )}
          </div>

          {/* Clap Detection Box — Placed directly below the interactive controls box */}
          <div
            onClick={() => {
              if (!isLaunchingRef.current) handleClapDetected('CLICK')
            }}
            onMouseEnter={sounds.hover}
            style={{
              cursor: 'pointer',
              background: clapEvent
                ? 'rgba(0, 255, 178, 0.35)'
                : gestureActive || audioListening
                ? 'rgba(0, 30, 22, 0.92)'
                : 'rgba(5, 18, 14, 0.85)',
              border: `1px solid ${clapEvent ? '#00ffb2' : gestureActive ? '#00ffb2' : '#ffaa00'}`,
              borderRadius: 12,
              padding: '14px 18px',
              backdropFilter: 'blur(16px)',
              boxShadow: clapEvent
                ? '0 0 35px rgba(0, 255, 178, 0.8), inset 0 0 15px rgba(0, 255, 178, 0.4)'
                : gestureActive
                ? '0 0 22px rgba(0, 255, 178, 0.35)'
                : '0 0 20px rgba(255, 170, 0, 0.25)',
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              transition: 'all 0.25s ease',
              animation: clapEvent ? 'none' : 'core-pulse 2s ease-in-out infinite',
            }}
          >
            <span style={{ fontSize: 24 }}>{clapEvent ? '✨' : gestureActive ? '📷' : '👏'}</span>
            <div style={{ flex: 1 }}>
              <div
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: 12,
                  letterSpacing: 1.5,
                  color: clapEvent ? '#ffffff' : gestureActive || audioListening ? '#00ffb2' : '#ffc837',
                  fontWeight: 700,
                  textShadow: clapEvent
                    ? '0 0 10px #00ffb2'
                    : gestureActive || audioListening
                    ? '0 0 8px rgba(0,255,178,0.5)'
                    : '0 0 8px rgba(255,170,0,0.5)',
                }}
              >
                {clapEvent
                  ? clapEvent.message
                  : gestureActive
                  ? 'CLAP IN VIEW OF CAMERA TO INITIALIZE'
                  : 'CLAP HANDS TO INITIALIZE JARVIS OS'}
              </div>
              <div
                style={{
                  fontSize: 10,
                  color: gestureActive || audioListening ? '#00ffb2' : '#ffa040',
                  fontFamily: 'var(--font-mono)',
                  marginTop: 3,
                  lineHeight: 1.3,
                }}
              >
                {clapEvent
                  ? '● AUTHORIZATION VERIFIED // LAUNCHING...'
                  : gestureActive
                  ? '● VISION & AUDIO SENSORS ARMED — CLAP HANDS'
                  : audioListening
                  ? '● AUDIO SENSOR ARMED — CLAP OR CLICK BUTTON ABOVE TO ENABLE CAMERA'
                  : 'CLICK BUTTON ABOVE TO ENABLE CAMERA, THEN CLAP'}
              </div>
            </div>
            <span
              style={{
                width: 10,
                height: 10,
                borderRadius: '50%',
                background: gestureActive || audioListening ? '#00ffb2' : '#ffaa00',
                boxShadow: `0 0 10px ${gestureActive || audioListening ? '#00ffb2' : '#ffaa00'}`,
                animation: 'pulse-glow 1s infinite',
                flexShrink: 0,
              }}
            />
          </div>
        </div>

        {/* Right Operator Setup Card */}
        <div
          style={{
            pointerEvents: 'auto',
            background: 'rgba(5, 16, 12, 0.85)',
            border: '1px solid #ffaa00',
            borderRadius: 14,
            padding: '26px',
            width: 380,
            backdropFilter: 'blur(20px)',
            boxShadow: '0 0 35px rgba(255, 170, 0, 0.25), inset 0 0 30px rgba(255, 170, 0, 0.08)',
            animation: 'fade-in-up 0.8s ease',
          }}
        >
          <div
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 12,
              letterSpacing: 3,
              color: '#ffaa00',
              marginBottom: 4,
            }}
          >
            OPERATOR AUTHORIZATION
          </div>
          <h2
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 20,
              color: '#ffffff',
              margin: '0 0 14px 0',
              letterSpacing: 1.5,
              textShadow: '0 0 10px rgba(255, 170, 0, 0.5)',
            }}
          >
            IDENTIFY OPERATOR
          </h2>

          {/* Name Input */}
          <div style={{ marginBottom: 14 }}>
            <label
              style={{
                display: 'block',
                fontSize: 11,
                color: '#ffc837',
                fontFamily: 'var(--font-mono)',
                marginBottom: 6,
                letterSpacing: 1,
              }}
            >
              ENTER YOUR NAME / CALLSIGN:
            </label>
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <input
                type="text"
                value={userName}
                onChange={(e) => setUserName(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') handleLaunch() }}
                placeholder="e.g. Tony Stark, Boss, Ankit..."
                autoFocus
                style={{
                  width: '100%',
                  background: 'rgba(2, 8, 6, 0.9)',
                  border: '1px solid #ffaa00',
                  borderRadius: 8,
                  padding: '12px 14px',
                  color: '#ffffff',
                  fontFamily: 'var(--font-display)',
                  fontSize: 16,
                  outline: 'none',
                  boxShadow: '0 0 12px rgba(255, 170, 0, 0.2)',
                  transition: 'box-shadow 0.2s ease',
                }}
              />
              <span style={{ position: 'absolute', right: 12, color: '#00ffb2', fontSize: 12 }}>
                ● ACTIVE
              </span>
            </div>
          </div>

          {/* Live Dynamic Greeting Box */}
          <div
            style={{
              background: 'rgba(0, 255, 178, 0.06)',
              border: '1px dashed rgba(0, 255, 178, 0.4)',
              borderRadius: 8,
              padding: '12px',
              marginBottom: 16,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
              <span style={{ fontSize: 10, color: '#00ffb2', fontFamily: 'var(--font-mono)' }}>
                DYNAMIC GREETING PROTOCOL
              </span>
              <button
                type="button"
                onClick={handleTestGreeting}
                onMouseEnter={sounds.hover}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#ffea80',
                  cursor: 'pointer',
                  fontSize: 11,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4,
                  padding: 0,
                  textDecoration: 'underline',
                }}
              >
                🔊 {isTestingVoice ? 'Speaking...' : 'Test Voice'}
              </button>
            </div>
            <div
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: 15,
                color: '#ffffff',
                textShadow: '0 0 8px rgba(0, 255, 178, 0.6)',
              }}
            >
              "{displayGreeting}"
            </div>
            <div style={{ fontSize: 11, color: '#7ab8a3', marginTop: 4 }}>
              JARVIS will recognize and greet you with this designation throughout all interactions.
            </div>
          </div>

          {/* Initialize Button */}
          <button
            onClick={handleLaunch}
            onMouseEnter={sounds.hover}
            style={{
              width: '100%',
              background: 'linear-gradient(90deg, #ff9900 0%, #ffc837 50%, #ffaa00 100%)',
              border: 'none',
              borderRadius: 8,
              padding: '14px 20px',
              fontFamily: 'var(--font-display)',
              fontSize: 14,
              fontWeight: 700,
              letterSpacing: 2,
              color: '#001a10',
              cursor: 'pointer',
              boxShadow: '0 0 24px rgba(255, 170, 0, 0.5)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              transition: 'transform 0.15s ease, box-shadow 0.15s ease',
            }}
          >
            INITIALIZE JARVIS OS ➔
          </button>
        </div>
      </div>

      {/* 4. Bottom Telemetry Bar */}
      <div
        style={{
          position: 'relative',
          zIndex: 10,
          padding: '12px 30px',
          display: 'flex',
          justifyContent: 'space-between',
          fontSize: 11,
          fontFamily: 'var(--font-mono)',
          color: 'rgba(255, 200, 55, 0.7)',
          borderTop: '1px solid rgba(255, 170, 0, 0.15)',
          background: 'linear-gradient(0deg, rgba(3,10,7,0.7) 0%, transparent 100%)',
        }}
      >
        <div style={{ display: 'flex', gap: 16 }}>
          <span style={{ color: audioListening ? '#00ffb2' : audioError ? '#ff4d6d' : 'rgba(255,200,55,0.7)' }}>
            AUDIO CLAP: {audioListening ? '🟢 LISTENING' : audioError ? '⚠ MIC ERROR' : 'STANDBY'}
          </span>
          <span style={{ color: 'rgba(255, 170, 0, 0.4)' }}>|</span>
          <span style={{ color: gestureActive ? '#00ffb2' : 'rgba(255,200,55,0.7)' }}>
            VISION CLAP: {clapSensorStatus}
          </span>
        </div>
        <div>PRESS ENTER, CLAP HANDS, OR CLICK INITIALIZE</div>
        <div>VER 4.2.0 // MARK VII</div>
      </div>

      {/* 5. Gesture Optics HUD */}
      <GestureHUD
        active={gestureActive}
        loading={gestureLoading}
        error={gestureError}
        trackingState={trackingState}
        videoElement={videoElement}
        landmarksRef={landmarksRef}
        onToggle={() => setGestureEnabled((g) => !g)}
        onClose={() => setGestureEnabled(false)}
      />
    </div>
  )
}
