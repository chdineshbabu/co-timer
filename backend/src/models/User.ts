import mongoose, { Schema, Document } from 'mongoose';

export interface IUser extends Document {
  username: string;
  passwordHash: string;
  createdAt: Date;
}

const UserSchema = new Schema<IUser>({
  username: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    minlength: 3,
    maxlength: 30,
  },
  passwordHash: {
    type: String,
    required: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

// Since we are using ES Modules (type: "module"), standard Mongoose model initialization works fine,
// but checking models helps avoid 'OverwriteModelError' in dev environments with hot reload.
export const User = mongoose.models.User || mongoose.model<IUser>('User', UserSchema);
