'use client';

import { useEffect, useRef, useState } from 'react';

// ─── Video element bound to a MediaStream ─────────────────────────────────────
// Bulletproof: always assigns srcObject, retries play, and polls for track
// readyState changes so the element recovers when a remote peer does
// replaceTrack(null) → replaceTrack(newTrack).
function VideoEl({ stream, muted, style }: { stream: MediaStream; muted?: boolean; style?: React.CSSProperties }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [, forceRender] = useState(0);

  // Assign srcObject whenever the stream reference changes
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.srcObject = stream;
    el.play().catch(() => {/* autoplay — suppressed */});
  }, [stream]);

  // Poll: if the stream has a video track that becomes "live" after being
  // muted (sender did replaceTrack), force a re-render + play.
  useEffect(() => {
    if (!stream) return;
    const interval = setInterval(() => {
      const vt = stream.getVideoTracks()[0];
      if (vt && !vt.muted && ref.current?.paused) {
        ref.current.play().catch(() => {});
        forceRender(n => n + 1);
      }
    }, 500);
    return () => clearInterval(interval);
  }, [stream]);

  return <video ref={ref} autoPlay playsInline muted={muted} style={{ objectFit: 'cover', width: '100%', height: '100%', ...style }} />;
}

// ─── Audio bars animation ─────────────────────────────────────────────────────
function AudioBars({ active }: { active: boolean }) {
  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 2, height: 14 }}>
      {[0.4, 0.7, 1, 0.6, 0.85].map((h, i) => (
        <div
          key={i}
          style={{
            width: 3, borderRadius: 2,
            background: active ? 'var(--accent-cyan)' : 'rgba(255,255,255,0.15)',
            height: `${h * 100}%`,
            transformOrigin: 'bottom',
            animation: active ? `audioBar${i % 3} 0.${6 + i}s ease-in-out infinite alternate` : 'none',
            transition: 'background 0.3s',
          }}
        />
      ))}
      <style>{`
        @keyframes audioBar0 { from { transform: scaleY(0.3) } to { transform: scaleY(1) } }
        @keyframes audioBar1 { from { transform: scaleY(0.5) } to { transform: scaleY(0.2) } }
        @keyframes audioBar2 { from { transform: scaleY(0.8) } to { transform: scaleY(0.4) } }
      `}</style>
    </div>
  );
}

// ─── Single bubble ─────────────────────────────────────────────────────────────
function Bubble({
  label, emoji, stream, camOn, micOn, isYou,
  onMicToggle, onCamToggle, rtcConnected,
}: {
  label: string; emoji: string;
  stream: MediaStream | null; camOn: boolean; micOn: boolean;
  isYou: boolean;
  onMicToggle?: () => void; onCamToggle?: () => void;
  rtcConnected: boolean;
}) {
  const size = 136;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
      {/* Circle */}
      <div style={{ position: 'relative', width: size, height: size }}>
        {/* Outer glow ring */}
        <div style={{
          position: 'absolute', inset: -3,
          borderRadius: '50%',
          background: camOn
            ? 'linear-gradient(135deg, var(--accent-violet), var(--accent-cyan))'
            : rtcConnected ? 'linear-gradient(135deg, rgba(124,58,237,0.5), rgba(6,182,212,0.3))' : 'rgba(255,255,255,0.06)',
          padding: 2,
          transition: 'background 0.6s ease',
        }}>
          <div style={{ width: '100%', height: '100%', borderRadius: '50%', background: 'var(--bg-base)' }} />
        </div>

        {/* Main circle */}
        <div style={{
          position: 'absolute', inset: 0,
          borderRadius: '50%',
          overflow: 'hidden',
          background: 'var(--bg-elevated)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          {/* 
            STRATEGY: Always keep VideoEl mounted if there is a stream.
            When camera is off, overlay the avatar on top.
            This prevents the <video> element from being destroyed and
            recreated on every toggle, which is the root cause of the
            "video doesn't come back" bug.
          */}
          {stream && stream.getVideoTracks().length > 0 && (
            <VideoEl stream={stream} muted={isYou} />
          )}
          {/* Avatar overlay — shown when camera is off */}
          {(!stream || !camOn || stream.getVideoTracks().length === 0) && (
            <div style={{
              position: 'absolute', inset: 0,
              display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
              background: 'var(--bg-elevated)',
              gap: 4,
              transition: 'opacity 0.3s ease',
            }}>
              <span style={{ fontSize: 36 }}>{emoji}</span>
            </div>
          )}
        </div>

        {/* Mic-off badge */}
        {!micOn && rtcConnected && (
          <div style={{
            position: 'absolute', bottom: 4, right: 4,
            width: 24, height: 24, borderRadius: '50%',
            background: '#ef4444',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 11, border: '2px solid var(--bg-base)',
          }}>
            🔇
          </div>
        )}

        {/* Subtle connected pulse */}
        {rtcConnected && (
          <div style={{
            position: 'absolute', inset: -6,
            borderRadius: '50%',
            border: '1.5px solid rgba(124,58,237,0.3)',
            animation: 'pulse-ring 3s ease-in-out infinite',
            pointerEvents: 'none',
          }} />
        )}
      </div>

      {/* Label + audio bars */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5 }}>
        <span style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)' }}>{label}</span>
        <AudioBars active={micOn && rtcConnected} />
      </div>

      {/* Controls — only for "You" */}
      {isYou && (
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            onClick={onMicToggle}
            title={micOn ? 'Mute mic' : 'Unmute mic'}
            style={{
              width: 34, height: 34, borderRadius: '50%', border: 'none', cursor: 'pointer',
              background: micOn ? 'rgba(124,58,237,0.25)' : 'rgba(239,68,68,0.2)',
              color: micOn ? 'var(--accent-cyan)' : '#ef4444',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 14, transition: 'all 0.2s ease',
              backdropFilter: 'blur(8px)',
            }}
          >
            {micOn ? '🎙' : '🔇'}
          </button>
          <button
            onClick={onCamToggle}
            title={camOn ? 'Turn off camera' : 'Turn on camera'}
            style={{
              width: 34, height: 34, borderRadius: '50%', border: 'none', cursor: 'pointer',
              background: camOn ? 'rgba(124,58,237,0.25)' : 'rgba(255,255,255,0.06)',
              color: camOn ? 'var(--accent-violet)' : 'var(--text-muted)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 14, transition: 'all 0.2s ease',
              backdropFilter: 'blur(8px)',
            }}
          >
            {camOn ? '📹' : '📷'}
          </button>
        </div>
      )}
    </div>
  );
}

// ─── Main component ────────────────────────────────────────────────────────────

interface PresenceBubblesProps {
  localStream:  MediaStream | null;
  remoteStream: MediaStream | null;
  isMicOn:      boolean;
  isCameraOn:   boolean;
  remoteMicOn:  boolean;
  remoteCamOn:  boolean;
  rtcConnected: boolean;
  peerCount:    number;
  onToggleMic:  () => void;
  onToggleCamera: () => void;
}

export function PresenceBubbles({
  localStream, remoteStream,
  isMicOn, isCameraOn,
  remoteMicOn, remoteCamOn,
  rtcConnected, peerCount,
  onToggleMic, onToggleCamera,
}: PresenceBubblesProps) {
  const friendOnline = peerCount >= 2;

  return (
    <div style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0,
      width: '100%', maxWidth: 480,
    }}>
      {/* Connection label */}
      <div style={{
        fontSize: '0.72rem',
        color: rtcConnected ? 'var(--accent-cyan)' : friendOnline ? 'var(--accent-amber)' : 'var(--text-muted)',
        marginBottom: 12,
        display: 'flex', alignItems: 'center', gap: 6,
        transition: 'color 0.5s',
      }}>
        <div style={{
          width: 6, height: 6, borderRadius: '50%',
          background: rtcConnected ? 'var(--accent-cyan)' : friendOnline ? 'var(--accent-amber)' : 'var(--text-muted)',
          boxShadow: rtcConnected ? '0 0 8px var(--accent-cyan)' : 'none',
          transition: 'all 0.5s',
        }} />
        {rtcConnected ? 'Live audio/video connected' : friendOnline ? 'Syncing connection…' : 'Waiting for friend to join'}
      </div>

      {/* Bubbles row */}
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 0, position: 'relative' }}>
        {/* You */}
        <Bubble
          label="You"
          emoji="🧑‍💻"
          stream={localStream}
          camOn={isCameraOn}
          micOn={isMicOn}
          isYou={true}
          rtcConnected={friendOnline}
          onMicToggle={onToggleMic}
          onCamToggle={onToggleCamera}
        />

        {/* Connection beam */}
        <div style={{
          width: 80, flexShrink: 0,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          marginTop: 54, // align with circle center
          position: 'relative',
        }}>
          {/* Beam line */}
          <div style={{
            width: '100%', height: 2,
            background: rtcConnected
              ? 'linear-gradient(90deg, var(--accent-violet), var(--accent-cyan))'
              : 'rgba(255,255,255,0.06)',
            borderRadius: 1,
            transition: 'background 0.6s ease',
            position: 'relative',
            overflow: 'hidden',
          }}>
            {/* Travelling light dot */}
            {rtcConnected && (
              <div style={{
                position: 'absolute', top: -3, left: 0,
                width: 8, height: 8, borderRadius: '50%',
                background: '#fff',
                boxShadow: '0 0 6px var(--accent-cyan)',
                animation: 'travelDot 1.8s linear infinite',
              }} />
            )}
          </div>
          <style>{`
            @keyframes travelDot {
              from { transform: translateX(0) }
              to   { transform: translateX(72px) }
            }
          `}</style>
        </div>

        {/* Friend */}
        <Bubble
          label="Friend"
          emoji={friendOnline ? '🧑‍💻' : '👀'}
          stream={remoteStream}
          camOn={remoteCamOn}
          micOn={remoteMicOn}
          isYou={false}
          rtcConnected={friendOnline}
        />
      </div>
    </div>
  );
}
