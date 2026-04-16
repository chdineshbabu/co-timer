'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { useCoTimer, getCurrentElapsed } from '../../lib/useCoTimer';
import type { TimerMode } from '../../lib/useCoTimer';
import { TimerDisplay } from '../../components/timer/TimerDisplay';
import { TimerControls } from '../../components/timer/TimerControls';
import { PeerStatus } from '../../components/timer/PeerStatus';
import { SharedNotes } from '../../components/SharedNotes';
import { ChatWindow } from '../../components/chat/ChatWindow';

export function TimerRoom({ roomId }: { roomId: string }) {
  const {
    peerId, isConnected, isRoomFull,
    roomState, chatMessages,
    startTimer, pauseTimer, resetTimer, setDuration, updateNotes, sendChat,
  } = useCoTimer(roomId);

  const { timer, notes, peerCount } = roomState;

  // Local tick for smooth display
  const [displayElapsed, setDisplayElapsed] = useState(0);
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (timer.status === 'running') {
      tickRef.current = setInterval(() => {
        const elapsed = getCurrentElapsed(timer);
        setDisplayElapsed(elapsed);
        // Auto-pause if countdown finishes
        if (timer.duration > 0 && elapsed >= timer.duration) {
          pauseTimer(timer.duration);
        }
      }, 250);
    } else {
      setDisplayElapsed(getCurrentElapsed(timer));
    }
    return () => { if (tickRef.current) clearInterval(tickRef.current); };
  }, [timer, pauseTimer]);

  const handleToggle = useCallback(() => {
    if (timer.status === 'running') {
      pauseTimer(getCurrentElapsed(timer));
    } else {
      startTimer();
    }
  }, [timer, startTimer, pauseTimer]);

  const handleModeChange = useCallback((mode: TimerMode) => {
    const durations: Record<TimerMode, number> = {
      pomodoro:    25 * 60 * 1000,
      short_break:  5 * 60 * 1000,
      custom:      25 * 60 * 1000,
      stopwatch:   0,
    };
    setDuration(durations[mode], mode);
  }, [setDuration]);

  const handleCustomDuration = useCallback((ms: number) => {
    setDuration(ms, 'custom');
  }, [setDuration]);

  // Copy link
  const [copied, setCopied] = useState(false);
  function copyLink() {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  if (isRoomFull) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 16 }}>
        <div style={{ fontSize: 48 }}>🚫</div>
        <h2 style={{ fontSize: '1.5rem', fontWeight: 700 }}>Room is full</h2>
        <p style={{ color: 'var(--text-secondary)' }}>This room already has 2 participants.</p>
        <a href="/" className="btn-primary" style={{ textDecoration: 'none', marginTop: 8 }}>Create a new room</a>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--bg-base)' }}>
      {/* ── Header ── */}
      <header style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '14px 24px', borderBottom: '1px solid var(--border)',
        background: 'rgba(10,10,15,0.8)', backdropFilter: 'blur(12px)',
        position: 'sticky', top: 0, zIndex: 50,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <a href="/" style={{ textDecoration: 'none', fontSize: '1.2rem', fontWeight: 800 }} className="gradient-text">
            Co-Timer
          </a>
          <span style={{
            fontSize: '0.7rem', padding: '2px 8px',
            background: 'var(--bg-elevated)', border: '1px solid var(--border)',
            borderRadius: 'var(--radius-full)', color: 'var(--text-muted)',
            fontFamily: 'var(--font-geist-mono)',
          }}>
            {roomId}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <PeerStatus peerCount={peerCount} isConnected={isConnected} />
          <button className="btn-secondary" style={{ padding: '8px 16px', fontSize: '0.85rem' }} onClick={copyLink}>
            {copied ? '✓ Copied!' : '🔗 Invite'}
          </button>
        </div>
      </header>

      {/* ── Main ── */}
      <div style={{
        flex: 1, display: 'grid',
        gridTemplateColumns: 'minmax(0,1fr) 360px',
        gap: 0, overflow: 'hidden',
        height: 'calc(100vh - 57px)',
      }}>
        {/* ── Left: Timer ── */}
        <div style={{
          display: 'flex', flexDirection: 'column', alignItems: 'center',
          justifyContent: 'center', gap: 32, padding: '32px 40px',
          overflowY: 'auto',
        }}>
          <TimerDisplay
            elapsed={displayElapsed}
            duration={timer.duration}
            status={timer.status}
            mode={timer.mode}
          />

          <TimerControls
            status={timer.status}
            mode={timer.mode}
            duration={timer.duration}
            disabled={!isConnected}
            onToggle={handleToggle}
            onReset={resetTimer}
            onModeChange={handleModeChange}
            onCustomDuration={handleCustomDuration}
          />

          <div style={{ width: '100%', maxWidth: 480 }}>
            <SharedNotes
              value={notes}
              onChange={updateNotes}
            />
          </div>
        </div>

        {/* ── Right: Chat ── */}
        <div style={{
          borderLeft: '1px solid var(--border)',
          display: 'flex', flexDirection: 'column',
          background: 'var(--bg-surface)',
          height: '100%',
        }}>
          <ChatWindow
            messages={chatMessages}
            peerId={peerId}
            onSend={sendChat}
            peerCount={peerCount}
          />
        </div>
      </div>
    </div>
  );
}
