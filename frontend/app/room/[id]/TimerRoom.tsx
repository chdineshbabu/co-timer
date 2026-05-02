'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { useCoTimer, getCurrentElapsed } from '../../lib/useCoTimer';
import type { TimerMode } from '../../lib/useCoTimer';
import { useSound }        from '../../lib/useSound';
import { useSessionStats } from '../../lib/useSessionStats';
import type { Preset }     from '../../lib/useSessionStats';
import { SharedNotes }     from '../../components/SharedNotes';
import { ChatWindow }      from '../../components/chat/ChatWindow';
import { InlineTimer }     from '../../components/timer/InlineTimer';
import { SessionStatsBar } from '../../components/timer/SessionStatsBar';
import { TodoPanel }       from '../../components/todos/TodoPanel';

import { AuthModal }       from '../../components/auth/AuthModal';
import { useAuth }         from '../../lib/AuthContext';

// ─── Main room component ──────────────────────────────────────────────────────

export function TimerRoom({ roomId }: { roomId: string }) {
  const { token, username, isLoading: authLoading } = useAuth();
  const {
    peerId, isConnected, isRoomFull, connectionError,
    roomState, chatMessages,
    displayNames, peerPresence,
    myTodos, peerTodos,
    startTimer, pauseTimer, resetTimer, setDuration, updateNotes, sendChat,
    setDisplayName, sendPresence, sendReaction,
    addTodo, toggleTodo, deleteTodo,
  } = useCoTimer(roomId, token);

  const { timer, notes, peerCount } = roomState;

  // ── Session stats, presets, sound, auto-start ─────────────────────────────
  const {
    stats, autoStart, soundEnabled, presets,
    toggleAutoStart, toggleSound,
    recordFocusComplete, addPreset, removePreset, getNextCycle, resetSession,
  } = useSessionStats();

  const { playChime } = useSound(soundEnabled);

  // ── Timer display tick ────────────────────────────────────────────────────
  const [displayElapsed, setDisplayElapsed] = useState(0);
  const tickRef  = useRef<ReturnType<typeof setInterval> | null>(null);
  const firedRef = useRef(false);

  useEffect(() => {
    if (timer.status === 'running') {
      firedRef.current = false;
      tickRef.current = setInterval(() => {
        const elapsed = getCurrentElapsed(timer);
        setDisplayElapsed(elapsed);
        if (timer.duration > 0 && elapsed >= timer.duration && !firedRef.current) {
          firedRef.current = true;
          pauseTimer(timer.duration);
          playChime();
          if (timer.mode === 'pomodoro' || timer.mode === 'custom') recordFocusComplete(timer.duration);
          if (autoStart) {
            const next = getNextCycle(timer.mode);
            if (next.durationMs > 0) {
              setTimeout(() => {
                setDuration(next.durationMs, next.mode);
                setTimeout(() => startTimer(), 300);
              }, 1500);
            }
          }
        }
      }, 250);
    } else {
      setDisplayElapsed(getCurrentElapsed(timer));
    }
    return () => { if (tickRef.current) clearInterval(tickRef.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timer, pauseTimer]);

  const handleToggle = useCallback(() => {
    timer.status === 'running'
      ? pauseTimer(getCurrentElapsed(timer))
      : startTimer();
  }, [timer, startTimer, pauseTimer]);

  const handleModeChange = useCallback((mode: TimerMode) => {
    const durations: Record<TimerMode, number> = {
      pomodoro: 25 * 60 * 1000, short_break: 5 * 60 * 1000,
      custom: 25 * 60 * 1000, stopwatch: 0,
    };
    setDuration(durations[mode], mode);
  }, [setDuration]);

  const handleSelectPreset = useCallback((preset: Preset) => {
    setDuration(preset.durationMs, preset.mode);
  }, [setDuration]);

  // ── Presence ──────────────────────────────────────────────────────────────
  const peerIds       = Object.keys(peerPresence).filter(id => id !== peerId);
  const peerTypingNotes = peerIds.some(id => peerPresence[id] === 'notes');

  // ── Derived names ─────────────────────────────────────────────────────────
  const peerName = (() => {
    const pid = Object.keys(displayNames).find(id => id !== peerId);
    return pid ? displayNames[pid] : 'Friend';
  })();

  const [copied, setCopied] = useState(false);
  const copyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const friendOnline = peerCount >= 2;

  // ── Render ────────────────────────────────────────────────────────────────

  if (authLoading) return <div className="min-h-screen bg-[#0a0a0f] text-white flex items-center justify-center">Loading...</div>;
  if (!token) return <AuthModal />;

  if (isRoomFull) {
    return (
      <div className="min-h-screen bg-[#0a0a0f] text-white flex items-center justify-center p-6">
        <div className="glass-card" style={{ maxWidth: 400, padding: 32, textAlign: 'center' }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>🚪</div>
          <h1 style={{ fontSize: '1.4rem', fontWeight: 800, marginBottom: 12 }}>Room is Full</h1>
          <p style={{ color: 'var(--text-secondary)', lineHeight: 1.6 }}>
            This room already has 2 participants. Please ask your friend to create a new room or wait for someone to leave.
          </p>
        </div>
      </div>
    );
  }

  if (connectionError) {
    return (
      <div className="min-h-screen bg-[#0a0a0f] text-white flex items-center justify-center p-6">
        <div className="glass-card" style={{ maxWidth: 400, padding: 32, textAlign: 'center' }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>⚠️</div>
          <h1 style={{ fontSize: '1.4rem', fontWeight: 800, marginBottom: 12 }}>Connection Error</h1>
          <p style={{ color: 'var(--text-secondary)', lineHeight: 1.6 }}>
            {connectionError}
          </p>
          <a href="/" className="btn-primary" style={{ textDecoration: 'none', display: 'inline-block', marginTop: 24 }}>
            Go to Dashboard
          </a>
        </div>
      </div>
    );
  }

  const myName = username || 'You';

  return (
    <>
      <div style={{
        height: '100vh', display: 'flex', flexDirection: 'column',
        background: 'var(--bg-base)', overflow: 'hidden',
      }}>

        {/* ═══════════════ HEADER ═══════════════ */}
        <header style={{
          height: 52, minHeight: 52, flexShrink: 0,
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '0 20px',
          borderBottom: '1px solid var(--border)',
          background: 'rgba(10,10,15,0.95)',
          backdropFilter: 'blur(16px)', zIndex: 50,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <a href="/" style={{ textDecoration: 'none', fontSize: '1.05rem', fontWeight: 800 }} className="gradient-text">
              Co-Timer
            </a>
            <span style={{
              fontSize: '0.65rem', padding: '2px 8px',
              background: 'var(--bg-elevated)', border: '1px solid var(--border)',
              borderRadius: 'var(--radius-full)', color: 'var(--text-muted)',
              fontFamily: 'var(--font-geist-mono)', letterSpacing: '0.05em',
            }}>{roomId}</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {/* My name */}
            <span style={{
              fontSize: '0.75rem', fontWeight: 600,
              padding: '3px 10px', borderRadius: 'var(--radius-full)',
              background: 'rgba(124,58,237,0.12)', border: '1px solid rgba(124,58,237,0.3)',
              color: 'var(--accent-violet)',
            }}>{myName}</span>
            {/* Status */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.78rem' }}>
              <span style={{
                width: 6, height: 6, borderRadius: '50%', display: 'inline-block',
                background: isConnected ? (friendOnline ? 'var(--accent-green)' : 'var(--accent-amber)') : 'var(--text-muted)',
                boxShadow: isConnected ? `0 0 6px ${friendOnline ? 'var(--accent-green)' : 'var(--accent-amber)'}` : 'none',
                transition: 'all 0.4s ease',
              }} />
              <span style={{ color: friendOnline ? 'var(--accent-green)' : 'var(--text-muted)' }}>
                {!isConnected ? 'Connecting…' : friendOnline ? 'Both online' : 'Waiting for friend…'}
              </span>
            </div>
            {/* Invite */}
            <button onClick={copyLink} style={{
              padding: '6px 14px', fontSize: '0.78rem', fontWeight: 500,
              background: copied ? 'rgba(16,185,129,0.15)' : 'var(--bg-elevated)',
              color: copied ? 'var(--accent-green)' : 'var(--text-primary)',
              border: `1px solid ${copied ? 'rgba(16,185,129,0.3)' : 'var(--border)'}`,
              borderRadius: 'var(--radius-full)', cursor: 'pointer',
              transition: 'all 0.2s ease', display: 'flex', alignItems: 'center', gap: 5,
            }}>
              {copied ? '✓ Copied!' : '🔗 Invite'}
            </button>
          </div>
        </header>

        {/* ═══════════════ BODY ═══════════════ */}
        <div style={{
          flex: 1, display: 'grid',
          gridTemplateColumns: '1fr 320px',
          minHeight: 0, overflow: 'hidden',
        }}>

          {/* ──── LEFT CONTENT AREA ──── */}
          <div style={{
            display: 'flex', flexDirection: 'column',
            minHeight: 0, overflow: 'hidden',
            padding: '16px 16px 16px 20px',
            gap: 12,
          }}>

            {/* ── TOP: Todos | Timer | Todos ── */}
            <div style={{
              flex: '3 1 0', minHeight: 0,
              display: 'grid',
              gridTemplateColumns: 'minmax(240px, 280px) 1fr minmax(240px, 280px)',
              gap: 16,
            }}>

              {/* My Todos */}
              <div style={{ minHeight: 0 }}>
                <TodoPanel
                  title={myName}
                  subtitle="My Tasks"
                  todos={myTodos}
                  isOwn={true}
                  disabled={!isConnected}
                  onAdd={addTodo}
                  onToggle={toggleTodo}
                  onDelete={deleteTodo}
                />
              </div>

              {/* Timer (center) */}
              <div style={{
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                minHeight: 0,
              }}>
                <InlineTimer
                  elapsed={displayElapsed}
                  duration={timer.duration}
                  status={timer.status}
                  mode={timer.mode}
                  disabled={!isConnected}
                  onToggle={handleToggle}
                  onReset={resetTimer}
                  onModeChange={handleModeChange}
                  onCustomDuration={(ms) => setDuration(ms, 'custom')}
                />
              </div>

              {/* Peer Todos */}
              <div style={{ minHeight: 0 }}>
                <TodoPanel
                  title={peerName}
                  subtitle="Their Tasks"
                  todos={peerTodos}
                  isOwn={false}
                />
              </div>
            </div>

            {/* ── BOTTOM: Stats + Notes ── */}
            <div style={{
              flex: '2 1 0', minHeight: 0,
              display: 'grid', gridTemplateColumns: 'minmax(320px, 400px) 1fr', gap: 16,
            }}>
              {/* Session stats widget */}
              <div style={{ minWidth: 0 }}>
                <SessionStatsBar
                  pomodorosCompleted={stats.pomodorosCompleted}
                  totalFocusMs={stats.totalFocusMs}
                  sessionStartedAt={stats.sessionStartedAt}
                  autoStart={autoStart}
                  soundEnabled={soundEnabled}
                  presets={presets}
                  disabled={!isConnected}
                  onToggleAutoStart={toggleAutoStart}
                  onToggleSound={toggleSound}
                  onSelectPreset={handleSelectPreset}
                  onAddPreset={addPreset}
                  onRemovePreset={removePreset}
                  onResetSession={resetSession}
                />
              </div>

              {/* Shared Notes */}
              <div style={{ minWidth: 0 }}>
                <SharedNotes
                  value={notes}
                  onChange={updateNotes}
                  peerTyping={peerTypingNotes}
                  onPresence={sendPresence}
                />
              </div>
            </div>
          </div>

          {/* ──── RIGHT: Chat ──── */}
          <div style={{
            borderLeft: '1px solid var(--border)',
            display: 'flex', flexDirection: 'column',
            background: 'var(--bg-surface)',
            minHeight: 0, overflow: 'hidden',
          }}>
            <ChatWindow
              messages={chatMessages}
              peerId={peerId}
              peerCount={peerCount}
              displayNames={displayNames}
              peerPresence={peerPresence}
              onSend={sendChat}
              onPresence={sendPresence}
              onReact={sendReaction}
            />
          </div>
        </div>
      </div>
    </>
  );
}
