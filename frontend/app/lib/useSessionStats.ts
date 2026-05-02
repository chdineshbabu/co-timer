'use client';

import { useState, useCallback, useEffect } from 'react';
import type { TimerMode } from './useCoTimer';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface Preset {
  id: string;
  name: string;
  mode: TimerMode;
  durationMs: number;
}

export interface SessionStats {
  pomodorosCompleted: number;
  totalFocusMs: number;    // cumulative focus time this session
  sessionStartedAt: number;
}

// ─── Pomodoro auto-cycle ──────────────────────────────────────────────────────
// focus(25) → short_break(5) → focus → ... → after 4 focus → long_break(15)

const POMODORO_MS    = 25 * 60 * 1000;
const SHORT_BREAK_MS =  5 * 60 * 1000;
const LONG_BREAK_MS  = 15 * 60 * 1000;

function nextPomodoroCycle(
  currentMode: TimerMode,
  pomodorosCompleted: number,
): { mode: TimerMode; durationMs: number } {
  if (currentMode === 'short_break' || currentMode === 'pomodoro') {
    // After a break → start focus
    if (currentMode !== 'pomodoro') {
      return { mode: 'pomodoro', durationMs: POMODORO_MS };
    }
    // After focus → pick break
    const nextCount = pomodorosCompleted + 1;
    if (nextCount % 4 === 0) {
      return { mode: 'short_break', durationMs: LONG_BREAK_MS };   // long break
    }
    return { mode: 'short_break', durationMs: SHORT_BREAK_MS };
  }
  // Custom / stopwatch — just restart same duration
  return { mode: currentMode, durationMs: 0 };
}

// ─── Default presets ──────────────────────────────────────────────────────────

const DEFAULT_PRESETS: Preset[] = [
  { id: 'p-pomodoro',  name: '🍅 Pomodoro',   mode: 'pomodoro',    durationMs: 25 * 60 * 1000 },
  { id: 'p-short',     name: '☕ Short Break', mode: 'short_break', durationMs:  5 * 60 * 1000 },
  { id: 'p-deep-work', name: '🧠 Deep Work',   mode: 'custom',      durationMs: 90 * 60 * 1000 },
  { id: 'p-sprint',    name: '⚡ Sprint',      mode: 'custom',      durationMs: 45 * 60 * 1000 },
];

const STORAGE_KEY_PRESETS = 'co-timer:presets';
const STORAGE_KEY_SOUND   = 'co-timer:sound';
const STORAGE_KEY_AUTO    = 'co-timer:auto-start';

function loadPresets(): Preset[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_PRESETS);
    if (raw) return JSON.parse(raw) as Preset[];
  } catch { /* ignore */ }
  return DEFAULT_PRESETS;
}

function savePresets(p: Preset[]) {
  try { localStorage.setItem(STORAGE_KEY_PRESETS, JSON.stringify(p)); } catch { /* ignore */ }
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useSessionStats() {
  const [stats, setStats] = useState<SessionStats>({
    pomodorosCompleted: 0,
    totalFocusMs: 0,
    sessionStartedAt: Date.now(),
  });

  const [autoStart, setAutoStartRaw] = useState<boolean>(() => {
    try { return localStorage.getItem(STORAGE_KEY_AUTO) !== 'false'; } catch { return true; }
  });

  const [soundEnabled, setSoundEnabledRaw] = useState<boolean>(() => {
    try { return localStorage.getItem(STORAGE_KEY_SOUND) !== 'false'; } catch { return true; }
  });

  const [presets, setPresetsRaw] = useState<Preset[]>(() => {
    if (typeof window === 'undefined') return DEFAULT_PRESETS;
    return loadPresets();
  });

  // Hydrate from localStorage after mount (avoids SSR mismatch)
  useEffect(() => {
    setPresetsRaw(loadPresets());
    try {
      setAutoStartRaw(localStorage.getItem(STORAGE_KEY_AUTO) !== 'false');
      setSoundEnabledRaw(localStorage.getItem(STORAGE_KEY_SOUND) !== 'false');
    } catch { /* ignore */ }
  }, []);

  const toggleAutoStart = useCallback(() => {
    setAutoStartRaw((v) => {
      const next = !v;
      try { localStorage.setItem(STORAGE_KEY_AUTO, String(next)); } catch { /* ignore */ }
      return next;
    });
  }, []);

  const toggleSound = useCallback(() => {
    setSoundEnabledRaw((v) => {
      const next = !v;
      try { localStorage.setItem(STORAGE_KEY_SOUND, String(next)); } catch { /* ignore */ }
      return next;
    });
  }, []);

  /** Called when a focus session finishes. Returns next cycle info. */
  const recordFocusComplete = useCallback((durationMs: number) => {
    setStats((prev) => ({
      ...prev,
      pomodorosCompleted: prev.pomodorosCompleted + 1,
      totalFocusMs: prev.totalFocusMs + durationMs,
    }));
  }, []);

  /** Add a brand-new custom preset. */
  const addPreset = useCallback((name: string, mode: TimerMode, durationMs: number) => {
    const p: Preset = { id: crypto.randomUUID(), name, mode, durationMs };
    setPresetsRaw((prev) => {
      const next = [...prev, p];
      savePresets(next);
      return next;
    });
  }, []);

  /** Remove a preset by id. */
  const removePreset = useCallback((id: string) => {
    setPresetsRaw((prev) => {
      const next = prev.filter((p) => p.id !== id);
      savePresets(next);
      return next;
    });
  }, []);

  const getNextCycle = useCallback(
    (currentMode: TimerMode) => nextPomodoroCycle(currentMode, stats.pomodorosCompleted),
    [stats.pomodorosCompleted],
  );

  const resetSession = useCallback(() => {
    setStats({ pomodorosCompleted: 0, totalFocusMs: 0, sessionStartedAt: Date.now() });
  }, []);

  return {
    stats,
    autoStart,
    soundEnabled,
    presets,
    toggleAutoStart,
    toggleSound,
    recordFocusComplete,
    addPreset,
    removePreset,
    getNextCycle,
    resetSession,
  };
}
