export default function LiveFeed({ entries }) {
  return (
    <div className="panel" style={{ padding: '0 0 10px', flex: 1, minHeight: 150, display: 'flex', flexDirection: 'column' }}>
      <div className="panel-title">Live Feed</div>
      <div style={{ padding: '2px 14px', overflowY: 'auto', flex: 1 }}>
        {entries.length === 0 && (
          <div style={{ color: 'var(--text-dim)', fontSize: 12 }}>No activity yet. Try the mic.</div>
        )}
        {entries.map((e, i) => (
          <div key={i} style={{
            display: 'flex', justifyContent: 'space-between', gap: 8,
            fontSize: 11.5, padding: '6px 0', borderBottom: '1px solid rgba(0,255,178,0.08)',
            animation: 'fade-in-up 0.3s ease',
          }}>
            <span style={{ color: 'var(--text)' }}>{e.text}</span>
            <span className="mono" style={{ color: 'var(--text-dim)', whiteSpace: 'nowrap' }}>{e.time}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
