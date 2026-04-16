import type { WebSocket } from 'ws';
import type {
  RoomState,
  Client,
  TimerState,
  OutgoingMessage,
} from './types.js';

const DEFAULT_TIMER: TimerState = {
  status: 'idle',
  mode: 'pomodoro',
  duration: 25 * 60 * 1000, // 25 minutes
  elapsed: 0,
  startedAt: null,
};

const rooms = new Map<string, RoomState>();

// ─── Room lifecycle ───────────────────────────────────────────────────────────

export function getOrCreateRoom(id: string): RoomState {
  if (!rooms.has(id)) {
    rooms.set(id, {
      id,
      clients: [],
      timer: { ...DEFAULT_TIMER },
      notes: '',
      chat: [],
      createdAt: Date.now(),
    });
  }
  return rooms.get(id)!;
}

export function roomExists(id: string): boolean {
  return rooms.has(id);
}

export function getRoomCount(): number {
  return rooms.size;
}

/**
 * Add a client to a room. Returns 'ok' or 'full'.
 */
export function addClient(
  roomId: string,
  ws: WebSocket,
  peerId: string
): 'ok' | 'full' {
  const room = getOrCreateRoom(roomId);
  if (room.clients.length >= 2) return 'full';

  room.clients.push({ ws, peerId });
  return 'ok';
}

/**
 * Remove a client from a room. Deletes the room if empty.
 */
export function removeClient(roomId: string, ws: WebSocket): void {
  const room = rooms.get(roomId);
  if (!room) return;

  room.clients = room.clients.filter((c) => c.ws !== ws);

  if (room.clients.length === 0) {
    rooms.delete(roomId);
    console.log(`[room] Room ${roomId} deleted (empty)`);
  }
}

// ─── Broadcast helpers ────────────────────────────────────────────────────────

export function broadcast(
  room: RoomState,
  message: OutgoingMessage,
  exclude?: WebSocket
): void {
  const payload = JSON.stringify(message);
  for (const client of room.clients) {
    if (client.ws !== exclude && client.ws.readyState === 1 /* OPEN */) {
      client.ws.send(payload);
    }
  }
}

export function sendTo(ws: WebSocket, message: OutgoingMessage): void {
  if (ws.readyState === 1) {
    ws.send(JSON.stringify(message));
  }
}

// ─── State snapshot ───────────────────────────────────────────────────────────

export function getStateMessage(room: RoomState): OutgoingMessage {
  return {
    type: 'STATE',
    timer: room.timer,
    notes: room.notes,
    peerCount: room.clients.length,
  };
}

// ─── Peer lookup ──────────────────────────────────────────────────────────────

export function getPeerId(room: RoomState, ws: WebSocket): string {
  return room.clients.find((c) => c.ws === ws)?.peerId ?? 'unknown';
}
