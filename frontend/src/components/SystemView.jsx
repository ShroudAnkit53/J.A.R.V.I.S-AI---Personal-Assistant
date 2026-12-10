import { useEffect, useState } from 'react'
import { api } from '../api.js'
import StatBar from './StatBar.jsx'

export default function SystemView() {
  const [data, setData] = useState(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    const poll = () => api.systemDetailed().then((d) => { setData(d); setError(false) }).catch(() => setError(true))
    poll()
    const t = setInterval(poll, 4000)
    return () => clearInterval(t)
  }, [])

  if (error) {
    return <Empty text="Backend unreachable — is the FastAPI server running on port 8000?" />
  }
  if (!data) {
    return <Empty text="Loading live system data…" />
  }

  const uptime = formatUptime(data.uptime_seconds)

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, height: '100%', overflowY: 'auto', paddingRight: 4 }}>
      {/* CPU cores */}
      <div className="panel" style={{ padding: '0 0 14px' }}>
        <div className="panel-title">
          <span>CPU — {data.core_count_physical} physical / {data.core_count_logical} logical cores</span>
        </div>
        <div style={{ padding: '4px 14px' }}>
          {data.per_core_cpu.map((v, i) => (
            <StatBar key={i} label={`CORE ${i}`} value={v} />
          ))}
        </div>
      </div>

      {/* Memory */}
      <div className="panel" style={{ padding: '0 0 14px' }}>
        <div className="panel-title">Memory</div>
        <div style={{ padding: '4px 14px' }}>
          <StatBar label={`RAM (${data.ram_used_gb} / ${data.ram_total_gb} GB)`} value={data.ram_percent} color="var(--accent-cyan)" />
          <StatBar label={`SWAP (${data.swap_used_gb} / ${data.swap_total_gb} GB)`} value={data.swap_percent} />
          <Row label="Available" value={`${data.ram_available_gb} GB`} />
          <Row label="Process count" value={data.process_count} />
        </div>
      </div>

      {/* Disks */}
      <div className="panel" style={{ padding: '0 0 14px' }}>
        <div className="panel-title">Disk Partitions</div>
        <div style={{ padding: '4px 14px' }}>
          {data.partitions.map((p) => (
            <StatBar key={p.mountpoint} label={`${p.mountpoint} (${p.used_gb}/${p.total_gb} GB, ${p.fstype})`} value={p.percent} />
          ))}
        </div>
      </div>

      {/* Platform info */}
      <div className="panel" style={{ padding: '0 0 14px' }}>
        <div className="panel-title">Platform</div>
        <div style={{ padding: '4px 14px' }}>
          <Row label="OS" value={data.platform} small />
          <Row label="Python" value={data.python_version} />
          <Row label="Uptime" value={uptime} />
        </div>
      </div>

      {/* Power & Battery */}
      <div className="panel" style={{ padding: '0 0 14px' }}>
        <div className="panel-title">Power & Battery</div>
        <div style={{ padding: '4px 14px' }}>
          {data.battery ? (
            <>
              <StatBar
                label={`BATTERY LEVEL ${data.battery.power_plugged ? '⚡' : ''}`}
                value={data.battery.percent}
                color={data.battery.power_plugged ? 'var(--accent)' : data.battery.percent <= 15 ? 'var(--warn)' : data.battery.percent <= 30 ? '#ffd166' : 'var(--accent-cyan)'}
              />
              <Row label="Power State" value={data.battery.power_plugged ? 'Plugged In (Charging ⚡)' : 'Discharging (Battery)'} />
              <Row label="Est. Remaining" value={data.battery.secsleft && data.battery.secsleft > 0 ? formatUptime(data.battery.secsleft) : (data.battery.power_plugged ? 'Unlimited (AC)' : 'Calculating...')} />
            </>
          ) : (
            <>
              <Row label="Power Source" value="Direct AC Power" />
              <Row label="Battery State" value="No internal battery detected" />
            </>
          )}
        </div>
      </div>

      {/* Top CPU processes */}
      <ProcessTable title="Top Processes — CPU" rows={data.top_cpu_processes} valueKey="cpu_percent" />

      {/* Top memory processes */}
      <ProcessTable title="Top Processes — Memory" rows={data.top_mem_processes} valueKey="memory_percent" />
    </div>
  )
}

function ProcessTable({ title, rows, valueKey }) {
  return (
    <div className="panel" style={{ padding: '0 0 14px' }}>
      <div className="panel-title">{title}</div>
      <div style={{ padding: '4px 14px' }}>
        {rows.map((p) => (
          <div key={p.pid} style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 0', borderBottom: '1px dashed rgba(0,255,178,0.1)', fontSize: 12 }}>
            <span style={{ color: 'var(--text)' }}>{p.name} <span style={{ color: 'var(--text-dim)' }}>#{p.pid}</span></span>
            <span className="mono" style={{ color: 'var(--accent)' }}>{p[valueKey]}%</span>
          </div>
        ))}
      </div>
    </div>
  )
}

function Row({ label, value, small }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 0', borderBottom: '1px dashed rgba(0,255,178,0.1)', fontSize: small ? 10.5 : 12 }}>
      <span style={{ color: 'var(--text-dim)' }}>{label}</span>
      <span className="mono" style={{ color: 'var(--text)', textAlign: 'right' }}>{value}</span>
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

function formatUptime(seconds) {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  return `${h}h ${m}m`
}
