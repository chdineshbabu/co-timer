'use client';

import { useEffect, useRef, useCallback, useState } from 'react';
import { toast } from 'react-hot-toast';

// ─── Types (mirrored from backend) ───────────────────────────────────────────

export type TimerMode = 'pomodoro' | 'short_break' | 'custom' | 'stopwatch';
export type TimerStatus = 'idle' | 'running' | 'paused' | 'finished';

export interface TimerState {
  status: TimerStatus;
  mode: TimerMode;
  duration: number;
  elapsed: number;
  startedAt: number | null;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  text: string;
  timestamp: number;
  /** emoji → set of peerIds who reacted */
  reactions?: Record<string, Set<string>>;
}

export type TodoPriority = 'low' | 'medium' | 'high';

export interface Todo {
  id: string;
  text: string;
  done: boolean;
  priority: TodoPriority;
  createdAt: number;
}

export interface RoomState {
  timer: TimerState;
  notes: string;
  peerCount: number;
}

/** Context in which a peer is actively typing */
export type PresenceContext = 'chat' | 'notes' | null;

type OutgoingMsg =
  | { type: 'START'; startedAt: number }
  | { type: 'PAUSE'; elapsed: number }
  | { type: 'RESET' }
  | { type: 'SET_DURATION'; duration: number; mode: TimerMode }
  | { type: 'NOTE_UPDATE'; text: string }
  | { type: 'CHAT_MESSAGE'; id: string; text: string; timestamp: number }
  | { type: 'SET_DISPLAY_NAME'; name: string }
  | { type: 'PRESENCE'; context: PresenceContext }
  | { type: 'REACTION'; messageId: string; emoji: string }
  | { type: 'TODO_UPDATE'; todos: Todo[] }
  | { type: 'ping' };

const WS_URL = process.env.NEXT_PUBLIC_WS_URL ?? 'ws://localhost:3001';
const MODES: Record<TimerMode, number> = {
  pomodoro:    25 * 60 * 1000,
  short_break:  5 * 60 * 1000,
  custom:      25 * 60 * 1000,
  stopwatch:   0,
};

export function useCoTimer(roomId: string, token: string | null) {
  const peerId    = useRef(crypto.randomUUID());
  const wsRef     = useRef<WebSocket | null>(null);
  const retries   = useRef(0);
  const destroyed = useRef(false);   // true when effect cleanup fires intentionally

  const [isConnected, setIsConnected] = useState(false);
  const [isRoomFull, setIsRoomFull]   = useState(false);
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [roomState, setRoomState]     = useState<RoomState>({
    timer: {
      status:    'idle',
      mode:      'pomodoro',
      duration:  MODES.pomodoro,
      elapsed:   0,
      startedAt: null,
    },
    notes:     '',
    peerCount: 0,
  });
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);

  /** peerId → display name */
  const [displayNames, setDisplayNames] = useState<Record<string, string>>({});

  /** peerId → where they're typing right now */
  const [peerPresence, setPeerPresence] = useState<Record<string, PresenceContext>>({});

  /** My own todo list */
  const [myTodos, setMyTodos] = useState<Todo[]>([]);

  /** Peer's todo list (read-only, received via WS) */
  const [peerTodos, setPeerTodos] = useState<Todo[]>([]);

  // ─── Connect ──────────────────────────────────────────────────────────────

  const connect = useCallback(() => {
    if (!token) return;
    const encodedRoomId = encodeURIComponent(roomId);
    const encodedPeerId = encodeURIComponent(peerId.current);
    const encodedToken  = encodeURIComponent(token);
    const url = `${WS_URL}?roomId=${encodedRoomId}&peerId=${encodedPeerId}&token=${encodedToken}`;
    const ws  = new WebSocket(url);
    wsRef.current = ws;

    ws.onopen = () => {
      setIsConnected(true);
      retries.current = 0;
      // Heartbeat ping every 25s
      const hb = setInterval(() => {
        if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ type: 'ping' }));
      }, 25_000);
      ws.addEventListener('close', () => clearInterval(hb));
    };

    ws.onmessage = (event) => {
      const msg = JSON.parse(event.data as string);

      switch (msg.type) {
        case 'STATE':
          setRoomState({ timer: msg.timer, notes: msg.notes, peerCount: msg.peerCount });
          if (msg.myTodos) setMyTodos(msg.myTodos);
          if (msg.peerTodos) setPeerTodos(msg.peerTodos);
          break;

        case 'CHAT_MESSAGE':
          setChatMessages((prev) => {
            if (prev.find((m) => m.id === msg.id)) return prev;
            return [...prev, { id: msg.id, senderId: msg.senderId, text: msg.text, timestamp: msg.timestamp }];
          });
          break;

        case 'PEER_JOINED':
        case 'PEER_LEFT':
          setRoomState((prev) => ({ ...prev, peerCount: msg.peerCount }));
          // Clear presence when peer leaves
          if (msg.type === 'PEER_LEFT') {
            setPeerPresence({});
          }
          break;

        case 'ERROR':
          toast.error(msg.message);
          setConnectionError(msg.message);
          break;

        case 'ROOM_FULL':
          setIsRoomFull(true);
          break;

        case 'PEER_NAME':
          setDisplayNames((prev) => ({ ...prev, [msg.peerId]: msg.name }));
          break;

        case 'PRESENCE':
          setPeerPresence((prev) => ({ ...prev, [msg.peerId]: msg.context }));
          break;

        case 'REACTION':
          setChatMessages((prev) =>
            prev.map((m) => {
              if (m.id !== msg.messageId) return m;
              const reactions = { ...(m.reactions ?? {}) };
              if (!reactions[msg.emoji]) reactions[msg.emoji] = new Set();
              else reactions[msg.emoji] = new Set(reactions[msg.emoji]); // clone
              reactions[msg.emoji].add(msg.peerId);
              return { ...m, reactions };
            })
          );
          break;

        case 'TODO_UPDATE':
          setPeerTodos(msg.todos as Todo[]);
          break;
      }
    };

    ws.onclose = () => {
      setIsConnected(false);
      wsRef.current = null;
      // Only retry on unexpected closes — not when the effect cleanup fired
      if (!destroyed.current && retries.current < 3) {
        retries.current++;
        setTimeout(connect, 1500 * retries.current);
      }
    };

    ws.onerror = (err) => console.error('[ws] error:', err);
  }, [roomId, token]);

  useEffect(() => {
    destroyed.current = false;
    retries.current   = 0;
    if (!token) return;
    connect();
    return () => {
      destroyed.current = true;   // mark intentional close — suppress retry
      wsRef.current?.close();
    };
  }, [connect, token]);

  // ─── Send ─────────────────────────────────────────────────────────────────

  const send = useCallback((msg: OutgoingMsg) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(msg));
    }
  }, []);

  // ─── Actions ──────────────────────────────────────────────────────────────

  const startTimer = useCallback(() => {
    send({ type: 'START', startedAt: Date.now() });
  }, [send]);

  const pauseTimer = useCallback((elapsed: number) => {
    send({ type: 'PAUSE', elapsed });
  }, [send]);

  const resetTimer = useCallback(() => {
    send({ type: 'RESET' });
  }, [send]);

  const setDuration = useCallback((duration: number, mode: TimerMode) => {
    send({ type: 'SET_DURATION', duration, mode });
  }, [send]);

  const updateNotes = useCallback((text: string) => {
    send({ type: 'NOTE_UPDATE', text });
  }, [send]);

  const sendChat = useCallback((text: string) => {
    const msg = {
      id:        crypto.randomUUID(),
      text,
      timestamp: Date.now(),
    };
    send({ type: 'CHAT_MESSAGE', ...msg });
  }, [send]);

  const setDisplayName = useCallback((name: string) => {
    send({ type: 'SET_DISPLAY_NAME', name });
    // Also store locally so we can show our own name
    setDisplayNames((prev) => ({ ...prev, [peerId.current]: name }));
  }, [send]);

  const sendPresence = useCallback((context: PresenceContext) => {
    send({ type: 'PRESENCE', context });
  }, [send]);

  const sendReaction = useCallback((messageId: string, emoji: string) => {
    send({ type: 'REACTION', messageId, emoji });
    // Optimistically apply our own reaction locally
    setChatMessages((prev) =>
      prev.map((m) => {
        if (m.id !== messageId) return m;
        const reactions = { ...(m.reactions ?? {}) };
        if (!reactions[emoji]) reactions[emoji] = new Set();
        else reactions[emoji] = new Set(reactions[emoji]);
        reactions[emoji].add(peerId.current);
        return { ...m, reactions };
      })
    );
  }, [send]);

  // ─── Todo actions ─────────────────────────────────────────────────────────

  const syncTodos = useCallback((todos: Todo[]) => {
    send({ type: 'TODO_UPDATE', todos });
  }, [send]);

  const addTodo = useCallback((text: string, priority: TodoPriority) => {
    setMyTodos((prev) => {
      const next = [...prev, { id: crypto.randomUUID(), text, done: false, priority, createdAt: Date.now() }];
      syncTodos(next);
      return next;
    });
  }, [syncTodos]);

  const toggleTodo = useCallback((id: string) => {
    setMyTodos((prev) => {
      const next = prev.map(t => t.id === id ? { ...t, done: !t.done } : t);
      syncTodos(next);
      return next;
    });
  }, [syncTodos]);

  const deleteTodo = useCallback((id: string) => {
    setMyTodos((prev) => {
      const next = prev.filter(t => t.id !== id);
      syncTodos(next);
      return next;
    });
  }, [syncTodos]);

  return {
    peerId:   peerId.current,
    isConnected,
    isRoomFull,
    connectionError,
    roomState,
    chatMessages,
    displayNames,
    peerPresence,
    myTodos,
    peerTodos,
    startTimer,
    pauseTimer,
    resetTimer,
    setDuration,
    updateNotes,
    sendChat,
    setDisplayName,
    sendPresence,
    sendReaction,
    addTodo,
    toggleTodo,
    deleteTodo,
  };
}

// ─── Timer tick helper (use in components) ────────────────────────────────────

/** Returns current elapsed ms, accounting for live running time */
export function getCurrentElapsed(timer: TimerState): number {
  if (timer.status === 'running' && timer.startedAt) {
    return timer.elapsed + (Date.now() - timer.startedAt);
  }
  return timer.elapsed;
}
