export default function AIStatus({ mode }) {
  return (
    <div className="panel" style={{ padding: '0 0 14px' }}>
      <div className="panel-title">AI Core Status</div>
      <div style={{ padding: '4px 14px', fontSize: 12 }}>
        <Row label="AI Model" value="JARVIS GPT-4o" />
        <Row label="Mode" value={mode} valueColor="var(--accent)" />
        <Row label="Learning Level" value="87%" />
        <Row label="Response Loop" value="1.2s" />
      </div>
    </div>
  )
}

function Row({ label, value, valueColor = 'var(--text)' }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 0', borderBottom: '1px dashed rgba(0,255,178,0.1)' }}>
      <span style={{ color: 'var(--text-dim)' }}>{label}</span>
      <span className="mono" style={{ color: valueColor }}>{value}</span>
    </div>
  )
}
