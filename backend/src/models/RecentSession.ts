import mongoose, { Schema, Document } from 'mongoose';

export interface IRecentSession extends Document {
  userId: string;    // The username of the participant
  roomId: string;    // The username of the room they joined
  lastJoinedAt: Date;
}

const RecentSessionSchema = new Schema<IRecentSession>({
  userId: { type: String, required: true, index: true },
  roomId: { type: String, required: true },
  lastJoinedAt: { type: Date, default: Date.now },
});

// One record per user per room
RecentSessionSchema.index({ userId: 1, roomId: 1 }, { unique: true });

export const RecentSession = mongoose.models.RecentSession || mongoose.model<IRecentSession>('RecentSession', RecentSessionSchema);
