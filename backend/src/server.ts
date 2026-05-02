import { createServer } from 'http';
import express from 'express';
import cors from 'cors';
import { WebSocketServer, WebSocket } from 'ws';
import { URL } from 'url';
import jwt from 'jsonwebtoken';

import { connectDB } from './db.js';
import { authRouter } from './api/auth.js';
import { RoomData } from './models/RoomData.js';
import { RecentSession } from './models/RecentSession.js';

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

connectDB();

app.use('/api/auth', authRouter);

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

wss.on('connection', async (ws: WebSocket, req) => {
  const url = new URL(req.url ?? '/', `http://localhost:${PORT}`);
  const roomId = url.searchParams.get('roomId');
  const peerId = url.searchParams.get('peerId') ?? crypto.randomUUID();
  const token = url.searchParams.get('token');

  console.log(`[ws] New connection request: roomId=${roomId}, hasToken=${!!token}`);

  if (!roomId || !token) {
    console.warn(`[ws] Connection rejected: Missing roomId (${roomId}) or token (${!!token})`);
    ws.close(1008, 'Missing roomId or token');
    return;
  }

  const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_jwt_key_change_in_production';
  let username = '';
  try {
    const decoded: any = jwt.verify(token, JWT_SECRET);
    username = decoded.username;
  } catch (err) {
    console.error(`[ws] JWT verification failed for token: ${token.slice(0, 20)}... Error:`, err);
    ws.close(1008, 'Invalid token');
    return;
  }

  console.log(`[ws] Client ${username} (${peerId}) connecting to room ${roomId}`);

  const result = addClient(roomId, ws, peerId, username, username); // default displayName = username

  if (result === 'full') {
    sendTo(ws, { type: 'ROOM_FULL', message: 'Room already has 2 participants.' });
    ws.close(1008, 'Room full');
    return;
  }

  if (result === 'exists') {
    sendTo(ws, { type: 'ERROR', message: 'You are already in this room in another tab.' });
    ws.close(1008, 'Already in room');
    return;
  }

  const room = getOrCreateRoom(roomId);
  let myTodos: any[] = [];
  let peerTodos: any[] = [];

  // ─── Pair Room Persistence Logic ───────────────────────────────────────────
  try {
    let roomDoc = await RoomData.findOne({ roomId });
    if (!roomDoc) {
      // Create the pair room document (owner is always the one with username === roomId)
      roomDoc = await RoomData.create({
        roomId,
        ownerId: roomId,
        notes: '',
        ownerTodos: [],
        partnerTodos: [],
      });
    }

    // Sync in-memory notes if this is the first client
    if (room.clients.length === 1) {
      room.notes = roomDoc.notes;
    }

    // Determine if the user is the owner or the designated partner
    const doc = roomDoc as any;
    const effectiveOwnerId = roomDoc.ownerId || doc.userId || roomId;
    const effectiveOwnerTodos = (roomDoc.ownerTodos && roomDoc.ownerTodos.length > 0) 
      ? roomDoc.ownerTodos 
      : (doc.todos || []);

    if (username === roomId) {
      myTodos = effectiveOwnerTodos;
      peerTodos = roomDoc.partnerTodos;
    } else {
      if (!roomDoc.partnerId) {
        // Lock this user in as the permanent partner for this room
        roomDoc.partnerId = username;
        await roomDoc.save();
        console.log(`[room] ${username} is now the permanent partner for room ${roomId}`);
      } else if (roomDoc.partnerId !== username) {
        // Reject anyone who isn't the owner or the locked-in partner
        sendTo(ws, { type: 'ERROR', message: `This room is private to ${effectiveOwnerId} and ${roomDoc.partnerId}.` });
        ws.close(1008, 'Private room');
        removeClient(roomId, ws);
        return;
      }
      myTodos = roomDoc.partnerTodos;
      peerTodos = effectiveOwnerTodos;
    }

    // Update the local client state in roomManager
    setClientTodos(room, ws, myTodos);
  } catch (err) {
    console.error(`Error in Pair Room logic for ${username}:`, err);
  }

  // Record recent session if guest
  if (roomId !== username) {
    try {
      await RecentSession.findOneAndUpdate(
        { userId: username, roomId },
        { lastJoinedAt: new Date() },
        { upsert: true }
      );
    } catch (err) {
      console.error(`Error tracking recent session:`, err);
    }
  }

  // Send full state snapshot to the joining client (including both personal and peer tasks)
  sendTo(ws, { ...getStateMessage(room, myTodos), peerTodos } as any);

  // Chat is temporary and resets for joining user, so we DO NOT send existing chat history.

  // 1. Notify everyone (including new client) about peer count
  broadcast(room, { type: 'PEER_JOINED', peerCount: room.clients.length });

  // 2. Existing peers learn about the new joiner's name and todos
  const myPeerId = getPeerId(room, ws);
  broadcast(room, { type: 'PEER_NAME', peerId: myPeerId, name: username }, ws);
  if (myTodos && myTodos.length > 0) {
    broadcast(room, { type: 'TODO_UPDATE', peerId: myPeerId, todos: myTodos }, ws);
  }

  // 3. The new joiner learns about existing peers' names and todos
  for (const client of room.clients) {
    if (client.ws !== ws) {
      if (client.displayName) {
        sendTo(ws, { type: 'PEER_NAME', peerId: client.peerId, name: client.displayName });
      }
      if (client.todos && client.todos.length > 0) {
        sendTo(ws, { type: 'TODO_UPDATE', peerId: client.peerId, todos: client.todos });
      }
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
        
        // Persist shared notes to the Pair Room document
        RoomData.findOneAndUpdate(
          { roomId },
          { notes: msg.text, updatedAt: new Date() }
        ).catch(err => console.error(`[DB] Failed to save notes for room ${roomId}:`, err));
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
        
        // Persist to correct field in the Pair Room document
        const isOwner = (username === roomId);
        const updateField = isOwner ? { ownerTodos: msg.todos } : { partnerTodos: msg.todos };

        RoomData.findOneAndUpdate(
          { roomId },
          { ...updateField, updatedAt: new Date() }
        ).catch(err => console.error(`[DB] Failed to save todos for ${username} in room ${roomId}:`, err));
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
