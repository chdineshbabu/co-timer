'use client';

import { useEffect, useRef, useState, useCallback } from 'react';

// ─── Video element ─────────────────────────────────────────────────────────────
function VideoEl({
  stream,
  muted,
  style,
  mirrored,
}: {
  stream: MediaStream;
  muted?: boolean;
  style?: React.CSSProperties;
  mirrored?: boolean;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const [, forceRender] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.srcObject = stream;
    el.play().catch(() => {});
  }, [stream]);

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

  return (
    <video
      ref={ref}
      autoPlay
      playsInline
      muted={muted}
      style={{
        objectFit: 'cover',
        width: '100%',
        height: '100%',
        transform: mirrored ? 'scaleX(-1)' : undefined,
        ...style,
      }}
    />
  );
}

// ─── Audio bars ────────────────────────────────────────────────────────────────
function AudioBars({ active }: { active: boolean }) {
  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 2, height: 12 }}>
      {[0.4, 0.7, 1, 0.6, 0.85].map((h, i) => (
        <div
          key={i}
          style={{
            width: 2.5,
            borderRadius: 2,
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

// ─── Control button ────────────────────────────────────────────────────────────
function ControlBtn({
  active, iconOn, iconOff, activeColor, inactiveColor, title, onClick,
}: {
  active: boolean; iconOn: string; iconOff: string;
  activeColor: string; inactiveColor?: string; title: string; onClick: () => void;
}) {
  const [hov, setHov] = useState(false);
  const ic = inactiveColor ?? '#ef4444';
  return (
    <button
      onClick={onClick}
      title={title}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        width: 38, height: 38, borderRadius: '50%', border: 'none', cursor: 'pointer',
        background: active ? `${activeColor}25` : hov ? `${ic}25` : `${ic}15`,
        color: active ? activeColor : ic,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 15, transition: 'all 0.2s ease',
        transform: hov ? 'scale(1.1)' : 'scale(1)',
        boxShadow: hov ? `0 0 14px ${active ? activeColor : ic}44` : 'none',
      }}
    >
      {active ? iconOn : iconOff}
    </button>
  );
}

// ─── Name badge overlay ────────────────────────────────────────────────────────
function NameBadge({
  label, micOn, rtcConnected, position,
}: {
  label: string; micOn: boolean; rtcConnected: boolean;
  position: 'bottom-left' | 'top-left' | 'bottom-right' | 'top-right';
}) {
  const pos = {
    'bottom-left':  { bottom: 10, left: 10 },
    'top-left':     { top: 10,    left: 10 },
    'bottom-right': { bottom: 10, right: 10 },
    'top-right':    { top: 10,    right: 10 },
  }[position];

  return (
    <div style={{
      position: 'absolute', ...pos,
      display: 'flex', alignItems: 'center', gap: 6,
      padding: '4px 10px', borderRadius: 'var(--radius-full)',
      background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(10px)',
      zIndex: 5,
    }}>
      {!micOn && rtcConnected && <span style={{ fontSize: 10 }}>🔇</span>}
      <span style={{ fontSize: '0.68rem', fontWeight: 600, color: '#fff' }}>{label}</span>
      <AudioBars active={micOn && rtcConnected} />
    </div>
  );
}

// ─── Avatar fallback ───────────────────────────────────────────────────────────
function AvatarFallback({ emoji, label, size }: { emoji: string; label: string; size: 'sm' | 'lg' }) {
  return (
    <div style={{
      position: 'absolute', inset: 0,
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      gap: size === 'lg' ? 10 : 4,
      background: size === 'lg'
        ? 'linear-gradient(145deg, #0c0c18, #1a1a2e 50%, #0c0c18)'
        : 'var(--bg-elevated)',
    }}>
      <span style={{ fontSize: size === 'lg' ? 42 : 22 }}>{emoji}</span>
      {label && (
        <span style={{
          fontSize: size === 'lg' ? '0.8rem' : '0.62rem',
          color: 'var(--text-muted)', fontWeight: 500,
        }}>
          {label}
        </span>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// VideoPanel — fills 100% of its container
// ═══════════════════════════════════════════════════════════════════════════════

export interface VideoPanelProps {
  localStream:    MediaStream | null;
  remoteStream:   MediaStream | null;
  isMicOn:        boolean;
  isCameraOn:     boolean;
  remoteMicOn:    boolean;
  remoteCamOn:    boolean;
  rtcConnected:   boolean;
  peerCount:      number;
  onToggleMic:    () => void;
  onToggleCamera: () => void;
}

export function VideoPanel({
  localStream, remoteStream,
  isMicOn, isCameraOn,
  remoteMicOn, remoteCamOn,
  rtcConnected, peerCount,
  onToggleMic, onToggleCamera,
}: VideoPanelProps) {
  const friendOnline = peerCount >= 2;
  const containerRef = useRef<HTMLDivElement>(null);
  const selfRef      = useRef<HTMLDivElement>(null);

  const hasRemoteVideo = !!(remoteStream && remoteCamOn && remoteStream.getVideoTracks().length > 0);
  const hasLocalVideo  = !!(localStream  && isCameraOn  && localStream.getVideoTracks().length > 0);

  // ── Draggable PiP corner ──────────────────────────────────────────────────
  const [corner, setCorner] = useState<'br' | 'bl' | 'tr' | 'tl'>('br');
  const dragRef  = useRef({ active: false, startX: 0, startY: 0, dx: 0, dy: 0 });

  const onMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    dragRef.current = { active: true, startX: e.clientX, startY: e.clientY, dx: 0, dy: 0 };
  }, []);

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      const d = dragRef.current;
      if (!d.active || !selfRef.current) return;
      d.dx = e.clientX - d.startX;
      d.dy = e.clientY - d.startY;
      selfRef.current.style.transform = `translate(${d.dx}px,${d.dy}px)`;
    };
    const onUp = (e: MouseEvent) => {
      const d = dragRef.current;
      if (!d.active || !containerRef.current) return;
      d.active = false;
      const box  = containerRef.current.getBoundingClientRect();
      const endX = d.startX + d.dx;
      const endY = d.startY + d.dy;
      const isRight  = endX > box.left + box.width  / 2;
      const isBottom = endY > box.top  + box.height / 2;
      setCorner(isBottom ? (isRight ? 'br' : 'bl') : (isRight ? 'tr' : 'tl'));
      if (selfRef.current) selfRef.current.style.transform = '';
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup',   onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup',   onUp);
    };
  }, []);

  const pipPos: Record<string, React.CSSProperties> = {
    br: { bottom: 12, right: 12 },
    bl: { bottom: 12, left:  12 },
    tr: { top:    12, right: 12 },
    tl: { top:    12, left:  12 },
  };

  return (
    // Outer: fills the parent flex child 100%
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', gap: 8 }}>

      {/* Connection status bar */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 6,
        fontSize: '0.7rem', flexShrink: 0,
        color: rtcConnected ? 'var(--accent-cyan)' : friendOnline ? 'var(--accent-amber)' : 'var(--text-muted)',
      }}>
        <span style={{
          width: 5, height: 5, borderRadius: '50%', display: 'inline-block',
          background: rtcConnected ? 'var(--accent-cyan)' : friendOnline ? 'var(--accent-amber)' : 'var(--text-muted)',
          boxShadow: rtcConnected ? '0 0 6px var(--accent-cyan)' : 'none',
          transition: 'all 0.5s',
        }} />
        {rtcConnected ? 'Live · Connected' : friendOnline ? 'Syncing…' : 'Waiting for friend to join'}
      </div>

      {/* Main video stage — flex-grow */}
      <div
        ref={containerRef}
        style={{
          flex: 1,
          minHeight: 0,
          position: 'relative',
          borderRadius: 'var(--radius-lg)',
          overflow: 'hidden',
          background: 'var(--bg-elevated)',
          border: '1px solid var(--border)',
          boxShadow: rtcConnected
            ? '0 0 40px rgba(124,58,237,0.12), 0 4px 24px rgba(0,0,0,0.4)'
            : '0 2px 16px rgba(0,0,0,0.3)',
          transition: 'box-shadow 0.6s ease',
        }}
      >
        {/* Remote video (full area) */}
        {remoteStream && remoteStream.getVideoTracks().length > 0 && (
          <VideoEl stream={remoteStream} style={{ position: 'absolute', inset: 0, zIndex: 1 }} />
        )}

        {/* Remote avatar fallback */}
        {!hasRemoteVideo && (
          <AvatarFallback
            emoji={friendOnline ? '🧑‍💻' : '👀'}
            label={friendOnline ? (remoteCamOn ? 'Connecting video…' : 'Camera off') : 'Waiting for friend…'}
            size="lg"
          />
        )}

        {/* Friend label */}
        <NameBadge label="Friend" micOn={remoteMicOn} rtcConnected={friendOnline} position="bottom-left" />

        {/* Connection glow overlay */}
        {rtcConnected && (
          <div style={{
            position: 'absolute', inset: 0, zIndex: 3, pointerEvents: 'none',
            background: 'linear-gradient(135deg, rgba(124,58,237,0.07) 0%, transparent 40%, rgba(6,182,212,0.05) 100%)',
            animation: 'videoGlow 4s ease-in-out infinite alternate',
          }} />
        )}

        {/* ── Self-view PiP ── */}
        <div
          ref={selfRef}
          onMouseDown={onMouseDown}
          style={{
            position: 'absolute',
            ...pipPos[corner],
            width: 148,
            height: 100,
            borderRadius: 'var(--radius-md)',
            overflow: 'hidden',
            border: '2px solid rgba(255,255,255,0.14)',
            boxShadow: '0 4px 20px rgba(0,0,0,0.55)',
            zIndex: 10,
            cursor: 'grab',
            transition: 'all 0.3s cubic-bezier(0.22,1,0.36,1)',
            background: 'var(--bg-elevated)',
          }}
        >
          {localStream && localStream.getVideoTracks().length > 0 && (
            <VideoEl stream={localStream} muted mirrored style={{ position: 'absolute', inset: 0 }} />
          )}
          {!hasLocalVideo && <AvatarFallback emoji="🧑‍💻" label={isCameraOn ? 'Starting…' : 'You'} size="sm" />}
          <NameBadge label="You" micOn={isMicOn} rtcConnected={friendOnline} position="bottom-left" />
        </div>
      </div>

      {/* Controls pill */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        gap: 10, flexShrink: 0,
        padding: '6px 14px',
        borderRadius: 'var(--radius-full)',
        background: 'var(--bg-elevated)',
        border: '1px solid var(--border)',
        alignSelf: 'center',
      }}>
        <ControlBtn
          active={isMicOn} iconOn="🎙" iconOff="🔇"
          activeColor="var(--accent-cyan)" title={isMicOn ? 'Mute' : 'Unmute'}
          onClick={onToggleMic}
        />
        <div style={{ width: 1, height: 18, background: 'var(--border)' }} />
        <ControlBtn
          active={isCameraOn} iconOn="📹" iconOff="📷"
          activeColor="var(--accent-violet)" title={isCameraOn ? 'Camera off' : 'Camera on'}
          onClick={onToggleCamera}
        />
        <div style={{ width: 1, height: 18, background: 'var(--border)' }} />
        <AudioBars active={isMicOn && friendOnline} />
      </div>

      <style>{`
        @keyframes videoGlow {
          0%   { opacity: 0.5; }
          100% { opacity: 1; }
        }
      `}</style>
    </div>
  );
}
