'use client';

import { useState } from 'react';
import type { TimerStatus, TimerMode } from '../../lib/useCoTimer';

interface TimerControlsProps {
  status:           TimerStatus;
  mode:             TimerMode;
  duration:         number;
  disabled:         boolean;
  onToggle:         () => void;
  onReset:          () => void;
  onModeChange:     (mode: TimerMode) => void;
  onCustomDuration: (ms: number) => void;
}

const MODES: { key: TimerMode; label: string; ms: number }[] = [
  { key: 'pomodoro',    label: '🍅 25 min',  ms: 25 * 60 * 1000 },
  { key: 'short_break', label: '☕ 5 min',   ms:  5 * 60 * 1000 },
  { key: 'stopwatch',   label: '⏱ Stopwatch', ms: 0 },
  { key: 'custom',      label: '⚙ Custom',   ms: 0 },
];

export function TimerControls({
  status, mode, duration, disabled,
  onToggle, onReset, onModeChange, onCustomDuration,
}: TimerControlsProps) {
  const [customMin, setCustomMin] = useState(25);
  const isRunning = status === 'running';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 20, width: '100%', maxWidth: 480 }}>
      {/* Mode selector */}
      <div style={{
        display: 'flex', gap: 6, padding: 4,
        background: 'var(--bg-elevated)', borderRadius: 'var(--radius-full)',
        border: '1px solid var(--border)',
      }}>
        {MODES.map((m) => (
          <button
            key={m.key}
            onClick={() => onModeChange(m.key)}
            disabled={disabled}
            style={{
              padding: '7px 14px', fontSize: '0.8rem', fontWeight: 500,
              border: 'none', borderRadius: 'var(--radius-full)', cursor: 'pointer',
              transition: 'all 0.2s ease',
              background: mode === m.key ? 'var(--accent-violet)' : 'transparent',
              color: mode === m.key ? '#fff' : 'var(--text-secondary)',
              boxShadow: mode === m.key ? 'var(--shadow-glow-violet)' : 'none',
            }}
          >
            {m.label}
          </button>
        ))}
      </div>

      {/* Custom duration input */}
      {mode === 'custom' && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }} className="fade-in">
          <input
            type="range" min={1} max={120} value={customMin}
            onChange={(e) => setCustomMin(Number(e.target.value))}
            style={{ flex: 1, accentColor: 'var(--accent-violet)' }}
          />
          <span style={{ minWidth: 60, textAlign: 'right', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            {customMin} min
          </span>
          <button
            className="btn-secondary"
            style={{ padding: '6px 14px', fontSize: '0.8rem' }}
            onClick={() => onCustomDuration(customMin * 60 * 1000)}
            disabled={disabled}
          >
            Set
          </button>
        </div>
      )}

      {/* Main controls */}
      <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
        {/* Reset */}
        <button
          className="btn-ghost"
          onClick={onReset}
          disabled={disabled}
          style={{ padding: '10px 20px' }}
          title="Reset timer"
        >
          ↺ Reset
        </button>

        {/* Start / Pause */}
        <button
          className="btn-primary"
          onClick={onToggle}
          disabled={disabled}
          style={{
            padding: '14px 40px', fontSize: '1rem',
            minWidth: 160,
            background: isRunning
              ? 'linear-gradient(135deg, #1e1e2e, #2d2d3a)'
              : 'linear-gradient(135deg, var(--accent-violet), #5b21b6)',
            border: isRunning ? '1px solid var(--border)' : 'none',
          }}
        >
          {disabled ? (
            <span style={{ opacity: 0.5 }}>Connecting…</span>
          ) : isRunning ? (
            <><span>⏸</span> Pause</>
          ) : (
            <><span>▶</span> {status === 'paused' ? 'Resume' : 'Start'}</>
          )}
        </button>
      </div>
    </div>
  );
}
