const SHORTCUTS = [
  { icon: '💻', label: 'Terminal' },
  { icon: '🗄️', label: 'Database' },
  { icon: '🌐', label: 'Network' },
  { icon: '⚙️', label: 'Automation' },
  { icon: '🛠️', label: 'Settings' },
]

export default function Shortcuts({ onSelect }) {
  return (
    <div className="panel" style={{ padding: '0 0 14px' }}>
      <div className="panel-title">System Shortcuts</div>
      <div style={{ display: 'flex', gap: 8, padding: '4px 14px', flexWrap: 'wrap' }}>
        {SHORTCUTS.map((s) => (
          <button key={s.label} onClick={() => onSelect?.(s.label)} style={btnStyle}>
            <span style={{ fontSize: 16 }}>{s.icon}</span>
            <span style={{ fontSize: 8.5, color: 'var(--text-dim)', marginTop: 3 }}>{s.label}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

const btnStyle = {
  flex: '1 1 30%', display: 'flex', flexDirection: 'column', alignItems: 'center',
  background: 'rgba(0,255,178,0.05)', border: '1px solid var(--border)', borderRadius: 6,
  padding: '8px 4px', cursor: 'pointer', color: 'var(--text)',
}
