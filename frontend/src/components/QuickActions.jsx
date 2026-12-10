const ACTIONS = [
  { icon: '🎙️', label: 'Voice Mode' },
  { icon: '👁️', label: 'Stealth Mode' },
  { icon: '📷', label: 'Camera Vision' },
  { icon: '📁', label: 'File Analyzer' },
  { icon: '🤖', label: 'AI Trainer' },
]

export default function QuickActions({ onAction }) {
  return (
    <div className="panel" style={{ padding: '0 0 14px' }}>
      <div className="panel-title">Quick Actions</div>
      <div style={{ display: 'flex', gap: 8, padding: '4px 14px', flexWrap: 'wrap' }}>
        {ACTIONS.map((a) => (
          <button key={a.label} onClick={() => onAction?.(a.label)} style={btnStyle}>
            <span style={{ fontSize: 16 }}>{a.icon}</span>
            <span style={{ fontSize: 8.5, color: 'var(--text-dim)', marginTop: 3 }}>{a.label}</span>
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
