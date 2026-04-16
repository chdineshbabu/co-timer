'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import type { ChatMessage } from '../../lib/useCoTimer';
import { ChatMessageBubble } from './ChatMessage';

interface ChatWindowProps {
  messages:   ChatMessage[];
  peerId:     string;
  peerCount:  number;
  onSend:     (text: string) => void;
}

export function ChatWindow({ messages, peerId, peerCount, onSend }: ChatWindowProps) {
  const [input, setInput]     = useState('');
  const listEndRef            = useRef<HTMLDivElement>(null);
  const textareaRef           = useRef<HTMLTextAreaElement>(null);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = useCallback(() => {
    const text = input.trim();
    if (!text) return;
    onSend(text);
    setInput('');
    textareaRef.current?.focus();
  }, [input, onSend]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const friendOnline = peerCount >= 2;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Header */}
      <div style={{
        padding: '14px 16px', borderBottom: '1px solid var(--border)',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: '1rem' }}>💬</span>
          <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>Chat</span>
        </div>
        <span style={{
          fontSize: '0.75rem', color: friendOnline ? 'var(--accent-green)' : 'var(--text-muted)',
          padding: '3px 10px', borderRadius: 'var(--radius-full)',
          background: friendOnline ? 'rgba(16,185,129,0.1)' : 'var(--bg-elevated)',
          border: `1px solid ${friendOnline ? 'rgba(16,185,129,0.2)' : 'var(--border)'}`,
        }}>
          {friendOnline ? '● Online' : '○ Waiting'}
        </span>
      </div>

      {/* Messages */}
      <div style={{
        flex: 1, overflowY: 'auto', padding: '12px 12px',
        display: 'flex', flexDirection: 'column', gap: 6,
      }}>
        {messages.length === 0 ? (
          <div style={{
            flex: 1, display: 'flex', flexDirection: 'column',
            alignItems: 'center', justifyContent: 'center', gap: 8,
            color: 'var(--text-muted)', textAlign: 'center', padding: 32,
          }}>
            <div style={{ fontSize: 32 }}>👋</div>
            <p style={{ fontSize: '0.85rem', lineHeight: 1.5 }}>
              {friendOnline
                ? 'Say hi to your friend!'
                : 'Messages will appear here once your friend joins.'}
            </p>
          </div>
        ) : (
          messages.map((msg) => (
            <ChatMessageBubble
              key={msg.id}
              message={msg}
              isMine={msg.senderId === peerId}
            />
          ))
        )}
        <div ref={listEndRef} />
      </div>

      {/* Input */}
      <div style={{
        padding: '12px', borderTop: '1px solid var(--border)',
        background: 'var(--bg-surface)',
      }}>
        <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
          <textarea
            ref={textareaRef}
            className="input-base"
            placeholder={friendOnline ? 'Type a message… (Enter to send)' : 'Waiting for friend to join…'}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={!friendOnline}
            rows={1}
            style={{
              flex: 1,
              resize: 'none',
              minHeight: 40,
              maxHeight: 120,
              padding: '10px 14px',
              opacity: friendOnline ? 1 : 0.5,
            }}
          />
          <button
            className="btn-primary"
            onClick={handleSend}
            disabled={!friendOnline || !input.trim()}
            style={{
              padding: '10px 16px', fontSize: '0.9rem',
              flexShrink: 0, minWidth: 0,
              opacity: !friendOnline || !input.trim() ? 0.4 : 1,
            }}
            title="Send (Enter)"
          >
            ↑
          </button>
        </div>
        <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: 6, textAlign: 'right' }}>
          Shift+Enter for new line
        </p>
      </div>
    </div>
  );
}
