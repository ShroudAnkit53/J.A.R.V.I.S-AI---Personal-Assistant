const BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000'

async function req(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  })
  if (!res.ok) throw new Error(`API error ${res.status}`)
  return res.json()
}

export const api = {
  health: () => req('/api/health'),
  time: () => req('/api/time'),
  stats: () => req('/api/stats'),
  weather: (lat, lon) => req(`/api/weather?lat=${lat}&lon=${lon}`),
  location: (lat, lon) => req(`/api/location?lat=${lat}&lon=${lon}`),
  person: (name) => req('/api/person', { method: 'POST', body: JSON.stringify({ name }) }),
  command: (text, userName = 'sir') => req('/api/command', { method: 'POST', body: JSON.stringify({ text, user_name: userName }) }),
  volume: (level) => req('/api/os/volume', { method: 'POST', body: JSON.stringify({ level }) }),
  lock: () => req('/api/os/lock', { method: 'POST' }),
  openTerminal: () => req('/api/os/terminal', { method: 'POST' }),
  openSettings: () => req('/api/os/settings', { method: 'POST' }),
  diagnostics: () => req('/api/os/diagnostics'),
  network: () => req('/api/os/network'),
  battery: () => req('/api/os/battery'),
  systemDetailed: () => req('/api/system/detailed'),
  networkDetailed: () => req('/api/network/detailed'),
  history: (limit = 50) => req(`/api/history?limit=${limit}`),
}
