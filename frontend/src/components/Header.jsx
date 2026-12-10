import { useEffect, useState } from 'react'

const NAV = ['Home', 'System', 'Network', 'Database', 'Terminal']

export default function Header({ online, active = 'Home', onNavigate, userName = 'Sir', onOpenIntro }) {
  const [now, setNow] = useState(new Date())

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(t)
  }, [])

  const time = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true })
  const date = now.toLocaleDateString('en-US', { day: '2-digit', month: 'short', year: 'numeric' })

  return (
    <header style={{
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      padding: '10px 20px', borderBottom: '1px solid var(--border)',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <div style={{
          width: 34, height: 34, borderRadius: '50%',
          border: '2px solid var(--accent)', display: 'flex', alignItems: 'center',
          justifyContent: 'center', fontFamily: 'var(--font-display)', color: 'var(--accent)',
          fontSize: 12, animation: 'spin-slow 8s linear infinite',
        }}>J</div>
        <div>
          <div className="scanline-glow" style={{ fontFamily: 'var(--font-display)', fontSize: 15, letterSpacing: 3, color: 'var(--accent)' }}>JARVIS OS</div>
          <div style={{ fontSize: 10, color: online ? 'var(--accent)' : 'var(--warn)', letterSpacing: 1 }}>
            ● {online ? 'ONLINE' : 'OFFLINE'}
          </div>
        </div>
      </div>

      <nav style={{ display: 'flex', gap: 24, alignItems: 'center' }}>
        {NAV.map((item) => (
          <span
            key={item}
            onClick={() => onNavigate?.(item)}
            style={{
              fontFamily: 'var(--font-body)', fontSize: 13, letterSpacing: 1.5,
              color: item === active ? 'var(--accent)' : 'var(--text-dim)', cursor: 'pointer',
              borderBottom: item === active ? '2px solid var(--accent)' : '2px solid transparent',
              paddingBottom: 4, transition: 'color 0.2s ease, border-color 0.2s ease',
            }}
          >{item.toUpperCase()}</span>
        ))}

        <button
          onClick={onOpenIntro}
          title="Open 3D Neural Orb Core & Gesture Control"
          style={{
            background: 'rgba(255, 170, 0, 0.12)',
            border: '1px solid rgba(255, 170, 0, 0.45)',
            borderRadius: 16,
            padding: '4px 12px',
            color: '#ffc837',
            fontFamily: 'var(--font-display)',
            fontSize: 11,
            letterSpacing: 1,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            transition: 'all 0.2s ease',
          }}
        >
          <span style={{ fontSize: 12, animation: 'spin-slow 6s linear infinite' }}>⚛</span>
          3D ORB CORE
        </button>
      </nav>

      <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        <button
          onClick={onOpenIntro}
          title="Click to recalibrate operator profile or open 3D Orb"
          style={{
            background: 'rgba(0, 255, 178, 0.08)',
            border: '1px solid var(--border)',
            borderRadius: 6,
            padding: '4px 10px',
            color: 'var(--accent)',
            fontFamily: 'var(--font-mono)',
            fontSize: 11,
            cursor: 'pointer',
            letterSpacing: 1,
            textAlign: 'left',
          }}
        >
          <div style={{ fontSize: 9, color: 'var(--text-dim)' }}>OPERATOR</div>
          <div style={{ fontWeight: 600 }}>{userName.toUpperCase()}</div>
        </button>

        <div style={{ textAlign: 'right' }}>
          <div className="mono scanline-glow" style={{ fontSize: 16, color: 'var(--accent)' }}>{time}</div>
          <div style={{ fontSize: 10, color: 'var(--text-dim)' }}>{date}</div>
        </div>
      </div>
    </header>
  )
}
