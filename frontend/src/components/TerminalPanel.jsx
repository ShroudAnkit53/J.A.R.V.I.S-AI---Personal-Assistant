export default function TerminalPanel({ lines }) {
  return (
    <div className="panel" style={{ padding: '0 0 8px', flex: 1, minHeight: 140, display: 'flex', flexDirection: 'column' }}>
      <div className="panel-title">
        <span>Terminal</span>
        <span style={{ color: 'var(--accent)' }}>●</span>
      </div>
      <div className="mono" style={{ padding: '4px 14px', overflowY: 'auto', flex: 1, fontSize: 11 }}>
        {lines.map((l, i) => (
          <div key={i} style={{ color: l.level === 'err' ? 'var(--warn)' : 'var(--text-dim)', marginBottom: 3 }}>
            <span style={{ color: 'var(--accent)' }}>[{l.time}]</span> {l.text}
            {l.level === 'ok' && <span style={{ color: 'var(--accent)' }}> [OK]</span>}
          </div>
        ))}
        <div style={{ color: 'var(--accent)' }}>jarvis@os:~$ <span style={{ animation: 'pulse-glow 1s infinite' }}>▋</span></div>
      </div>
    </div>
  )
}
