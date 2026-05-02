import mongoose, { Schema, Document } from 'mongoose';
import { Todo } from '../types.js';

export interface IRoomData extends Document {
  roomId: string;       // The username of the room owner
  ownerId: string;      // Same as roomId
  partnerId?: string;   // The second participant (guest)
  ownerTodos: Todo[];   // Todos for the owner
  partnerTodos: Todo[]; // Todos for the partner
  notes: string;        // Shared notes
  updatedAt: Date;
}

const RoomDataSchema = new Schema<IRoomData>({
  roomId: { type: String, required: true, unique: true, index: true },
  ownerId: { type: String, required: true },
  userId: { type: String }, // Legacy support
  partnerId: { type: String, default: null },
  ownerTodos: { type: Schema.Types.Mixed, default: [] },
  todos: { type: Schema.Types.Mixed }, // Legacy support
  partnerTodos: { type: Schema.Types.Mixed, default: [] },
  notes: { type: String, default: '' },
  updatedAt: { type: Date, default: Date.now },
});

export const RoomData = mongoose.models.RoomData || mongoose.model<IRoomData>('RoomData', RoomDataSchema);
