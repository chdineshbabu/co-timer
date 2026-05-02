import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

export async function connectDB() {
  try {
    const uri = process.env.MONGODB_URI;
    if (!uri) {
      console.warn('⚠️ MONGODB_URI is not set in .env. Skipping database connection for now.');
      return;
    }
    await mongoose.connect(uri);
    console.log('✅ Connected to MongoDB');
    
    // Clean up extraneous index from previous DB schemas if it exists
    try {
      await mongoose.connection.collection('users').dropIndex('email_1');
    } catch (e) {
      // Ignore if index doesn't exist
    }
  } catch (err) {
    console.error('❌ Failed to connect to MongoDB:', err);
    process.exit(1);
  }
}
