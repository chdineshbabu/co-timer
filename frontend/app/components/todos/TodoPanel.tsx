'use client';

import { useState, useRef, useEffect } from 'react';
import type { Todo, TodoPriority } from '../../lib/useCoTimer';

// ─── Priority config ──────────────────────────────────────────────────────────

const PRIORITY_CONFIG: Record<TodoPriority, { label: string; color: string; bg: string }> = {
  high:   { label: 'High',   color: '#ef4444', bg: 'rgba(239,68,68,0.12)'    },
  medium: { label: 'Medium', color: '#f59e0b', bg: 'rgba(245,158,11,0.12)'   },
  low:    { label: 'Low',    color: '#06b6d4', bg: 'rgba(6,182,212,0.12)'    },
};

// ─── Add Todo Modal ───────────────────────────────────────────────────────────

function AddTodoModal({
  onAdd,
  onClose,
}: {
  onAdd: (text: string, priority: TodoPriority) => void;
  onClose: () => void;
}) {
  const [text, setText]         = useState('');
  const [priority, setPriority] = useState<TodoPriority>('medium');
  const inputRef                = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const submit = () => {
    if (!text.trim()) return;
    onAdd(text.trim(), priority);
    onClose();
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0, zIndex: 300,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: 'rgba(0,0,0,0.65)',
        backdropFilter: 'blur(6px)',
        animation: 'fade-in 0.15s ease',
      }}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{
          width: 380,
          background: 'var(--bg-elevated)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius-lg)',
          padding: '28px 24px',
          display: 'flex', flexDirection: 'column', gap: 20,
          boxShadow: '0 32px 80px rgba(0,0,0,0.7)',
          animation: 'slide-up 0.2s ease',
        }}
      >
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700 }}>New Task</h3>
            <p style={{ margin: '4px 0 0', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              Add a task to your session
            </p>
          </div>
          <button onClick={onClose} style={{
            background: 'none', border: 'none', color: 'var(--text-muted)',
            cursor: 'pointer', fontSize: 18, lineHeight: 1, padding: 4,
          }}>✕</button>
        </div>

        {/* Task input */}
        <div>
          <label style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 600, letterSpacing: '0.1em' }}>
            TASK
          </label>
          <input
            ref={inputRef}
            value={text}
            onChange={e => setText(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') submit(); if (e.key === 'Escape') onClose(); }}
            placeholder="What do you want to accomplish?"
            maxLength={120}
            style={{
              display: 'block', width: '100%', marginTop: 8,
              padding: '10px 13px',
              background: 'var(--bg-surface)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius-md)',
              color: 'var(--text-primary)',
              fontSize: '0.9rem',
              outline: 'none',
              transition: 'border-color 0.2s',
              boxSizing: 'border-box',
            }}
            onFocus={e => { e.currentTarget.style.borderColor = 'var(--accent-violet)'; }}
            onBlur={e => { e.currentTarget.style.borderColor = 'var(--border)'; }}
          />
        </div>

        {/* Priority selector */}
        <div>
          <label style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 600, letterSpacing: '0.1em' }}>
            PRIORITY
          </label>
          <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
            {(Object.entries(PRIORITY_CONFIG) as [TodoPriority, typeof PRIORITY_CONFIG.high][]).map(([key, cfg]) => (
              <button
                key={key}
                onClick={() => setPriority(key)}
                style={{
                  flex: 1, padding: '8px 0',
                  border: `1px solid ${priority === key ? cfg.color : 'var(--border)'}`,
                  borderRadius: 'var(--radius-md)',
                  background: priority === key ? cfg.bg : 'transparent',
                  color: priority === key ? cfg.color : 'var(--text-muted)',
                  cursor: 'pointer', fontSize: '0.78rem', fontWeight: 600,
                  transition: 'all 0.15s ease',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5,
                }}
              >
                <span style={{
                  width: 7, height: 7, borderRadius: '50%',
                  background: cfg.color,
                  display: 'inline-block',
                  boxShadow: priority === key ? `0 0 6px ${cfg.color}` : 'none',
                }} />
                {cfg.label}
              </button>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
          <button onClick={onClose} style={{
            padding: '9px 20px', fontSize: '0.84rem',
            background: 'transparent',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius-full)',
            color: 'var(--text-muted)', cursor: 'pointer',
            transition: 'all 0.15s',
          }}>
            Cancel
          </button>
          <button
            onClick={submit}
            disabled={!text.trim()}
            style={{
              padding: '9px 24px', fontSize: '0.84rem', fontWeight: 600,
              background: text.trim()
                ? 'linear-gradient(135deg, #7c3aed, #5b21b6)'
                : 'rgba(255,255,255,0.06)',
              border: 'none',
              borderRadius: 'var(--radius-full)',
              color: text.trim() ? '#fff' : 'var(--text-muted)',
              cursor: text.trim() ? 'pointer' : 'not-allowed',
              boxShadow: text.trim() ? '0 0 20px rgba(124,58,237,0.4)' : 'none',
              transition: 'all 0.2s ease',
            }}
          >
            Add Task
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Individual Todo item ─────────────────────────────────────────────────────

function TodoItem({
  todo, isOwn,
  onToggle, onDelete,
}: {
  todo: Todo;
  isOwn: boolean;
  onToggle?: () => void;
  onDelete?: () => void;
}) {
  const [hovered, setHovered] = useState(false);
  const cfg = PRIORITY_CONFIG[todo.priority];

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        display: 'flex', alignItems: 'flex-start', gap: 10,
        padding: '10px 12px',
        borderRadius: 'var(--radius-md)',
        background: hovered ? 'rgba(255,255,255,0.04)' : 'transparent',
        transition: 'background 0.15s',
        animation: 'fade-in 0.15s ease',
      }}
    >
      {/* Checkbox */}
      <button
        onClick={isOwn ? onToggle : undefined}
        style={{
          flexShrink: 0, width: 18, height: 18, marginTop: 2,
          borderRadius: 5,
          border: `1.5px solid ${todo.done ? '#7c3aed' : 'rgba(255,255,255,0.2)'}`,
          background: todo.done ? '#7c3aed' : 'transparent',
          cursor: isOwn ? 'pointer' : 'default',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          transition: 'all 0.15s ease',
          boxShadow: todo.done ? '0 0 8px rgba(124,58,237,0.5)' : 'none',
        }}
      >
        {todo.done && (
          <svg width={10} height={10} viewBox="0 0 10 10" fill="none">
            <path d="M1.5 5L4 7.5L8.5 2.5" stroke="white" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </button>

      {/* Text + priority dot */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
          <span
            style={{
              width: 5, height: 5, borderRadius: '50%',
              background: cfg.color, flexShrink: 0,
              boxShadow: `0 0 4px ${cfg.color}88`,
            }}
          />
          <span style={{
            fontSize: '0.85rem',
            lineHeight: 1.5,
            color: todo.done ? 'var(--text-muted)' : 'var(--text-primary)',
            textDecoration: todo.done ? 'line-through' : 'none',
            wordBreak: 'break-word',
            transition: 'color 0.2s',
          }}>
            {todo.text}
          </span>
        </div>
      </div>

      {/* Delete (own only) */}
      {isOwn && onDelete && (
        <button
          onClick={onDelete}
          style={{
            flexShrink: 0, background: 'none', border: 'none',
            color: 'var(--text-muted)', cursor: 'pointer',
            padding: 4,
            opacity: hovered ? 1 : 0.3,
            transition: 'all 0.2s ease',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}
          onMouseEnter={e => { e.currentTarget.style.color = 'var(--accent-red)'; }}
          onMouseLeave={e => { e.currentTarget.style.color = 'var(--text-muted)'; }}
          title="Delete task"
        >
          <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M10 11v6M14 11v6" />
          </svg>
        </button>
      )}
    </div>
  );
}

// ─── Todo Panel ───────────────────────────────────────────────────────────────

interface TodoPanelProps {
  title:     string;
  subtitle?: string;
  todos:     Todo[];
  isOwn:     boolean;
  disabled?: boolean;
  onAdd?:    (text: string, priority: TodoPriority) => void;
  onToggle?: (id: string) => void;
  onDelete?: (id: string) => void;
}

export function TodoPanel({
  title, subtitle, todos, isOwn, disabled,
  onAdd, onToggle, onDelete,
}: TodoPanelProps) {
  const [showModal, setShowModal] = useState(false);

  const done  = todos.filter(t => t.done).length;
  const total = todos.length;

  return (
    <>
      {showModal && onAdd && (
        <AddTodoModal
          onAdd={onAdd}
          onClose={() => setShowModal(false)}
        />
      )}

      <div style={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        background: 'var(--bg-elevated)',
        border: '1px solid var(--border)',
        borderRadius: 'var(--radius-lg)',
        overflow: 'hidden',
      }}>
        {/* Header */}
        <div style={{
          padding: '14px 18px 12px',
          borderBottom: '1px solid var(--border)',
          background: 'rgba(255,255,255,0.02)',
          flexShrink: 0,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 5 }}>
                <span>{isOwn ? '✅' : '👀'}</span>
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {title}
                </span>
              </div>
              {subtitle && (
                <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', marginTop: 2 }}>
                  {subtitle}
                </div>
              )}
            </div>

            {/* Progress pill */}
            {total > 0 && (
              <span style={{
                fontSize: '0.65rem', fontWeight: 600,
                padding: '2px 8px', borderRadius: 'var(--radius-full)',
                background: done === total ? 'rgba(16,185,129,0.15)' : 'rgba(124,58,237,0.12)',
                color: done === total ? 'var(--accent-green)' : 'var(--accent-violet)',
                border: `1px solid ${done === total ? 'rgba(16,185,129,0.3)' : 'rgba(124,58,237,0.3)'}`,
                whiteSpace: 'nowrap', flexShrink: 0,
              }}>
                {done}/{total}
              </span>
            )}
          </div>

          {/* Progress bar */}
          {total > 0 && (
            <div style={{
              marginTop: 8, height: 2,
              background: 'rgba(255,255,255,0.06)',
              borderRadius: 2, overflow: 'hidden',
            }}>
              <div style={{
                height: '100%', borderRadius: 2,
                width: `${(done / total) * 100}%`,
                background: done === total
                  ? 'var(--accent-green)'
                  : 'linear-gradient(90deg, #7c3aed, #5b21b6)',
                transition: 'width 0.4s ease',
              }} />
            </div>
          )}
        </div>

        {/* Todo list */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '10px 8px', display: 'flex', flexDirection: 'column', gap: 4 }}>
          {todos.length === 0 ? (
            <div style={{
              height: '100%', display: 'flex',
              flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
              gap: 8, padding: 20,
              color: 'var(--text-muted)', textAlign: 'center',
            }}>
              <span style={{ fontSize: 24, opacity: 0.5 }}>{isOwn ? '📋' : '👁️'}</span>
              <span style={{ fontSize: '0.72rem', lineHeight: 1.5 }}>
                {isOwn ? 'No tasks yet.\nAdd one to get started.' : 'No tasks yet.'}
              </span>
            </div>
          ) : (
            todos.map(todo => (
              <TodoItem
                key={todo.id}
                todo={todo}
                isOwn={isOwn}
                onToggle={isOwn && onToggle ? () => onToggle(todo.id) : undefined}
                onDelete={isOwn && onDelete ? () => onDelete(todo.id) : undefined}
              />
            ))
          )}
        </div>

        {/* Add button (own panel only) */}
        {isOwn && (
          <div style={{
            padding: '12px 14px',
            borderTop: '1px solid var(--border)',
            flexShrink: 0,
          }}>
            <button
              onClick={() => !disabled && setShowModal(true)}
              disabled={disabled}
              style={{
                width: '100%', padding: '9px 0',
                border: '1px dashed rgba(124,58,237,0.4)',
                borderRadius: 'var(--radius-md)',
                background: 'transparent',
                color: disabled ? 'var(--text-muted)' : 'var(--accent-violet)',
                fontSize: '0.78rem', fontWeight: 500,
                cursor: disabled ? 'not-allowed' : 'pointer',
                opacity: disabled ? 0.5 : 1,
                transition: 'all 0.15s ease',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5,
              }}
              onMouseEnter={e => { if (!disabled) e.currentTarget.style.background = 'rgba(124,58,237,0.08)'; }}
              onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; }}
            >
              <span style={{ fontSize: 14, lineHeight: 1 }}>+</span> Add Task
            </button>
          </div>
        )}
      </div>
    </>
  );
}
