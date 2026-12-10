import TerminalPanel from './TerminalPanel.jsx'
import CommandBar from './CommandBar.jsx'
import LiveFeed from './LiveFeed.jsx'

export default function TerminalView({ termLines, feed, onSubmit, onMic, listening, interimText, micSupported }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 14, height: '100%', minHeight: 0 }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, minHeight: 0 }}>
        <div style={{ flex: 1, minHeight: 0, display: 'flex' }}>
          <TerminalPanel lines={termLines} />
        </div>
        <CommandBar
          onSubmit={onSubmit}
          onMic={onMic}
          listening={listening}
          interimText={interimText}
          micSupported={micSupported}
        />
      </div>
      <div style={{ minHeight: 0, display: 'flex' }}>
        <LiveFeed entries={feed} />
      </div>
    </div>
  )
}
