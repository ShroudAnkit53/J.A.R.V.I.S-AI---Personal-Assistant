import { useEffect, useState } from 'react'
import { api } from '../api.js'

export default function NetworkView() {
  const [data, setData] = useState(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    const poll = () => api.networkDetailed().then((d) => { setData(d); setError(false) }).catch(() => setError(true))
    poll()
    const t = setInterval(poll, 4000)
    return () => clearInterval(t)
  }, [])

  if (error) return <Empty text="Backend unreachable — is the FastAPI server running on port 8000?" />
  if (!data) return <Empty text="Loading live network data…" />

  const latencyColor = data.latency_ms == null ? 'var(--warn)' : data.latency_ms < 80 ? 'var(--accent)' : data.latency_ms < 200 ? '#ffd23f' : 'var(--warn)'

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14, height: '100%', overflowY: 'auto', paddingRight: 4 }}>
      {/* summary row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14 }}>
        <SummaryCard label="Latency" value={data.latency_ms != null ? `${data.latency_ms} ms` : 'Unreachable'} color={latencyColor} />
        <SummaryCard label="Active Connections" value={data.connections_count ?? '—'} color="var(--accent-cyan)" />
        <SummaryCard label="Interfaces" value={data.interfaces.length} color="var(--accent)" />
      </div>

      {/* interfaces table */}
      <div className="panel" style={{ padding: '0 0 14px', flex: 1 }}>
        <div className="panel-title">Network Interfaces</div>
        <div style={{ padding: '4px 14px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.6fr 1fr 0.8fr 0.8fr', gap: 8, fontSize: 10, color: 'var(--text-dim)', padding: '6px 0', borderBottom: '1px solid rgba(0,255,178,0.15)', letterSpacing: 1 }}>
            <span>INTERFACE</span><span>STATUS</span><span>IP ADDRESS</span><span>SENT</span><span>RECEIVED</span>
          </div>
          {data.interfaces.map((iface) => (
            <div key={iface.name} style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.6fr 1fr 0.8fr 0.8fr', gap: 8, fontSize: 12, padding: '8px 0', borderBottom: '1px dashed rgba(0,255,178,0.1)', alignItems: 'center' }}>
              <span className="mono" style={{ color: 'var(--text)' }}>{iface.name}</span>
              <span style={{ color: iface.is_up ? 'var(--accent)' : 'var(--text-dim)' }}>{iface.is_up ? '● UP' : '○ down'}</span>
              <span className="mono" style={{ color: 'var(--text-dim)' }}>{iface.ip || '—'}</span>
              <span className="mono" style={{ color: 'var(--accent-cyan)' }}>{iface.sent_mb} MB</span>
              <span className="mono" style={{ color: 'var(--accent-cyan)' }}>{iface.recv_mb} MB</span>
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
