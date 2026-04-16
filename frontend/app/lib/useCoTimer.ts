'use client';

import { useEffect, useRef, useCallback, useState } from 'react';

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
}

export interface RoomState {
  timer: TimerState;
  notes: string;
  peerCount: number;
}

type OutgoingMsg =
  | { type: 'START'; startedAt: number }
  | { type: 'PAUSE'; elapsed: number }
  | { type: 'RESET' }
  | { type: 'SET_DURATION'; duration: number; mode: TimerMode }
  | { type: 'NOTE_UPDATE'; text: string }
  | { type: 'CHAT_MESSAGE'; id: string; text: string; timestamp: number }
  | { type: 'ping' };

const WS_URL = process.env.NEXT_PUBLIC_WS_URL ?? 'ws://localhost:3001';
const MODES: Record<TimerMode, number> = {
  pomodoro:    25 * 60 * 1000,
  short_break:  5 * 60 * 1000,
  custom:      25 * 60 * 1000,
  stopwatch:   0,
};

export function useCoTimer(roomId: string) {
  const peerId = useRef(crypto.randomUUID());
  const wsRef  = useRef<WebSocket | null>(null);
  const retries = useRef(0);

  const [isConnected, setIsConnected] = useState(false);
  const [isRoomFull, setIsRoomFull]   = useState(false);
  const [roomState, setRoomState]     = useState<RoomState>({
    timer: {
      status:    'idle',
      mode:      'pomodoro',
      duration:  MODES.pomodoro,
      elapsed:   0,
      startedAt: null,
    },
    notes:     '',
    peerCount: 1,
  });
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);

  // ─── Connect ──────────────────────────────────────────────────────────────

  const connect = useCallback(() => {
    const url = `${WS_URL}?roomId=${roomId}&peerId=${peerId.current}`;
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
          break;
        case 'ROOM_FULL':
          setIsRoomFull(true);
          break;
      }
    };

    ws.onclose = () => {
      setIsConnected(false);
      wsRef.current = null;
      if (retries.current < 3) {
        retries.current++;
        setTimeout(connect, 1500 * retries.current);
      }
    };

    ws.onerror = () => ws.close();
  }, [roomId]);

  useEffect(() => {
    connect();
    return () => {
      wsRef.current?.close();
    };
  }, [connect]);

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

  return {
    peerId:   peerId.current,
    isConnected,
    isRoomFull,
    roomState,
    chatMessages,
    startTimer,
    pauseTimer,
    resetTimer,
    setDuration,
    updateNotes,
    sendChat,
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
