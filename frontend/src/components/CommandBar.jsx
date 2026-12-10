import { useState } from 'react'

export default function CommandBar({ onSubmit, listening, onMic, interimText, micSupported }) {
  const [text, setText] = useState('')

  const submit = (e) => {
    e.preventDefault()
    if (!text.trim()) return
    onSubmit(text.trim())
    setText('')
  }

  return (
    <div>
      <form onSubmit={submit} className="panel" style={{
        display: 'flex', alignItems: 'center', gap: 10, padding: '10px 16px',
        borderRadius: 30, maxWidth: 620, margin: '0 auto',
      }}>
        <input
          value={listening ? interimText : text}
          onChange={(e) => setText(e.target.value)}
          placeholder="What shall we build today?"
          readOnly={listening}
          style={{
            flex: 1, background: 'transparent', border: 'none', outline: 'none',
            color: 'var(--text)', fontFamily: 'var(--font-body)', fontSize: 14,
          }}
        />
        <button
          type="button"
          onClick={onMic}
          disabled={!micSupported}
          title={micSupported ? (listening ? 'Stop listening' : 'Voice input') : 'Speech recognition not supported in this browser'}
          style={{
            width: 40,
            height: 40,
            borderRadius: '50%',
            border: 'none',
            cursor: micSupported ? 'pointer' : 'not-allowed',
            background: listening ? 'var(--warn)' : 'var(--accent)',
            color: listening ? '#ffffff' : '#002419',
            boxShadow: `0 0 16px ${listening ? 'var(--warn)' : 'var(--accent)'}`,
            animation: listening ? 'core-pulse 1.2s ease-in-out infinite' : 'none',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            transition: 'transform 0.15s ease, box-shadow 0.15s ease',
            padding: 0,
          }}
        >
          {listening ? (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
              <rect x="5" y="5" width="14" height="14" rx="2.5" />
            </svg>
          ) : (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="9" y="2" width="6" height="12" rx="3" fill="currentColor" />
              <path d="M5 10a7 7 0 0 0 14 0" />
              <line x1="12" y1="17" x2="12" y2="21" />
              <line x1="8" y1="21" x2="16" y2="21" />
            </svg>
          )}
        </button>
        <button type="submit" style={{
          background: 'none', border: '1px solid var(--border)', color: 'var(--accent)',
          borderRadius: 20, padding: '8px 16px', fontSize: 12, cursor: 'pointer',
        }}>Send</button>
      </form>

      <div style={{ display: 'flex', justifyContent: 'center', gap: 10, marginTop: 10, flexWrap: 'wrap' }}>
        {['Analyze database', 'Run diagnostics', 'Open terminal', 'Search the web'].map((s) => (
          <button key={s} onClick={() => onSubmit(s)} style={{
            background: 'rgba(0,255,178,0.06)', border: '1px solid var(--border)', color: 'var(--text-dim)',
            borderRadius: 16, padding: '6px 12px', fontSize: 11, cursor: 'pointer',
          }}>{s}</button>
        ))}
      </div>
    </div>
  )
}
