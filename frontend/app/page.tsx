'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

function generateRoomId(): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  return Array.from({ length: 8 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
}

export default function HomePage() {
  const router = useRouter();
  const [joinId, setJoinId] = useState('');
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState('');

  function handleCreate() {
    const id = generateRoomId();
    router.push(`/room/${id}`);
  }

  function handleJoin(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    const raw = joinId.trim();
    if (!raw) { setError('Please enter a room ID or URL.'); return; }
    // Accept full URLs or just the ID
    const id = raw.includes('/') ? raw.split('/').pop()! : raw;
    if (!/^[a-z0-9]{4,16}$/.test(id)) {
      setError('Invalid room ID format.');
      return;
    }
    setJoining(true);
    router.push(`/room/${id}`);
  }

  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-4 relative overflow-hidden">
      {/* Background glows */}
      <div style={{
        position: 'absolute', inset: 0, pointerEvents: 'none',
        background: 'radial-gradient(ellipse 60% 50% at 30% 40%, rgba(124,58,237,0.12) 0%, transparent 60%), radial-gradient(ellipse 50% 40% at 70% 60%, rgba(6,182,212,0.10) 0%, transparent 60%)',
      }} />

      <div className="relative z-10 w-full max-w-lg text-center slide-up">
        {/* Icon */}
        <div style={{
          display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
          width: 72, height: 72, borderRadius: '50%',
          background: 'linear-gradient(135deg, rgba(124,58,237,0.2), rgba(6,182,212,0.2))',
          border: '1px solid rgba(124,58,237,0.3)',
          marginBottom: 24,
          fontSize: 32,
        }}>
          ⏱
        </div>

        {/* Title */}
        <h1 className="gradient-text" style={{ fontSize: 'clamp(2.5rem, 6vw, 4rem)', fontWeight: 800, letterSpacing: '-0.03em', marginBottom: 12 }}>
          Co-Timer
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '1.1rem', lineHeight: 1.6, marginBottom: 48 }}>
          Stay in sync with a friend. Share a timer,<br />
          chat in real-time, and keep each other productive.
        </p>

        {/* Create room */}
        <button className="btn-primary" style={{ width: '100%', padding: '16px', fontSize: '1rem', marginBottom: 16 }} onClick={handleCreate}>
          <span>✦</span>
          Create a Room
        </button>

        {/* Divider */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, margin: '8px 0 16px' }}>
          <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
          <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>or join existing</span>
          <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
        </div>

        {/* Join room */}
        <form onSubmit={handleJoin} style={{ display: 'flex', gap: 8 }}>
          <input
            className="input-base"
            placeholder="Room ID or URL…"
            value={joinId}
            onChange={(e) => setJoinId(e.target.value)}
          />
          <button
            type="submit"
            className="btn-secondary"
            style={{ whiteSpace: 'nowrap', padding: '12px 20px' }}
            disabled={joining}
          >
            Join
          </button>
        </form>
        {error && (
          <p style={{ color: 'var(--accent-red)', fontSize: '0.85rem', marginTop: 8 }}>{error}</p>
        )}

        {/* Features */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12, marginTop: 48 }}>
          {[
            { icon: '🔄', label: 'Synced Timer', desc: 'Start, pause & reset together' },
            { icon: '💬', label: 'Live Chat',    desc: 'Message each other instantly' },
            { icon: '📝', label: 'Shared Notes', desc: 'Collaborate in real-time' },
          ].map((f) => (
            <div key={f.label} className="glass-card" style={{ padding: '16px 12px', textAlign: 'center' }}>
              <div style={{ fontSize: 22, marginBottom: 6 }}>{f.icon}</div>
              <div style={{ fontWeight: 600, fontSize: '0.85rem', marginBottom: 4 }}>{f.label}</div>
              <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem', lineHeight: 1.4 }}>{f.desc}</div>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
