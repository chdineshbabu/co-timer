import type { WebSocket } from 'ws';

// ─── Timer ────────────────────────────────────────────────────────────────────

export type TimerMode = 'pomodoro' | 'short_break' | 'custom' | 'stopwatch';
export type TimerStatus = 'idle' | 'running' | 'paused' | 'finished';

export interface TimerState {
  status: TimerStatus;
  mode: TimerMode;
  /** Duration in milliseconds (0 means infinite/stopwatch) */
  duration: number;
  /** Elapsed milliseconds at the moment of last pause/start */
  elapsed: number;
  /** server timestamp (Date.now()) when the timer was last started; null when paused/idle */
  startedAt: number | null;
}

// ─── Chat ─────────────────────────────────────────────────────────────────────

export interface ChatMessage {
  id: string;
  senderId: string;
  text: string;
  timestamp: number;
}

// ─── Todo ─────────────────────────────────────────────────────────────────────

export type TodoPriority = 'low' | 'medium' | 'high';

export interface Todo {
  id: string;
  text: string;
  done: boolean;
  priority: TodoPriority;
  createdAt: number;
}

// ─── Room ─────────────────────────────────────────────────────────────────────

export interface Client {
  ws: WebSocket;
  peerId: string;
  username: string; // Add authenticated username
  displayName: string;
  todos: Todo[];
}

export interface RoomState {
  id: string;
  clients: Client[];
  timer: TimerState;
  notes: string;
  chat: ChatMessage[];
  createdAt: number;
}

// ─── WebSocket Messages (Client → Server) ─────────────────────────────────────

export interface JoinMessage {
  type: 'JOIN';
  roomId: string;
  peerId: string;
}

export interface StartMessage {
  type: 'START';
  startedAt: number;
}

export interface PauseMessage {
  type: 'PAUSE';
  elapsed: number;
}

export interface ResetMessage {
  type: 'RESET';
}

export interface SetDurationMessage {
  type: 'SET_DURATION';
  duration: number;
  mode: TimerMode;
}

export interface NoteUpdateMessage {
  type: 'NOTE_UPDATE';
  text: string;
}

export interface ChatMessageIncoming {
  type: 'CHAT_MESSAGE';
  id: string;
  text: string;
  timestamp: number;
}

export interface PingMessage {
  type: 'ping';
}

export interface SetDisplayNameMessage {
  type: 'SET_DISPLAY_NAME';
  name: string;
}

/** context: where the peer is typing */
export interface PresenceMessage {
  type: 'PRESENCE';
  context: 'chat' | 'notes' | null;  // null = stopped typing
}

export interface ReactionMessage {
  type: 'REACTION';
  messageId: string;
  emoji: string;
}

export interface TodoUpdateMessage {
  type: 'TODO_UPDATE';
  todos: Todo[];
}

export type IncomingMessage =
  | JoinMessage
  | StartMessage
  | PauseMessage
  | ResetMessage
  | SetDurationMessage
  | NoteUpdateMessage
  | ChatMessageIncoming
  | PingMessage
  | SetDisplayNameMessage
  | PresenceMessage
  | ReactionMessage
  | TodoUpdateMessage;

// ─── WebSocket Messages (Server → Client) ─────────────────────────────────────

export interface StateMessage {
  type: 'STATE';
  timer: TimerState;
  notes: string;
  peerCount: number;
  myTodos?: Todo[];
}

export interface ChatMessageOutgoing {
  type: 'CHAT_MESSAGE';
  id: string;
  senderId: string;
  text: string;
  timestamp: number;
}

export interface PeerJoinedMessage {
  type: 'PEER_JOINED';
  peerCount: number;
}

export interface PeerLeftMessage {
  type: 'PEER_LEFT';
  peerCount: number;
}

export interface RoomFullMessage {
  type: 'ROOM_FULL';
  message: string;
}

export interface ErrorMessage {
  type: 'ERROR';
  message: string;
}

export interface PongMessage {
  type: 'pong';
}

/** Sent to the other peer when someone sets their display name */
export interface PeerNameMessage {
  type: 'PEER_NAME';
  peerId: string;
  name: string;
}

/** Relayed typing presence event */
export interface PresenceOutgoing {
  type: 'PRESENCE';
  peerId: string;
  context: 'chat' | 'notes' | null;
}

/** Relayed emoji reaction */
export interface ReactionOutgoing {
  type: 'REACTION';
  peerId: string;
  messageId: string;
  emoji: string;
}

/** Relayed todo list update */
export interface TodoUpdateOutgoing {
  type: 'TODO_UPDATE';
  peerId: string;
  todos: Todo[];
}

export type OutgoingMessage =
  | StateMessage
  | ChatMessageOutgoing
  | PeerJoinedMessage
  | PeerLeftMessage
  | RoomFullMessage
  | ErrorMessage
  | PongMessage
  | PeerNameMessage
  | PresenceOutgoing
  | ReactionOutgoing
  | TodoUpdateOutgoing;
