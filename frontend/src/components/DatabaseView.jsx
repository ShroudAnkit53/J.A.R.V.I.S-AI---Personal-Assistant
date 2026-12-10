import { useCallback, useEffect, useState } from 'react'
import { api } from '../api.js'

export default function DatabaseView() {
  const [data, setData] = useState(null)
  const [error, setError] = useState(false)

  const load = useCallback(() => {
    api.history(100).then((d) => { setData(d); setError(false) }).catch(() => setError(true))
  }, [])

  useEffect(() => { load() }, [load])

  if (error) return <Empty text="Backend unreachable — is the FastAPI server running on port 8000?" />
  if (!data) return <Empty text="Loading command history…" />

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14, height: '100%', overflowY: 'auto', paddingRight: 4 }}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
        <SummaryCard label="Total Commands" value={data.stats.total_commands} color="var(--accent)" />
        <SummaryCard label="Today" value={data.stats.commands_today} color="var(--accent-cyan)" />
      </div>

      <div className="panel" style={{ padding: '0 0 14px', flex: 1 }}>
        <div className="panel-title">
          <span>Command History</span>
          <span onClick={load} style={{ cursor: 'pointer', color: 'var(--accent-cyan)', fontSize: 10 }}>⟳ REFRESH</span>
        </div>
        <div style={{ padding: '4px 14px' }}>
          {data.items.length === 0 && (
            <div style={{ color: 'var(--text-dim)', fontSize: 12, padding: '10px 0' }}>
              No commands logged yet — try the mic or command bar on the Home screen.
            </div>
          )}
          {data.items.map((item) => (
            <div key={item.id} style={{ padding: '10px 0', borderBottom: '1px dashed rgba(0,255,178,0.1)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: 'var(--text-dim)', marginBottom: 4 }}>
                <span>{new Date(item.timestamp).toLocaleString()}</span>
                <span>{item.action_types.map((t) => (
                  <span key={t} className="mono" style={{
                    marginLeft: 6, padding: '1px 6px', borderRadius: 8,
                    border: '1px solid var(--border)', color: 'var(--accent)',
                  }}>{t}</span>
                ))}</span>
              </div>
              <div style={{ fontSize: 13, color: 'var(--text)' }}>You: {item.input}</div>
              <div style={{ fontSize: 12, color: 'var(--text-dim)' }}>JARVIS: {item.output}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function SummaryCard({ label, value, color }) {
  return (
    <div className="panel" style={{ padding: '14px', textAlign: 'center' }}>
      <div style={{ fontSize: 10, color: 'var(--text-dim)', letterSpacing: 1, marginBottom: 6 }}>{label.toUpperCase()}</div>
      <div className="mono scanline-glow" style={{ fontSize: 22, color }}>{value}</div>
    </div>
  )
}

function Empty({ text }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-dim)', fontSize: 13 }}>
      {text}
    </div>
  )
}
