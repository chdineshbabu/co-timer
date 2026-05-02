'use client';

import { useState } from 'react';
import type { ChatMessage } from '../../lib/useCoTimer';

const QUICK_REACTIONS = ['👍', '✅', '🔥', '❤️', '😂', '👀'];

interface ChatMessageBubbleProps {
  message:     ChatMessage;
  isMine:      boolean;
  myPeerId:    string;
  senderName:  string;
  onReact:     (messageId: string, emoji: string) => void;
}

function timeAgo(timestamp: number): string {
  const diffSec = Math.floor((Date.now() - timestamp) / 1000);
  if (diffSec < 10)  return 'just now';
  if (diffSec < 60)  return `${diffSec}s ago`;
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  return new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function ChatMessageBubble({ message, isMine, myPeerId, senderName, onReact }: ChatMessageBubbleProps) {
  const [showPicker, setShowPicker] = useState(false);

  // Flatten reactions: emoji → count, and whether I've reacted
  const reactionEntries = Object.entries(message.reactions ?? {}).map(([emoji, peers]) => ({
    emoji,
    count: peers.size,
    mine: peers.has(myPeerId),
  })).filter(r => r.count > 0);

  return (
    <div
      className="fade-in"
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: isMine ? 'flex-end' : 'flex-start',
        position: 'relative',
      }}
      onMouseEnter={() => setShowPicker(true)}
      onMouseLeave={() => setShowPicker(false)}
    >
      {/* Sender name label */}
      <div style={{
        fontSize: '0.65rem', color: 'var(--text-muted)',
        marginBottom: 3, paddingInline: 4,
        fontWeight: 500,
      }}>
        {senderName}
      </div>

      <div style={{ position: 'relative', maxWidth: '80%' }}>
        {/* Message bubble */}
        <div style={{
          padding: '9px 13px',
          borderRadius: isMine
            ? '16px 16px 4px 16px'
            : '16px 16px 16px 4px',
          background: isMine
            ? 'linear-gradient(135deg, #7c3aed, #5b21b6)'
            : 'var(--bg-elevated)',
          border: isMine ? 'none' : '1px solid var(--border)',
          color: isMine ? '#fff' : 'var(--text-primary)',
          fontSize: '0.875rem',
          lineHeight: 1.5,
          wordBreak: 'break-word',
          boxShadow: isMine ? 'var(--shadow-glow-violet)' : 'none',
        }}>
          {message.text}
        </div>

        {/* Reaction picker — appears on hover */}
        {showPicker && (
          <div style={{
            position: 'absolute',
            [isMine ? 'left' : 'right']: 0,
            bottom: '100%',
            marginBottom: 4,
            display: 'flex',
            gap: 2,
            background: 'var(--bg-elevated)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius-full)',
            padding: '3px 6px',
            boxShadow: '0 4px 16px rgba(0,0,0,0.4)',
            zIndex: 10,
            animation: 'fade-in 0.1s ease',
          }}>
            {QUICK_REACTIONS.map((emoji) => (
              <button
                key={emoji}
                onClick={() => onReact(message.id, emoji)}
                style={{
                  background: 'none', border: 'none',
                  cursor: 'pointer', fontSize: 16,
                  padding: '2px 4px',
                  borderRadius: 'var(--radius-sm)',
                  transition: 'transform 0.1s ease',
                  lineHeight: 1,
                }}
                onMouseEnter={e => { e.currentTarget.style.transform = 'scale(1.3)'; }}
                onMouseLeave={e => { e.currentTarget.style.transform = 'scale(1)'; }}
                title={emoji}
              >
                {emoji}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Reaction badges */}
      {reactionEntries.length > 0 && (
        <div style={{
          display: 'flex', gap: 3, flexWrap: 'wrap',
          marginTop: 4, paddingInline: 4,
          justifyContent: isMine ? 'flex-end' : 'flex-start',
        }}>
          {reactionEntries.map(({ emoji, count, mine }) => (
            <button
              key={emoji}
              onClick={() => onReact(message.id, emoji)}
              style={{
                display: 'flex', alignItems: 'center', gap: 3,
                padding: '1px 7px',
                borderRadius: 'var(--radius-full)',
                background: mine ? 'rgba(124,58,237,0.2)' : 'var(--bg-elevated)',
                border: `1px solid ${mine ? 'rgba(124,58,237,0.5)' : 'var(--border)'}`,
                cursor: 'pointer',
                fontSize: '0.72rem',
                transition: 'all 0.15s',
              }}
            >
              <span style={{ fontSize: 13 }}>{emoji}</span>
              <span style={{ color: mine ? 'var(--accent-violet)' : 'var(--text-muted)', fontWeight: 500 }}>
                {count}
              </span>
            </button>
          ))}
        </div>
      )}

      {/* Timestamp */}
      <div style={{
        fontSize: '0.68rem', color: 'var(--text-muted)',
        marginTop: 3, paddingInline: 4,
      }}>
        {timeAgo(message.timestamp)}
      </div>
    </div>
  );
}
