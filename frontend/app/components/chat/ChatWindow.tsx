'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import type { ChatMessage, PresenceContext } from '../../lib/useCoTimer';
import { ChatMessageBubble } from './ChatMessage';

interface ChatWindowProps {
  messages:      ChatMessage[];
  peerId:        string;
  peerCount:     number;
  displayNames:  Record<string, string>;
  peerPresence:  Record<string, PresenceContext>;
  onSend:        (text: string) => void;
  onPresence:    (ctx: PresenceContext) => void;
  onReact:       (messageId: string, emoji: string) => void;
}

export function ChatWindow({
  messages, peerId, peerCount,
  displayNames, peerPresence,
  onSend, onPresence, onReact,
}: ChatWindowProps) {
  const [input, setInput]   = useState('');
  const listEndRef          = useRef<HTMLDivElement>(null);
  const textareaRef         = useRef<HTMLTextAreaElement>(null);
  const presenceTimerRef    = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isTypingRef         = useRef(false);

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
    // Stop presence on send
    if (isTypingRef.current) {
      isTypingRef.current = false;
      onPresence(null);
    }
  }, [input, onSend, onPresence]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    // Debounced presence: start typing
    if (!isTypingRef.current) {
      isTypingRef.current = true;
      onPresence('chat');
    }
    if (presenceTimerRef.current) clearTimeout(presenceTimerRef.current);
    presenceTimerRef.current = setTimeout(() => {
      isTypingRef.current = false;
      onPresence(null);
    }, 2000); // stop after 2s of inactivity
  };

  const friendOnline = peerCount >= 2;

  // Determine peer's display name for typing indicator
  const peerIds = Object.keys(peerPresence).filter(id => id !== peerId);
  const typingPeerId = peerIds.find(id => peerPresence[id] === 'chat');
  const typingName = typingPeerId
    ? (displayNames[typingPeerId] || 'Friend')
    : null;

  const myName = displayNames[peerId] || 'You';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Header */}
      <div style={{
        padding: '14px 16px', borderBottom: '1px solid var(--border)',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        flexShrink: 0,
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
              myPeerId={peerId}
              senderName={msg.senderId === peerId ? myName : (displayNames[msg.senderId] || 'Friend')}
              onReact={onReact}
            />
          ))
        )}

        {/* Typing indicator */}
        {typingName && (
          <div style={{
            display: 'flex', alignItems: 'center', gap: 8,
            padding: '6px 4px',
            animation: 'fade-in 0.2s ease',
          }}>
            <div style={{ display: 'flex', gap: 3, alignItems: 'center' }}>
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  style={{
                    width: 6, height: 6, borderRadius: '50%',
                    background: 'var(--text-muted)',
                    display: 'inline-block',
                    animation: `typing-dot 1.2s ease-in-out ${i * 0.2}s infinite`,
                  }}
                />
              ))}
            </div>
            <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
              {typingName} is typing…
            </span>
          </div>
        )}

        <div ref={listEndRef} />
      </div>

      {/* Input */}
      <div style={{
        padding: '12px', borderTop: '1px solid var(--border)',
        background: 'var(--bg-surface)',
        flexShrink: 0,
      }}>
        <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
          <textarea
            ref={textareaRef}
            className="input-base"
            placeholder={friendOnline ? 'Type a message… (Enter to send)' : 'Waiting for friend to join…'}
            value={input}
            onChange={handleInputChange}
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
