import mongoose from 'mongoose';
import { env } from './env.js';

/**
 * Connects to MongoDB using the configured MONGODB_URI.
 * Skips connection if MONGODB_URI is not defined so the server can still
 * run health checks during initial setup.
 */
export const connectDB = async () => {
  if (!env.mongoUri) {
    console.warn('MONGODB_URI is not set. Skipping database connection.');
    return;
  }

  try {
    const conn = await mongoose.connect(env.mongoUri);
    console.log(`MongoDB connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`MongoDB connection error: ${error.message}`);
    process.exit(1);
  }
};
