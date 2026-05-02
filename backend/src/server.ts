import { createServer } from 'http';
import express from 'express';
import cors from 'cors';
import { WebSocketServer, WebSocket } from 'ws';
import { URL } from 'url';

import type { IncomingMessage as WsIncoming } from './types.js';
import {
  addClient,
  removeClient,
  getOrCreateRoom,
  roomExists,
  getRoomCount,
  broadcast,
  sendTo,
  getStateMessage,
  getPeerId,
  setDisplayName,
  setClientTodos,
} from './roomManager.js';

const PORT = parseInt(process.env.PORT ?? '3001', 10);

// ─── Express app ──────────────────────────────────────────────────────────────

const app = express();
app.use(cors({ origin: '*' }));
app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ ok: true, rooms: getRoomCount(), ts: Date.now() });
});

app.get('/api/room/:id/exists', (req, res) => {
  res.json({ exists: roomExists(req.params.id) });
});

// ─── HTTP + WebSocket server ──────────────────────────────────────────────────

const httpServer = createServer(app);
const wss = new WebSocketServer({ server: httpServer });

// ─── Connection handler ───────────────────────────────────────────────────────

wss.on('connection', (ws: WebSocket, req) => {
  // Parse roomId and peerId from query string: ws://host:3001?roomId=xxx&peerId=yyy
  const url = new URL(req.url ?? '/', `http://localhost:${PORT}`);
  const roomId = url.searchParams.get('roomId');
  const peerId = url.searchParams.get('peerId') ?? crypto.randomUUID();

  if (!roomId) {
    ws.close(1008, 'Missing roomId');
    return;
  }

  console.log(`[ws] Client ${peerId} connecting to room ${roomId}`);

  const result = addClient(roomId, ws, peerId);

  if (result === 'full') {
    sendTo(ws, { type: 'ROOM_FULL', message: 'Room already has 2 participants.' });
    ws.close(1008, 'Room full');
    return;
  }

  const room = getOrCreateRoom(roomId);

  // Send full state snapshot to the joining client
  sendTo(ws, getStateMessage(room));

  // Send all existing chat history to the joining client
  for (const msg of room.chat) {
    sendTo(ws, {
      type: 'CHAT_MESSAGE',
      id: msg.id,
      senderId: msg.senderId,
      text: msg.text,
      timestamp: msg.timestamp,
    });
  }

  // Notify everyone (including new client) about peer count
  broadcast(room, { type: 'PEER_JOINED', peerCount: room.clients.length });

  // If the other peer already has a display name, send it to the new joiner
  for (const client of room.clients) {
    if (client.ws !== ws && client.displayName) {
      sendTo(ws, { type: 'PEER_NAME', peerId: client.peerId, name: client.displayName });
    }
    // Also send their existing todos
    if (client.ws !== ws && client.todos.length > 0) {
      sendTo(ws, { type: 'TODO_UPDATE', peerId: client.peerId, todos: client.todos });
    }
  }

  console.log(`[room] ${roomId} — ${room.clients.length}/2 connected`);

  // ── Message handler ────────────────────────────────────────────────────────

  ws.on('message', (raw) => {
    let msg: WsIncoming;
    try {
      msg = JSON.parse(raw.toString()) as WsIncoming;
    } catch {
      sendTo(ws, { type: 'ERROR', message: 'Invalid JSON' });
      return;
    }

    const currentRoom = getOrCreateRoom(roomId);

    switch (msg.type) {
      case 'ping':
        sendTo(ws, { type: 'pong' });
        break;

      case 'START': {
        currentRoom.timer.status = 'running';
        currentRoom.timer.startedAt = msg.startedAt;
        broadcast(currentRoom, getStateMessage(currentRoom));
        break;
      }

      case 'PAUSE': {
        currentRoom.timer.status = 'paused';
        currentRoom.timer.elapsed = msg.elapsed;
        currentRoom.timer.startedAt = null;
        broadcast(currentRoom, getStateMessage(currentRoom));
        break;
      }

      case 'RESET': {
        currentRoom.timer.status = 'idle';
        currentRoom.timer.elapsed = 0;
        currentRoom.timer.startedAt = null;
        broadcast(currentRoom, getStateMessage(currentRoom));
        break;
      }

      case 'SET_DURATION': {
        currentRoom.timer.duration = msg.duration;
        currentRoom.timer.mode = msg.mode;
        currentRoom.timer.status = 'idle';
        currentRoom.timer.elapsed = 0;
        currentRoom.timer.startedAt = null;
        broadcast(currentRoom, getStateMessage(currentRoom));
        break;
      }

      case 'NOTE_UPDATE': {
        currentRoom.notes = msg.text;
        // Broadcast to other peer only (no need to echo back to sender)
        broadcast(currentRoom, getStateMessage(currentRoom), ws);
        break;
      }

      case 'CHAT_MESSAGE': {
        const senderId = getPeerId(currentRoom, ws);
        const chatMsg = {
          id: msg.id,
          senderId,
          text: msg.text,
          timestamp: msg.timestamp,
        };
        currentRoom.chat.push(chatMsg);
        // Keep last 200 messages only
        if (currentRoom.chat.length > 200) currentRoom.chat.shift();

        broadcast(currentRoom, { type: 'CHAT_MESSAGE', ...chatMsg });
        break;
      }

      case 'SET_DISPLAY_NAME': {
        const pid = setDisplayName(currentRoom, ws, msg.name);
        // Relay to the other peer
        broadcast(currentRoom, { type: 'PEER_NAME', peerId: pid, name: msg.name }, ws);
        break;
      }

      case 'PRESENCE': {
        const pid = getPeerId(currentRoom, ws);
        broadcast(currentRoom, { type: 'PRESENCE', peerId: pid, context: msg.context }, ws);
        break;
      }

      case 'REACTION': {
        const pid = getPeerId(currentRoom, ws);
        broadcast(currentRoom, { type: 'REACTION', peerId: pid, messageId: msg.messageId, emoji: msg.emoji }, ws);
        break;
      }

      case 'TODO_UPDATE': {
        const pid = getPeerId(currentRoom, ws);
        setClientTodos(currentRoom, ws, msg.todos);
        broadcast(currentRoom, { type: 'TODO_UPDATE', peerId: pid, todos: msg.todos }, ws);
        break;
      }

      default:
        sendTo(ws, { type: 'ERROR', message: `Unknown message type` });
    }
  });

  // ── Disconnect handler ─────────────────────────────────────────────────────

  ws.on('close', () => {
    removeClient(roomId, ws);
    const updatedRoom = getOrCreateRoom(roomId);
    const peerCount = updatedRoom.clients.length;
    console.log(`[ws] Client ${peerId} left room ${roomId} — ${peerCount} remaining`);
    broadcast(updatedRoom, { type: 'PEER_LEFT', peerCount });
  });

  ws.on('error', (err) => {
    console.error(`[ws] Error for ${peerId}:`, err.message);
  });
});

// ─── Start server ─────────────────────────────────────────────────────────────

httpServer.listen(PORT, () => {
  console.log(`✅ Co-Timer backend running on http://localhost:${PORT}`);
  console.log(`   WebSocket: ws://localhost:${PORT}`);
});
