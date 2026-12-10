export default function TaskQueue({ running, completed, failed }) {
  const items = [
    { label: 'Running', value: running, color: 'var(--accent-cyan)' },
    { label: 'Scheduled', value: 0, color: 'var(--text-dim)' },
    { label: 'Completed', value: completed, color: 'var(--accent)' },
    { label: 'Failed', value: failed, color: 'var(--warn)' },
  ]
  return (
    <div className="panel" style={{ padding: '0 0 14px' }}>
      <div className="panel-title">Task Queue</div>
      <div style={{ display: 'flex', padding: '4px 14px', gap: 10 }}>
        {items.map((it) => (
          <div key={it.label} style={{ flex: 1, textAlign: 'center' }}>
            <div className="mono scanline-glow" style={{ fontSize: 20, color: it.color }}>{it.value}</div>
            <div style={{ fontSize: 9.5, color: 'var(--text-dim)', letterSpacing: 0.5 }}>{it.label.toUpperCase()}</div>
          </div>
        ))}
      </div>
    </div>
  )
}
