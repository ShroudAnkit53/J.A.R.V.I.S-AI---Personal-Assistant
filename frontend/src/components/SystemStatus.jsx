import StatBar from './StatBar.jsx'

export default function SystemStatus({ stats }) {
  const battery = stats?.battery
  const batteryColor = !battery
    ? 'var(--accent)'
    : battery.power_plugged
      ? 'var(--accent)'
      : battery.percent <= 15
        ? 'var(--warn)'
        : battery.percent <= 30
          ? '#ffd166'
          : 'var(--accent)'

  const batteryLabel = battery
    ? `BATTERY ${battery.power_plugged ? '⚡' : ''}`
    : 'POWER (AC)'

  const batteryValue = battery ? battery.percent : 100

  return (
    <div className="panel" style={{ padding: '0 0 12px' }}>
      <div className="panel-title">System Status</div>
      <div style={{ padding: '4px 14px' }}>
        <StatBar label="CPU" value={stats?.cpu_percent} />
        <StatBar label="RAM" value={stats?.ram_percent} color="var(--accent-cyan)" />
        <StatBar label="DISK" value={stats?.disk_percent} />
        <StatBar
          label={batteryLabel}
          value={batteryValue}
          color={batteryColor}
        />
        <StatBar label="NET SENT" value={Math.min(100, (stats?.net_sent_mb || 0) / 10)} unit=" %" color="var(--accent-cyan)" />
      </div>
    </div>
  )
}
