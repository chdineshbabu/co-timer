'use client';

interface PeerStatusProps {
  peerCount:   number;
  isConnected: boolean;
}

export function PeerStatus({ peerCount, isConnected }: PeerStatusProps) {
  if (!isConnected) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.8rem', color: 'var(--text-muted)' }}>
        <div className="spin-slow" style={{ width: 12, height: 12, border: '2px solid var(--border)', borderTopColor: 'var(--accent-violet)', borderRadius: '50%' }} />
        Connecting…
      </div>
    );
  }

  const bothConnected = peerCount >= 2;

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.82rem' }}>
      <div style={{ display: 'flex', gap: 5 }}>
        {/* Self dot - always online */}
        <div className="dot-online" title="You" />
        {/* Friend dot */}
        {bothConnected
          ? <div className="dot-online" title="Friend" />
          : <div className="dot-waiting" title="Waiting for friend" />
        }
      </div>
      <span style={{ color: bothConnected ? 'var(--accent-green)' : 'var(--accent-amber)' }}>
        {bothConnected ? 'Both connected' : 'Waiting for friend…'}
      </span>
    </div>
  );
}
