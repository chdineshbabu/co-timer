'use client';

import type { TimerStatus, TimerMode } from '../../lib/useCoTimer';

interface TimerDisplayProps {
  elapsed:  number;   // ms elapsed
  duration: number;   // ms total (0 = stopwatch)
  status:   TimerStatus;
  mode:     TimerMode;
}

function msToDisplay(ms: number): { mm: string; ss: string } {
  const total = Math.floor(ms / 1000);
  const mm    = String(Math.floor(total / 60)).padStart(2, '0');
  const ss    = String(total % 60).padStart(2, '0');
  return { mm, ss };
}

export function TimerDisplay({ elapsed, duration, status, mode }: TimerDisplayProps) {
  const isStopwatch = mode === 'stopwatch' || duration === 0;

  // For countdown: show remaining; for stopwatch: show elapsed
  const displayMs = isStopwatch ? elapsed : Math.max(0, duration - elapsed);
  const { mm, ss } = msToDisplay(displayMs);

  // Progress 0→1
  const progress = isStopwatch
    ? 0   // no ring for stopwatch
    : duration > 0 ? Math.min(1, elapsed / duration) : 0;

  // Color based on remaining time
  const pct = isStopwatch ? 0 : progress;
  let ringColor = '#7c3aed';
  if (pct > 0.75) ringColor = '#ef4444';
  else if (pct > 0.5) ringColor = '#f59e0b';

  // SVG ring
  const R = 110;
  const circumference = 2 * Math.PI * R;
  const strokeDashoffset = circumference * (1 - progress);

  return (
    <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      {/* Outer glow */}
      <div style={{
        position: 'absolute', inset: -20,
        borderRadius: '50%',
        background: `radial-gradient(circle, ${ringColor}22 0%, transparent 70%)`,
        transition: 'background 1s ease',
        pointerEvents: 'none',
      }} />

      <svg width={280} height={280} style={{ overflow: 'visible' }}>
        {/* Background track */}
        <circle
          cx={140} cy={140} r={R}
          fill="none"
          stroke="rgba(255,255,255,0.06)"
          strokeWidth={8}
        />
        {/* Progress arc */}
        {!isStopwatch && (
          <circle
            cx={140} cy={140} r={R}
            fill="none"
            stroke={ringColor}
            strokeWidth={8}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            transform="rotate(-90 140 140)"
            style={{ transition: 'stroke-dashoffset 0.5s ease, stroke 0.8s ease', filter: `drop-shadow(0 0 8px ${ringColor})` }}
          />
        )}

        {/* Time text */}
        <text
          x={140} y={134}
          textAnchor="middle"
          fontFamily="var(--font-geist-mono), monospace"
          fontSize={56}
          fontWeight={700}
          fill="white"
          letterSpacing="-2"
        >
          {mm}:{ss}
        </text>

        {/* Status label */}
        <text
          x={140} y={168}
          textAnchor="middle"
          fontFamily="var(--font-geist-sans), sans-serif"
          fontSize={13}
          fill="rgba(148,163,184,0.8)"
          letterSpacing="2"
        >
          {status === 'running' ? 'RUNNING' : status === 'paused' ? 'PAUSED' : status === 'finished' ? 'DONE' : 'READY'}
        </text>
      </svg>

      {/* Running pulse ring */}
      {status === 'running' && (
        <div style={{
          position: 'absolute', inset: -4,
          borderRadius: '50%',
          border: `2px solid ${ringColor}44`,
          animation: 'pulse-ring 2s infinite',
          pointerEvents: 'none',
        }} />
      )}
    </div>
  );
}
