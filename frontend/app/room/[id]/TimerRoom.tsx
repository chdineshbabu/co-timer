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

// ─── Display name modal ───────────────────────────────────────────────────────

const NAME_KEY = 'co-timer:display-name';

function DisplayNameModal({ onConfirm }: { onConfirm: (name: string) => void }) {
  const [value, setValue] = useState(() => {
    try { return localStorage.getItem(NAME_KEY) ?? ''; } catch { return ''; }
  });

  const submit = () => {
    const name = value.trim() || 'Anonymous';
    try { localStorage.setItem(NAME_KEY, name); } catch { /* ignore */ }
    onConfirm(name);
  };

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 200,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'rgba(0,0,0,0.7)',
      backdropFilter: 'blur(8px)',
      animation: 'fade-in 0.2s ease',
    }}>
      <div style={{
        background: 'var(--bg-elevated)',
        border: '1px solid var(--border)',
        borderRadius: 'var(--radius-lg)',
        padding: '32px 28px',
        width: 360,
        display: 'flex', flexDirection: 'column', gap: 20,
        boxShadow: '0 24px 64px rgba(0,0,0,0.6)',
        animation: 'slide-up 0.25s ease',
      }}>
        <div>
          <div style={{ fontSize: 32, marginBottom: 8 }}>👋</div>
          <h2 style={{ fontSize: '1.15rem', fontWeight: 700, margin: 0 }}>What's your name?</h2>
          <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: 6 }}>
            Your friend will see this in chat and notes.
          </p>
        </div>

        <input
          autoFocus
          maxLength={32}
          placeholder="e.g. Alex, 🦊 Kai…"
          value={value}
          onChange={e => setValue(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && submit()}
          style={{
            width: '100%', padding: '11px 14px',
            background: 'var(--bg-surface)', border: '1px solid var(--border)',
            borderRadius: 'var(--radius-md)', color: 'var(--text-primary)',
            fontSize: '0.95rem', outline: 'none',
            transition: 'border-color 0.2s',
            boxSizing: 'border-box',
          }}
          onFocus={e => { e.currentTarget.style.borderColor = 'var(--accent-violet)'; }}
          onBlur={e => { e.currentTarget.style.borderColor = 'var(--border)'; }}
        />

        <button
          onClick={submit}
          className="btn-primary"
          style={{ width: '100%', justifyContent: 'center' }}
        >
          Enter Room →
        </button>
      </div>
    </div>
  );
}

// ─── Main room component ──────────────────────────────────────────────────────

export function TimerRoom({ roomId }: { roomId: string }) {
  const {
    peerId, isConnected, isRoomFull,
    roomState, chatMessages,
    displayNames, peerPresence,
    myTodos, peerTodos,
    startTimer, pauseTimer, resetTimer, setDuration, updateNotes, sendChat,
    setDisplayName, sendPresence, sendReaction,
    addTodo, toggleTodo, deleteTodo,
  } = useCoTimer(roomId);

  const { timer, notes, peerCount } = roomState;

  // ── Display name gate ─────────────────────────────────────────────────────
  const [nameConfirmed, setNameConfirmed] = useState(false);

  const handleNameConfirm = useCallback((name: string) => {
    setDisplayName(name);
    setNameConfirmed(true);
  }, [setDisplayName]);

  useEffect(() => {
    if (isConnected && nameConfirmed) {
      const stored = displayNames[peerId];
      if (stored) setDisplayName(stored);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isConnected]);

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
  const myName   = displayNames[peerId] || 'Me';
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

  if (isRoomFull) return (
    <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 16 }}>
      <div style={{ fontSize: 48 }}>🚫</div>
      <h2 style={{ fontSize: '1.5rem', fontWeight: 700 }}>Room is full</h2>
      <p style={{ color: 'var(--text-secondary)' }}>This room already has 2 participants.</p>
      <a href="/" className="btn-primary" style={{ textDecoration: 'none', marginTop: 8 }}>Create a new room</a>
    </div>
  );

  return (
    <>
      {!nameConfirmed && <DisplayNameModal onConfirm={handleNameConfirm} />}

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
            {nameConfirmed && (
              <span style={{
                fontSize: '0.75rem', fontWeight: 600,
                padding: '3px 10px', borderRadius: 'var(--radius-full)',
                background: 'rgba(124,58,237,0.12)', border: '1px solid rgba(124,58,237,0.3)',
                color: 'var(--accent-violet)',
              }}>{myName}</span>
            )}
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
