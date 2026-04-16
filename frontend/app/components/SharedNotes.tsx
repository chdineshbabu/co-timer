'use client';

import { useRef, useCallback } from 'react';

interface SharedNotesProps {
  value:    string;
  onChange: (text: string) => void;
}

export function SharedNotes({ value, onChange }: SharedNotesProps) {
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const text = e.target.value;
    // Fire to parent immediately for local state, debounce WS send
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      onChange(text);
    }, 300);
  }, [onChange]);

  return (
    <div style={{ width: '100%' }}>
      <div style={{
        display: 'flex', alignItems: 'center', gap: 8,
        marginBottom: 8,
      }}>
        <span style={{ fontSize: '0.8rem' }}>📝</span>
        <span style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
          Shared Notes
        </span>
        <span style={{
          fontSize: '0.68rem', color: 'var(--accent-cyan)',
          padding: '1px 8px', borderRadius: 'var(--radius-full)',
          background: 'rgba(6,182,212,0.08)', border: '1px solid rgba(6,182,212,0.2)',
        }}>
          synced
        </span>
      </div>
      <textarea
        className="input-base"
        placeholder="Jot down goals, links, ideas… both of you can edit."
        defaultValue={value}
        key={value} // re-render when server sends a new value (from peer)
        onChange={handleChange}
        rows={4}
        style={{ width: '100%' }}
      />
    </div>
  );
}
