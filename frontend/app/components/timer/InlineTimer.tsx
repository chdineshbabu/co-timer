'use client';

import { useState } from 'react';
import type { TimerStatus, TimerMode } from '../../lib/useCoTimer';

interface CircularTimerProps {
  elapsed:          number;
  duration:         number;
  status:           TimerStatus;
  mode:             TimerMode;
  disabled:         boolean;
  onToggle:         () => void;
  onReset:          () => void;
  onModeChange:     (mode: TimerMode) => void;
  onCustomDuration: (ms: number) => void;
}

const MODES: { key: TimerMode; label: string }[] = [
  { key: 'pomodoro',    label: '🍅 25 min' },
  { key: 'short_break', label: '☕ 5 min'  },
  { key: 'stopwatch',   label: '⏱ Watch'  },
  { key: 'custom',      label: '⚙ Custom' },
];

function msToDisplay(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const mm = String(Math.floor(total / 60)).padStart(2, '0');
  const ss = String(total % 60).padStart(2, '0');
  return { mm, ss, full: `${mm}:${ss}` };
}

export function InlineTimer({
  elapsed, duration, status, mode,
  disabled, onToggle, onReset, onModeChange, onCustomDuration,
}: CircularTimerProps) {
  const [customMin, setCustomMin] = useState(25);

  const isStopwatch = mode === 'stopwatch' || duration === 0;
  const isRunning   = status === 'running';
  const isFinished  = status === 'finished';

  const displayMs   = isStopwatch ? elapsed : Math.max(0, duration - elapsed);
  const { mm, ss }  = msToDisplay(displayMs);

  const progress = (!isStopwatch && duration > 0) ? Math.min(1, elapsed / duration) : 0;

  // Colour ramp: violet → amber → red
  let accentColor    = '#7c3aed';
  let accentColorRgb = '124,58,237';
  if (progress > 0.75) { accentColor = '#ef4444'; accentColorRgb = '239,68,68'; }
  else if (progress > 0.5) { accentColor = '#f59e0b'; accentColorRgb = '245,158,11'; }

  // ── Large SVG arc ──────────────────────────────────────────────────────────
  const SIZE = 240;           // SVG viewport
  const CX   = SIZE / 2;
  const CY   = SIZE / 2;
  const R    = 100;           // track radius
  const STROKE_W  = 8;
  const circumference = 2 * Math.PI * R;
  const dashOffset    = circumference * (1 - progress);

  const statusLabel = isRunning  ? 'RUNNING'
    : status === 'paused'        ? 'PAUSED'
    : isFinished                 ? 'DONE ✓'
    :                              'READY';

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: 20,
      width: '100%',
    }}>

      {/* ── Circular timer face ── */}
      <div style={{ position: 'relative', width: SIZE, height: SIZE }}>

        {/* Outer glow when running */}
        {isRunning && (
          <div style={{
            position: 'absolute',
            inset: -16,
            borderRadius: '50%',
            background: `radial-gradient(circle, rgba(${accentColorRgb},0.12) 0%, transparent 70%)`,
            pointerEvents: 'none',
            transition: 'all 0.8s ease',
          }} />
        )}

        <svg width={SIZE} height={SIZE} style={{ display: 'block' }}>
          {/* Background track ring */}
          <circle
            cx={CX} cy={CY} r={R}
            fill="none"
            stroke="rgba(255,255,255,0.06)"
            strokeWidth={STROKE_W}
          />

          {/* Inner filled circle (dark well) */}
          <circle
            cx={CX} cy={CY} r={R - STROKE_W / 2 - 2}
            fill="#0d0d14"
          />

          {/* Progress arc */}
          {!isStopwatch && duration > 0 && (
            <circle
              cx={CX} cy={CY} r={R}
              fill="none"
              stroke={accentColor}
              strokeWidth={STROKE_W}
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              transform={`rotate(-90 ${CX} ${CY})`}
              style={{
                transition: 'stroke-dashoffset 0.4s ease, stroke 0.8s ease',
                filter: `drop-shadow(0 0 8px ${accentColor}aa)`,
              }}
            />
          )}

          {/* Pulse dot at arc head (when running) */}
          {isRunning && !isStopwatch && duration > 0 && (() => {
            const angle = (progress * 360 - 90) * (Math.PI / 180);
            const dx = CX + R * Math.cos(angle);
            const dy = CY + R * Math.sin(angle);
            return (
              <circle
                cx={dx} cy={dy} r={5}
                fill={accentColor}
                style={{ filter: `drop-shadow(0 0 6px ${accentColor})` }}
              />
            );
          })()}
        </svg>

        {/* Time display inside circle */}
        <div style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 2,
          pointerEvents: 'none',
        }}>
          {/* MM:SS */}
          <div style={{
            fontFamily: 'var(--font-geist-mono), monospace',
            fontSize: '3.2rem',
            fontWeight: 700,
            letterSpacing: '-2px',
            lineHeight: 1,
            color: isRunning ? '#fff' : 'rgba(255,255,255,0.85)',
            transition: 'color 0.4s ease',
            display: 'flex',
            alignItems: 'baseline',
            gap: 0,
          }}>
            <span>{mm}</span>
            <span style={{
              color: isRunning ? accentColor : 'rgba(255,255,255,0.4)',
              transition: 'color 0.4s ease',
              animation: isRunning ? 'colon-blink 1s step-start infinite' : 'none',
            }}>:</span>
            <span>{ss}</span>
          </div>

          {/* Status badge */}
          <div style={{
            fontSize: '0.65rem',
            fontWeight: 700,
            letterSpacing: '0.2em',
            color: isRunning ? accentColor : 'rgba(255,255,255,0.3)',
            transition: 'color 0.4s ease',
            marginTop: 4,
          }}>
            {statusLabel}
          </div>
        </div>

        {/* Pulse ring when running */}
        {isRunning && (
          <div style={{
            position: 'absolute',
            inset: -8,
            borderRadius: '50%',
            border: `1.5px solid ${accentColor}33`,
            animation: 'pulse-ring 2.5s ease-out infinite',
            pointerEvents: 'none',
          }} />
        )}
      </div>

      {/* ── Mode selector ── */}
      <div style={{
        display: 'flex',
        gap: 4,
        padding: 4,
        background: 'rgba(255,255,255,0.04)',
        borderRadius: 'var(--radius-full)',
        border: '1px solid var(--border)',
      }}>
        {MODES.map((m) => (
          <button
            key={m.key}
            onClick={() => onModeChange(m.key)}
            disabled={disabled}
            style={{
              padding: '6px 14px',
              fontSize: '0.73rem',
              fontWeight: 500,
              border: 'none',
              borderRadius: 'var(--radius-full)',
              cursor: disabled ? 'not-allowed' : 'pointer',
              transition: 'all 0.2s ease',
              background: mode === m.key
                ? 'linear-gradient(135deg, #7c3aed, #5b21b6)'
                : 'transparent',
              color: mode === m.key ? '#fff' : 'var(--text-muted)',
              boxShadow: mode === m.key ? '0 0 16px rgba(124,58,237,0.45)' : 'none',
              whiteSpace: 'nowrap',
              opacity: disabled ? 0.5 : 1,
            }}
          >
            {m.label}
          </button>
        ))}
      </div>

      {/* ── Custom duration slider (appears when Custom selected) ── */}
      {mode === 'custom' && (
        <div style={{
          display: 'flex', alignItems: 'center', gap: 10,
          padding: '8px 14px',
          background: 'rgba(255,255,255,0.03)',
          borderRadius: 'var(--radius-md)',
          border: '1px solid var(--border)',
          width: '100%',
          maxWidth: 340,
          animation: 'fade-in 0.2s ease',
        }}>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
            Duration
          </span>
          <input
            type="range" min={1} max={180} value={customMin}
            onChange={(e) => setCustomMin(Number(e.target.value))}
            style={{ flex: 1, accentColor: '#7c3aed' }}
          />
          <span style={{
            minWidth: 44, textAlign: 'center',
            fontSize: '0.8rem', color: 'var(--text-secondary)',
            fontFamily: 'var(--font-geist-mono)',
          }}>
            {customMin}m
          </span>
          <button
            onClick={() => onCustomDuration(customMin * 60 * 1000)}
            disabled={disabled}
            style={{
              padding: '4px 14px', fontSize: '0.75rem', fontWeight: 600,
              background: '#7c3aed', color: '#fff',
              border: 'none', borderRadius: 'var(--radius-full)',
              cursor: disabled ? 'not-allowed' : 'pointer',
            }}
          >
            Set
          </button>
        </div>
      )}

      {/* ── Controls: Reset + Start/Pause ── */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        {/* Reset */}
        <button
          onClick={onReset}
          disabled={disabled}
          style={{
            display: 'flex', alignItems: 'center', gap: 6,
            padding: '8px 18px',
            background: 'transparent',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius-full)',
            color: 'var(--text-muted)',
            fontSize: '0.82rem',
            fontWeight: 500,
            cursor: disabled ? 'not-allowed' : 'pointer',
            opacity: disabled ? 0.4 : 1,
            transition: 'all 0.2s ease',
          }}
          onMouseEnter={e => {
            if (!disabled) {
              e.currentTarget.style.borderColor = 'var(--border-hover)';
              e.currentTarget.style.color = 'var(--text-primary)';
            }
          }}
          onMouseLeave={e => {
            e.currentTarget.style.borderColor = 'var(--border)';
            e.currentTarget.style.color = 'var(--text-muted)';
          }}
        >
          <span style={{ fontSize: 15 }}>↺</span> Reset
        </button>

        {/* Start / Pause — large CTA */}
        <button
          onClick={onToggle}
          disabled={disabled}
          style={{
            display: 'flex', alignItems: 'center', gap: 8,
            padding: '10px 36px',
            borderRadius: 'var(--radius-full)',
            border: isRunning ? '1px solid var(--border)' : 'none',
            cursor: disabled ? 'not-allowed' : 'pointer',
            fontWeight: 700,
            fontSize: '0.95rem',
            background: disabled
              ? 'rgba(255,255,255,0.06)'
              : isRunning
                ? 'rgba(255,255,255,0.07)'
                : `linear-gradient(135deg, #7c3aed, #5b21b6)`,
            color: disabled ? 'var(--text-muted)' : '#fff',
            boxShadow: (!disabled && !isRunning)
              ? '0 0 32px rgba(124,58,237,0.5), inset 0 1px 0 rgba(255,255,255,0.15)'
              : 'none',
            transition: 'all 0.25s ease',
            opacity: disabled ? 0.5 : 1,
            letterSpacing: '0.02em',
          }}
          onMouseEnter={e => {
            if (!disabled && !isRunning) e.currentTarget.style.boxShadow = '0 0 48px rgba(124,58,237,0.7), inset 0 1px 0 rgba(255,255,255,0.15)';
          }}
          onMouseLeave={e => {
            if (!disabled && !isRunning) e.currentTarget.style.boxShadow = '0 0 32px rgba(124,58,237,0.5), inset 0 1px 0 rgba(255,255,255,0.15)';
          }}
        >
          {disabled ? 'Hold on…'
            : isRunning ? <><span style={{ fontSize: 14 }}>⏸</span> Pause</>
            : <><span style={{ fontSize: 14 }}>▶</span> {status === 'paused' ? 'Resume' : 'Start'}</>
          }
        </button>
      </div>
    </div>
  );
}
