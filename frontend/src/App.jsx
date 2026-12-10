import { useCallback, useEffect, useRef, useState } from 'react'
import Header from './components/Header.jsx'
import SystemStatus from './components/SystemStatus.jsx'
import AIStatus from './components/AIStatus.jsx'
import LiveFeed from './components/LiveFeed.jsx'
import WeatherPanel from './components/WeatherPanel.jsx'
import TaskQueue from './components/TaskQueue.jsx'
import QuickActions from './components/QuickActions.jsx'
import Shortcuts from './components/Shortcuts.jsx'
import TerminalPanel from './components/TerminalPanel.jsx'
import CoreVisual from './components/CoreVisual.jsx'
import CommandBar from './components/CommandBar.jsx'
import StatusBar from './components/StatusBar.jsx'
import SystemView from './components/SystemView.jsx'
import NetworkView from './components/NetworkView.jsx'
import DatabaseView from './components/DatabaseView.jsx'
import TerminalView from './components/TerminalView.jsx'
import IntroGateway from './components/IntroGateway.jsx'
import { api } from './api.js'
import { useSpeechRecognition } from './hooks/useSpeechRecognition.js'
import { useSpeechSynthesis } from './hooks/useSpeechSynthesis.js'

const timeStr = () => new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })

function getPersonalGreeting(name = 'Sir') {
  const h = new Date().getHours()
  const part = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'
  const user = name.trim() || 'Sir'
  return `${part}, ${user}!`
}

export default function App() {
  const [showIntro, setShowIntro] = useState(true)
  const [userName, setUserName] = useState(() => localStorage.getItem('jarvis_user_name') || 'Sir')
  const [view, setView] = useState('Home')
  const [online, setOnline] = useState(false)
  const [stats, setStats] = useState(null)
  const [weather, setWeather] = useState(null)
  const [location, setLocation] = useState('Locating…')
  const [coreState, setCoreState] = useState('idle') // idle | listening | thinking | speaking
  const [feed, setFeed] = useState([])
  const [termLines, setTermLines] = useState([{ time: timeStr(), text: 'JARVIS OS booted. All systems operational.', level: 'ok' }])
  const [tasks, setTasks] = useState({ running: 0, completed: 0, failed: 0 })
  const [muted, setMuted] = useState(false)
  const [highlight, setHighlight] = useState(null) // 'system' | 'terminal' | null
  const { speak } = useSpeechSynthesis()

  const log = useCallback((text, level = 'info') => {
    setTermLines((prev) => [...prev.slice(-40), { time: timeStr(), text, level }])
  }, [])

  const pushFeed = useCallback((text) => {
    setFeed((prev) => [{ text, time: timeStr() }, ...prev].slice(0, 12))
  }, [])

  const flashPanel = useCallback((id) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    setHighlight(id)
    setTimeout(() => setHighlight((cur) => (cur === id ? null : cur)), 1500)
  }, [])

  // Callback when user confirms entrance on the 3D Orb Intro Gateway
  const handleEnterFromIntro = useCallback((name) => {
    const cleanName = name?.trim() || 'Sir'
    setUserName(cleanName)
    setShowIntro(false)
    log(`Operator authenticated as ${cleanName}. Neural Core initialized.`, 'ok')
    const welcomeMsg = `${getPersonalGreeting(cleanName)} JARVIS core systems online and ready.`
    pushFeed(`JARVIS: ${welcomeMsg}`)
    if (!muted) {
      setTimeout(() => speak(welcomeMsg), 300)
    }
  }, [log, pushFeed, muted, speak])

  // --- health check ---
  useEffect(() => {
    api.health().then(() => setOnline(true)).catch(() => setOnline(false))
    const t = setInterval(() => {
      api.health().then(() => setOnline(true)).catch(() => setOnline(false))
    }, 15000)
    return () => clearInterval(t)
  }, [])

  // --- stats polling ---
  useEffect(() => {
    const poll = () => api.stats().then(setStats).catch(() => {})
    poll()
    const t = setInterval(poll, 3000)
    return () => clearInterval(t)
  }, [])

  // --- geolocation + weather ---
  useEffect(() => {
    if (!navigator.geolocation) {
      setLocation('Geolocation unsupported')
      return
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords
        try {
          const [loc, w] = await Promise.all([
            api.location(latitude, longitude),
            api.weather(latitude, longitude),
          ])
          setLocation(loc.city ? `${loc.city}, ${loc.country}` : 'Unknown location')
          setWeather(w)
          log(`Location resolved: ${loc.city || 'unknown'}, ${loc.country || ''}`, 'ok')
        } catch {
          log('Failed to fetch weather/location.', 'err')
        }
      },
      () => {
        setLocation('Location permission denied')
        log('Geolocation permission denied by user.', 'err')
      }
    )
  }, [log])

  // --- execute actions returned by backend ---
  const executeActions = useCallback((actions) => {
    for (const action of actions) {
      if (action.type === 'open_url') {
        window.open(action.url, '_blank')
        log(`Opened URL: ${action.url}`, 'ok')
      } else if (action.type === 'os_task') {
        log(action.detail?.message || 'OS task executed.', action.detail?.ok ? 'ok' : 'err')
      } else if (action.type === 'person_info' && action.data?.thumbnail) {
        log(`Fetched profile: ${action.data.title}`, 'ok')
      }
    }
  }, [log])

  // --- main pipeline: send utterance to backend with user_name, speak+act on the result ---
  const handleUtterance = useCallback(async (text) => {
    pushFeed(`You: ${text}`)
    log(`> ${text}`)
    setCoreState('thinking')
    setTasks((t) => ({ ...t, running: t.running + 1 }))
    try {
      const result = await api.command(text, userName)
      executeActions(result.actions)
      pushFeed(`JARVIS: ${result.speak}`)
      setCoreState('speaking')
      if (!muted) speak(result.speak)
      setTasks((t) => ({ ...t, running: Math.max(0, t.running - 1), completed: t.completed + 1 }))
    } catch (e) {
      log('Backend unreachable. Is the FastAPI server running?', 'err')
      pushFeed('JARVIS: I cannot reach my backend right now.')
      setTasks((t) => ({ ...t, running: Math.max(0, t.running - 1), failed: t.failed + 1 }))
    } finally {
      setTimeout(() => setCoreState('idle'), 1200)
    }
  }, [executeActions, log, pushFeed, speak, muted, userName])

  const onSpeechResult = useCallback((transcript) => {
    handleUtterance(transcript)
  }, [handleUtterance])

  const { listening, supported: micSupported, interimText, start, stop } = useSpeechRecognition({ onResult: onSpeechResult })

  const onMic = () => {
    if (listening) { stop(); setCoreState('idle') }
    else { start(); setCoreState('listening') }
  }

  // --- System Shortcuts ---
  const onShortcut = useCallback(async (label) => {
    if (label === 'Terminal') {
      flashPanel('panel-terminal')
      log('Attempting to open a system terminal…')
      try {
        const result = await api.openTerminal()
        log(result.message, result.ok ? 'ok' : 'err')
      } catch {
        log('Backend unreachable — could not attempt to open a terminal.', 'err')
      }
      return
    }

    if (label === 'Database') {
      flashPanel('panel-system')
      log(`System status: CPU ${Math.round(stats?.cpu_percent ?? 0)}%, RAM ${Math.round(stats?.ram_percent ?? 0)}%, disk ${Math.round(stats?.disk_percent ?? 0)}%.`, 'ok')
      return
    }

    if (label === 'Network') {
      flashPanel('panel-system')
      try {
        const result = await api.network()
        log(result.message, 'ok')
      } catch {
        log('Backend unreachable — could not fetch network stats.', 'err')
      }
      return
    }

    if (label === 'Automation') {
      log('Running diagnostics…')
      try {
        const result = await api.diagnostics()
        log(result.message, 'ok')
        pushFeed(`JARVIS: ${result.message}`)
        if (!muted) speak(result.message)
      } catch {
        log('Backend unreachable — could not run diagnostics.', 'err')
      }
      return
    }

    if (label === 'Settings') {
      log('Opening system settings…')
      try {
        const result = await api.openSettings()
        log(result.message, result.ok ? 'ok' : 'err')
      } catch {
        log('Backend unreachable — could not open system settings.', 'err')
      }
      return
    }

    log(`${label} isn't wired to an action yet.`, 'err')
  }, [flashPanel, log, pushFeed, speak, stats, muted])

  const panelHighlightStyle = (id) => (
    highlight === id ? { boxShadow: '0 0 0 2px var(--accent), 0 0 16px var(--accent)', borderRadius: 6 } : undefined
  )

  // Render 3D Golden Orb Intro Screen before main page
  if (showIntro) {
    return <IntroGateway initialName={userName} onEnter={handleEnterFromIntro} />
  }

  return (
    <div style={{ height: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Header
        online={online}
        active={view}
        onNavigate={setView}
        userName={userName}
        onOpenIntro={() => setShowIntro(true)}
      />

      <div style={{ flex: 1, padding: 14, minHeight: 0 }}>
        {view === 'Home' && (
          <div style={{ height: '100%', display: 'grid', gridTemplateColumns: '270px 1fr 300px', gap: 14, minHeight: 0 }}>
            {/* LEFT COLUMN */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, minHeight: 0, overflowY: 'auto', paddingRight: 2 }}>
              <div id="panel-system" style={{ ...panelHighlightStyle('panel-system'), transition: 'box-shadow 0.3s ease' }}>
                <SystemStatus stats={stats} />
              </div>
              <AIStatus mode={coreState.toUpperCase()} />
              <LiveFeed entries={feed} />
            </div>

            {/* CENTER COLUMN */}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', minHeight: 0, overflowY: 'auto' }}>
              <div style={{ textAlign: 'center', marginBottom: 4 }}>
                <div className="scanline-glow" style={{ fontFamily: 'var(--font-display)', fontSize: 20, color: 'var(--accent)' }}>
                  {getPersonalGreeting(userName)}
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-dim)' }}>How can I assist you today?</div>
              </div>

              <CoreVisual state={coreState} stats={stats} />

              <div style={{ marginTop: 'auto', width: '100%' }}>
                <CommandBar
                  onSubmit={handleUtterance}
                  onMic={onMic}
                  listening={listening}
                  interimText={interimText}
                  micSupported={micSupported}
                />
              </div>
            </div>

            {/* RIGHT COLUMN */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, minHeight: 0, overflowY: 'auto', paddingRight: 2 }}>
              <WeatherPanel weather={weather} location={location} />
              <TaskQueue running={tasks.running} completed={tasks.completed} failed={tasks.failed} />
              <QuickActions onAction={(label) => handleUtterance(label)} />
              <Shortcuts onSelect={onShortcut} />
              <div id="panel-terminal" style={{ ...panelHighlightStyle('panel-terminal'), transition: 'box-shadow 0.3s ease', flex: 1, minHeight: 0, display: 'flex' }}>
                <TerminalPanel lines={termLines} />
              </div>
            </div>
          </div>
        )}

        {view === 'System' && <SystemView />}
        {view === 'Network' && <NetworkView />}
        {view === 'Database' && <DatabaseView />}
        {view === 'Terminal' && (
          <TerminalView
            termLines={termLines}
            feed={feed}
            onSubmit={handleUtterance}
            onMic={onMic}
            listening={listening}
            interimText={interimText}
            micSupported={micSupported}
          />
        )}
      </div>

      <StatusBar stats={stats} />
    </div>
  )
}
