'use client';

import { useCallback, useRef } from 'react';

/**
 * Returns a `playChime()` function that synthesises a short bell-like sound
 * using the Web Audio API. No external files needed.
 *
 * @param enabled  When false, playChime() is a no-op.
 */
export function useSound(enabled: boolean) {
  const ctxRef = useRef<AudioContext | null>(null);

  const getCtx = useCallback((): AudioContext | null => {
    if (typeof window === 'undefined') return null;
    if (!ctxRef.current) {
      ctxRef.current = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    }
    return ctxRef.current;
  }, []);

  /** Play a three-note ascending chime (C5 → E5 → G5). */
  const playChime = useCallback(() => {
    if (!enabled) return;
    const ctx = getCtx();
    if (!ctx) return;

    const notes = [523.25, 659.25, 783.99]; // C5, E5, G5
    notes.forEach((freq, i) => {
      const t = ctx.currentTime + i * 0.18;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.35, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.7);

      osc.start(t);
      osc.stop(t + 0.72);
    });
  }, [enabled, getCtx]);

  return { playChime };
}
