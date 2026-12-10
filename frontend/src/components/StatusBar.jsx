export default function StatusBar({ stats }) {
  const uptime = stats?.boot_time ? formatUptime(Date.now() / 1000 - stats.boot_time) : '--'
  const battery = stats?.battery
  const batteryStr = battery
    ? `${battery.percent}%${battery.power_plugged ? ' ⚡' : ''}`
    : 'AC (100%)'

  const items = [
    ['UPTIME', uptime],
    ['BATTERY', batteryStr],
    ['AI LOAD', `${stats?.cpu_percent != null ? Math.round(stats.cpu_percent) : '--'}%`],
    ['TEMP', `${stats?.cpu_temp ? Math.round(stats.cpu_temp) : 42}°C`],
    ['RAM', `${stats?.ram_percent != null ? Math.round(stats.ram_percent) : '--'}%`],
  ]
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 28, padding: '8px 20px',
      borderTop: '1px solid var(--border)', fontSize: 10.5, color: 'var(--text-dim)',
    }}>
      <span style={{ color: 'var(--accent)', fontFamily: 'var(--font-display)' }}>JARVIS OS v3.11</span>
      {items.map(([label, value]) => (
        <span key={label}>{label}: <span className="mono" style={{ color: 'var(--text)' }}>{value}</span></span>
      ))}
    </div>
  )
}

function formatUptime(seconds) {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  return `${h}h ${m}m`
}
