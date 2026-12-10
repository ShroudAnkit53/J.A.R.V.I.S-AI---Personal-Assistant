export default function StatBar({ label, value, unit = '%', color = 'var(--accent)' }) {
  const pct = Math.max(0, Math.min(100, value ?? 0))
  return (
    <div style={{ marginBottom: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 3 }}>
        <span style={{ color: 'var(--text-dim)', letterSpacing: 1 }}>{label}</span>
        <span className="mono" style={{ color }}>{value != null ? Math.round(value) : '--'}{unit}</span>
      </div>
      <div style={{ height: 5, background: 'rgba(0,255,178,0.08)', borderRadius: 3, overflow: 'hidden' }}>
        <div style={{
          width: `${pct}%`, height: '100%', background: color,
          boxShadow: `0 0 6px ${color}`, transition: 'width 0.6s ease',
        }} />
      </div>
    </div>
  )
}
