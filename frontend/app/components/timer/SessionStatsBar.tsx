'use client';

import { useState } from 'react';
import type { Preset } from '../../lib/useSessionStats';
import type { TimerMode } from '../../lib/useCoTimer';

interface SessionStatsBarProps {
  pomodorosCompleted: number;
  totalFocusMs: number;
  sessionStartedAt: number;
  autoStart: boolean;
  soundEnabled: boolean;
  presets: Preset[];
  disabled: boolean;
  onToggleAutoStart: () => void;
  onToggleSound: () => void;
  onSelectPreset: (preset: Preset) => void;
  onAddPreset: (name: string, mode: TimerMode, durationMs: number) => void;
  onRemovePreset: (id: string) => void;
  onResetSession: () => void;
}

function msToHM(ms: number): string {
  const totalMin = Math.floor(ms / 60_000);
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

// ─── Add Preset Modal (inline) ────────────────────────────────────────────────

function AddPresetForm({ onAdd, onClose }: {
  onAdd: (name: string, mode: TimerMode, durationMs: number) => void;
  onClose: () => void;
}) {
  const [name, setName] = useState('');
  const [minutes, setMinutes] = useState(45);
  const [mode, setMode] = useState<TimerMode>('custom');

  return (
    <div style={{
      position: 'absolute',
      top: '100%',
      left: 0,
      right: 0,
      marginTop: 8,
      background: 'var(--bg-elevated)',
      border: '1px solid var(--border)',
      borderRadius: 'var(--radius-md)',
      padding: '14px 16px',
      zIndex: 100,
      boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
      animation: 'fade-in 0.15s ease',
    }}>
      <div style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: 10 }}>
        New Preset
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <input
          placeholder="Name (e.g. Deep Work)"
          value={name}
          onChange={e => setName(e.target.value)}
          style={{
            width: '100%', padding: '6px 10px',
            background: 'var(--bg-surface)', border: '1px solid var(--border)',
            borderRadius: 'var(--radius-sm)', color: 'var(--text-primary)',
            fontSize: '0.8rem', outline: 'none',
          }}
          onKeyDown={e => e.key === 'Escape' && onClose()}
        />

        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          <select
            value={mode}
            onChange={e => setMode(e.target.value as TimerMode)}
            style={{
              flex: 1, padding: '6px 8px',
              background: 'var(--bg-surface)', border: '1px solid var(--border)',
              borderRadius: 'var(--radius-sm)', color: 'var(--text-primary)',
              fontSize: '0.8rem', outline: 'none',
            }}
          >
            <option value="pomodoro">🍅 Pomodoro</option>
            <option value="short_break">☕ Break</option>
            <option value="custom">⚙ Custom</option>
            <option value="stopwatch">⏱ Stopwatch</option>
          </select>

          {mode !== 'stopwatch' && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <input
                type="number" min={1} max={300} value={minutes}
                onChange={e => setMinutes(Math.max(1, Number(e.target.value)))}
                style={{
                  width: 56, padding: '6px 8px',
                  background: 'var(--bg-surface)', border: '1px solid var(--border)',
                  borderRadius: 'var(--radius-sm)', color: 'var(--text-primary)',
                  fontSize: '0.8rem', outline: 'none', textAlign: 'center',
                }}
              />
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>min</span>
            </div>
          )}
        </div>

        <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
          <button onClick={onClose} style={{
            padding: '5px 12px', fontSize: '0.75rem',
            background: 'transparent', border: '1px solid var(--border)',
            borderRadius: 'var(--radius-full)', color: 'var(--text-muted)', cursor: 'pointer',
          }}>
            Cancel
          </button>
          <button
            onClick={() => {
              if (!name.trim()) return;
              const ms = mode === 'stopwatch' ? 0 : minutes * 60_000;
              onAdd(name.trim(), mode, ms);
              onClose();
            }}
            style={{
              padding: '5px 14px', fontSize: '0.75rem', fontWeight: 600,
              background: 'var(--accent-violet)', color: '#fff',
              border: 'none', borderRadius: 'var(--radius-full)', cursor: 'pointer',
            }}
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Main bar ─────────────────────────────────────────────────────────────────

export function SessionStatsBar({
  pomodorosCompleted, totalFocusMs, sessionStartedAt,
  autoStart, soundEnabled, presets, disabled,
  onToggleAutoStart, onToggleSound,
  onSelectPreset, onAddPreset, onRemovePreset, onResetSession,
}: SessionStatsBarProps) {
  const [showPresets, setShowPresets] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [hoverPreset, setHoverPreset] = useState<string | null>(null);

  // Session duration
  const sessionMins = Math.floor((Date.now() - sessionStartedAt) / 60_000);

  return (
    <div style={{
      height: '100%',
      background: 'var(--bg-elevated)',
      border: '1px solid var(--border)',
      borderRadius: 'var(--radius-lg)',
      padding: '16px 20px',
      display: 'flex',
      flexDirection: 'column',
      position: 'relative',
    }}>
      {/* ── Top row: Header & Controls ── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: '1.2rem' }}>📊</span>
          <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-primary)' }}>Session Stats</span>
        </div>
        
        {/* Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button
            onClick={onToggleSound}
            title={soundEnabled ? 'Sound on' : 'Sound off'}
            style={{
              width: 28, height: 28, borderRadius: 'var(--radius-md)',
              border: `1px solid ${soundEnabled ? 'rgba(16,185,129,0.4)' : 'var(--border)'}`,
              background: soundEnabled ? 'rgba(16,185,129,0.1)' : 'transparent',
              color: soundEnabled ? 'var(--accent-green)' : 'var(--text-muted)',
              cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 13, transition: 'all 0.2s',
            }}
          >
            {soundEnabled ? '🔔' : '🔕'}
          </button>
          <button
            onClick={onToggleAutoStart}
            title={autoStart ? 'Auto-start ON' : 'Auto-start OFF'}
            style={{
              width: 28, height: 28, borderRadius: 'var(--radius-md)',
              border: `1px solid ${autoStart ? 'rgba(124,58,237,0.5)' : 'var(--border)'}`,
              background: autoStart ? 'rgba(124,58,237,0.15)' : 'transparent',
              color: autoStart ? 'var(--accent-violet)' : 'var(--text-muted)',
              cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 13, transition: 'all 0.2s',
            }}
          >
            ⚡
          </button>
          <button
            onClick={onResetSession}
            title="Reset session stats"
            style={{
              width: 28, height: 28, borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border)', background: 'transparent',
              color: 'var(--text-muted)', cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 14, transition: 'all 0.2s',
            }}
          >
            ↺
          </button>
        </div>
      </div>

      {/* ── Middle: Stats Grid ── */}
      <div style={{
        display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12,
        marginBottom: 16, flex: 1,
      }}>
        {/* Pomodoros */}
        <div style={{
          background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border)',
          borderRadius: 'var(--radius-md)', padding: '12px 10px',
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        }}>
          <div style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1 }}>
            {pomodorosCompleted}
          </div>
          <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', marginTop: 4, letterSpacing: '0.05em' }}>
            POMODOROS
          </div>
        </div>

        {/* Focus time */}
        <div style={{
          background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border)',
          borderRadius: 'var(--radius-md)', padding: '12px 10px',
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        }}>
          <div style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1 }}>
            {totalFocusMs > 0 ? msToHM(totalFocusMs) : '—'}
          </div>
          <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', marginTop: 4, letterSpacing: '0.05em' }}>
            FOCUS TIME
          </div>
        </div>

        {/* Session length */}
        <div style={{
          background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border)',
          borderRadius: 'var(--radius-md)', padding: '12px 10px',
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        }}>
          <div style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1 }}>
            {sessionMins > 0 ? `${sessionMins}m` : '<1m'}
          </div>
          <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', marginTop: 4, letterSpacing: '0.05em' }}>
            SESSION
          </div>
        </div>
      </div>

      {/* ── Bottom: Presets ── */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 6,
        overflowX: 'auto', paddingBottom: 4,
        scrollbarWidth: 'none', msOverflowStyle: 'none',
      }}>
        <style>{`.presets-scroll::-webkit-scrollbar { display: none; }`}</style>
        <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', letterSpacing: '0.1em', fontWeight: 600, marginRight: 2, flexShrink: 0 }}>
          PRESETS
        </span>

        {presets.map((p) => (
          <div
            key={p.id}
            style={{ position: 'relative', display: 'inline-flex', flexShrink: 0 }}
            onMouseEnter={() => setHoverPreset(p.id)}
            onMouseLeave={() => setHoverPreset(null)}
          >
            <button
              onClick={() => !disabled && onSelectPreset(p)}
              disabled={disabled}
              style={{
                padding: '4px 12px', fontSize: '0.72rem', fontWeight: 500,
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-full)',
                background: hoverPreset === p.id ? 'rgba(124,58,237,0.15)' : 'var(--bg-surface)',
                color: hoverPreset === p.id ? 'var(--accent-violet)' : 'var(--text-secondary)',
                cursor: disabled ? 'not-allowed' : 'pointer',
                transition: 'all 0.15s',
                opacity: disabled ? 0.5 : 1,
                paddingRight: hoverPreset === p.id ? 24 : 12,
              }}
            >
              {p.name}
            </button>
            {hoverPreset === p.id && (
              <button
                onClick={(e) => { e.stopPropagation(); onRemovePreset(p.id); }}
                style={{
                  position: 'absolute', right: 6, top: '50%', transform: 'translateY(-50%)',
                  background: 'none', border: 'none', color: 'var(--text-muted)',
                  cursor: 'pointer', fontSize: 11, padding: 0, lineHeight: 1,
                }}
              >
                ✕
              </button>
            )}
          </div>
        ))}

        {/* Add preset button */}
        <button
          onClick={() => setShowAddForm(v => !v)}
          style={{
            padding: '4px 10px', fontSize: '0.72rem', flexShrink: 0,
            border: '1px dashed var(--border)',
            borderRadius: 'var(--radius-full)',
            background: 'transparent',
            color: 'var(--text-muted)',
            cursor: 'pointer', transition: 'all 0.15s',
          }}
        >
          + Add
        </button>
      </div>

      {/* Inline add form */}
      {showAddForm && (
        <AddPresetForm
          onAdd={onAddPreset}
          onClose={() => setShowAddForm(false)}
        />
      )}
    </div>
  );
}
