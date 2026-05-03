'use client';

import { useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import { useAuth } from './lib/AuthContext';
import { AuthModal } from './components/auth/AuthModal';
import { toast } from 'react-hot-toast';

export default function HomePage() {
  const router = useRouter();
  const { token, username, logout, isLoading } = useAuth();
  
  const [joinId, setJoinId] = useState('');
  const [joining, setJoining] = useState(false);
  const [showAuth, setShowAuth] = useState(false);
  const [recentSessions, setRecentSessions] = useState<{roomId: string, lastJoinedAt: string}[]>([]);
  const [host, setHost] = useState('localhost:3000');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setHost(window.location.host);
    }
  }, []);

  useEffect(() => {
    if (token) {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
      fetch(`${apiUrl}/api/auth/recent`, {
        headers: { 'Authorization': `Bearer ${token}` }
      })
        .then(r => r.json())
        .then(d => {
          if (d.sessions) setRecentSessions(d.sessions);
        })
        .catch(err => console.error('Failed to fetch recent sessions', err));
    }
  }, [token]);

  function handleJoin(e: React.FormEvent) {
    e.preventDefault();
    const raw = joinId.trim();
    if (!raw) {
      toast.error('Please enter a username or URL.');
      return;
    }
    
    // Accept full URLs or just the username
    const id = raw.includes('/') ? raw.split('/').pop()! : raw;
    if (id.length < 3) {
      toast.error('Invalid username format.');
      return;
    }
    
    if (!token) {
      setShowAuth(true);
      return;
    }
    
    setJoining(true);
    router.push(`/room/${id.toLowerCase()}`);
  }

  function handleCopyLink() {
    if (!username) return;
    const url = `${window.location.origin}/room/${username}`;
    navigator.clipboard.writeText(url);
    toast.success('Room link copied to clipboard!');
  }

  if (isLoading) return null; // or a spinner

  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-4 relative overflow-hidden">
      {/* Background glows */}
      <div style={{
        position: 'absolute', inset: 0, pointerEvents: 'none',
        background: 'radial-gradient(ellipse 60% 50% at 30% 40%, rgba(124,58,237,0.12) 0%, transparent 60%), radial-gradient(ellipse 50% 40% at 70% 60%, rgba(6,182,212,0.10) 0%, transparent 60%)',
      }} />

      {/* Auth Modal Overlay */}
      {showAuth && <AuthModal onAuthSuccess={() => setShowAuth(false)} />}

      {/* Header Auth Controls */}
      <div style={{ position: 'absolute', top: 20, right: 24, zIndex: 50 }}>
        {token ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Logged in as <strong style={{ color: 'white' }}>{username}</strong></span>
            <button
              onClick={() => {
                logout();
                toast.success('Logged out successfully');
              }}
              style={{
                background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border)',
                padding: '6px 12px', borderRadius: 'var(--radius-full)', fontSize: '0.8rem',
                color: 'var(--text-secondary)', cursor: 'pointer', transition: 'all 0.2s'
              }}
            >
              Log Out
            </button>
          </div>
        ) : (
          <button
            onClick={() => setShowAuth(true)}
            style={{
              background: 'linear-gradient(135deg, #7c3aed, #5b21b6)', border: 'none',
              padding: '8px 16px', borderRadius: 'var(--radius-full)', fontSize: '0.85rem', fontWeight: 600,
              color: 'white', cursor: 'pointer', transition: 'all 0.2s', boxShadow: '0 4px 12px rgba(124,58,237,0.3)'
            }}
          >
            Log In / Sign Up
          </button>
        )}
      </div>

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

        {token ? (
          <div style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: 24 }}>
            <button
              className="btn-primary"
              style={{ width: '100%', padding: '16px', fontSize: '1rem', marginBottom: 16 }}
              onClick={() => router.push(`/room/${username}`)}
            >
              <span>✦</span> Enter My Room
            </button>
            <p 
              onClick={handleCopyLink}
              style={{ fontSize: '0.8rem', color: 'var(--text-muted)', cursor: 'pointer' }}
              title="Click to copy"
            >
              Share <strong style={{ color: 'white' }}>{host}/room/{username}</strong> with a friend. 📋
            </p>

            {recentSessions.length > 0 && (
              <div style={{ marginTop: 24, textAlign: 'left' }}>
                <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)', letterSpacing: '0.05em', marginBottom: 12 }}>RECENTLY JOINED SESSIONS</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {recentSessions.map((s) => (
                    <div
                      key={s.roomId}
                      onClick={() => router.push(`/room/${s.roomId}`)}
                      style={{
                        padding: '12px 16px', background: 'var(--bg-surface)', border: '1px solid var(--border)',
                        borderRadius: 'var(--radius-md)', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                        cursor: 'pointer', transition: 'all 0.15s'
                      }}
                      onMouseEnter={(e) => e.currentTarget.style.borderColor = 'var(--accent-violet)'}
                      onMouseLeave={(e) => e.currentTarget.style.borderColor = 'var(--border)'}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ fontSize: '1rem' }}>👋</span>
                        <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{s.roomId}'s Room</span>
                      </div>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        {new Date(s.lastJoinedAt).toLocaleDateString()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <button className="btn-primary" style={{ width: '100%', padding: '16px', fontSize: '1rem', marginBottom: 16 }} onClick={() => setShowAuth(true)}>
            <span>✦</span>
            Get Started
          </button>
        )}

        {/* Divider */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, margin: '24px 0 16px' }}>
          <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
          <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>or join existing</span>
          <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
        </div>

        {/* Join room */}
        <form onSubmit={handleJoin} style={{ display: 'flex', gap: 8 }}>
          <input
            className="input-base"
            placeholder="Friend's username…"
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

      </div>
    </main>
  );
}
