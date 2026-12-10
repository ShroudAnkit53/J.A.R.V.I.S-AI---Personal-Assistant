const ICONS = {
  0: '☀️', 1: '🌤️', 2: '⛅', 3: '☁️', 45: '🌫️', 48: '🌫️',
  51: '🌦️', 53: '🌦️', 55: '🌧️', 61: '🌧️', 63: '🌧️', 65: '🌧️',
  71: '🌨️', 73: '🌨️', 75: '❄️', 80: '🌦️', 81: '🌧️', 82: '⛈️',
  95: '⛈️', 96: '⛈️', 99: '⛈️',
}

export default function WeatherPanel({ weather, location }) {
  if (!weather) {
    return (
      <div className="panel" style={{ padding: '0 0 14px' }}>
        <div className="panel-title">Weather Report</div>
        <div style={{ padding: '10px 14px', fontSize: 12, color: 'var(--text-dim)' }}>
          Fetching location & weather…
        </div>
      </div>
    )
  }

  return (
    <div className="panel" style={{ padding: '0 0 10px' }}>
      <div className="panel-title">
        <span>Weather Report</span>
        <span style={{ color: 'var(--text-dim)', fontWeight: 400, fontSize: 10, marginLeft: 10 }}>{location}</span>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '4px 14px' }}>
        <div style={{ fontSize: 34 }}>{ICONS[weather.code] ?? '🌡️'}</div>
        <div>
          <div className="scanline-glow" style={{ fontFamily: 'var(--font-display)', fontSize: 26, color: 'var(--accent)' }}>
            {Math.round(weather.temperature)}°C
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-dim)' }}>{weather.condition}</div>
        </div>
        <div style={{ marginLeft: 'auto', fontSize: 10.5, color: 'var(--text-dim)', lineHeight: 1.8 }}>
          <div>Feels like {Math.round(weather.feels_like)}°</div>
          <div>Humidity {weather.humidity}%</div>
          <div>Wind {Math.round(weather.wind_speed)} km/h</div>
        </div>
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 14px 2px', borderTop: '1px solid rgba(0,255,178,0.1)', marginTop: 8 }}>
        {(weather.forecast || []).slice(1, 6).map((d) => (
          <div key={d.date} style={{ textAlign: 'center', fontSize: 10, color: 'var(--text-dim)' }}>
            <div>{new Date(d.date).toLocaleDateString('en-US', { weekday: 'short' })}</div>
            <div style={{ fontSize: 16, margin: '2px 0' }}>{ICONS[d.code] ?? '🌡️'}</div>
            <div className="mono" style={{ color: 'var(--text)' }}>{Math.round(d.max)}°/{Math.round(d.min)}°</div>
          </div>
        ))}
      </div>
    </div>
  )
}
