'use client';

import { useRef, useCallback } from 'react';
import type { PresenceContext } from '../lib/useCoTimer';

interface SharedNotesProps {
  value:         string;
  onChange:      (text: string) => void;
  peerTyping:    boolean;   // true when remote peer is typing in notes
  onPresence:    (ctx: PresenceContext) => void;
}

export function SharedNotes({ value, onChange, peerTyping, onPresence }: SharedNotesProps) {
  const debounceRef  = useRef<ReturnType<typeof setTimeout> | null>(null);
  const presenceRef  = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isTypingRef  = useRef(false);

  const handleChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const text = e.target.value;

    // Debounced note sync
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      onChange(text);
    }, 300);

    // Presence: start typing
    if (!isTypingRef.current) {
      isTypingRef.current = true;
      onPresence('notes');
    }
    if (presenceRef.current) clearTimeout(presenceRef.current);
    presenceRef.current = setTimeout(() => {
      isTypingRef.current = false;
      onPresence(null);
    }, 2000);
  }, [onChange, onPresence]);

  const handleBlur = useCallback(() => {
    if (isTypingRef.current) {
      isTypingRef.current = false;
      if (presenceRef.current) clearTimeout(presenceRef.current);
      onPresence(null);
    }
  }, [onPresence]);

  return (
    <div style={{
      width: '100%',
      height: '100%',
      background: 'var(--bg-elevated)',
      border: '1px solid var(--border)',
      borderRadius: 'var(--radius-lg)',
      overflow: 'hidden',
      display: 'flex',
      flexDirection: 'column',
    }}>
      {/* Header */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 8,
        padding: '16px 20px 12px',
        borderBottom: '1px solid var(--border)',
        background: 'rgba(255,255,255,0.01)',
        flexShrink: 0,
      }}>
        <span style={{ fontSize: '1.2rem' }}>📝</span>
        <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-primary)' }}>
          Shared Notes
        </span>

        {/* Peer typing indicator */}
        {peerTyping ? (
          <span style={{
            marginLeft: 'auto',
            display: 'flex', alignItems: 'center', gap: 5,
            fontSize: '0.65rem', color: 'var(--accent-amber)',
            animation: 'fade-in 0.2s ease',
          }}>
            <span style={{ display: 'flex', gap: 2 }}>
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  style={{
                    width: 4, height: 4, borderRadius: '50%',
                    background: 'var(--accent-amber)',
                    display: 'inline-block',
                    animation: `typing-dot 1.2s ease-in-out ${i * 0.2}s infinite`,
                  }}
                />
              ))}
            </span>
            editing
          </span>
        ) : (
          <span style={{
            fontSize: '0.63rem', color: 'var(--accent-cyan)',
            padding: '1px 7px', borderRadius: 'var(--radius-full)',
            background: 'rgba(6,182,212,0.08)', border: '1px solid rgba(6,182,212,0.2)',
            marginLeft: 'auto',
          }}>
            synced
          </span>
        )}
      </div>

      {/* Textarea */}
      <textarea
        placeholder="Jot down goals, links, ideas… both of you can edit."
        defaultValue={value}
        key={value}
        onChange={handleChange}
        onBlur={handleBlur}
        style={{
          flex: 1,
          width: '100%',
          padding: '16px 20px',
          background: 'transparent',
          color: 'var(--text-primary)',
          border: 'none',
          outline: 'none',
          resize: 'none',
          fontSize: '0.85rem',
          fontFamily: 'inherit',
          lineHeight: 1.6,
          display: 'block',
        }}
      />
    </div>
  );
}
