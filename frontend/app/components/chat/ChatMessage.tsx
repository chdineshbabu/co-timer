'use client';

import type { ChatMessage } from '../../lib/useCoTimer';

interface ChatMessageBubbleProps {
  message: ChatMessage;
  isMine:  boolean;
}

function timeAgo(timestamp: number): string {
  const diffSec = Math.floor((Date.now() - timestamp) / 1000);
  if (diffSec < 10)  return 'just now';
  if (diffSec < 60)  return `${diffSec}s ago`;
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  return new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function ChatMessageBubble({ message, isMine }: ChatMessageBubbleProps) {
  return (
    <div
      className="fade-in"
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: isMine ? 'flex-end' : 'flex-start',
      }}
    >
      <div style={{
        maxWidth: '80%',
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
      <div style={{
        fontSize: '0.68rem', color: 'var(--text-muted)',
        marginTop: 3, paddingInline: 4,
      }}>
        {isMine ? 'You' : 'Friend'} · {timeAgo(message.timestamp)}
      </div>
    </div>
  );
}
