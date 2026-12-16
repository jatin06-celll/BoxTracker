import mongoose from 'mongoose';
import { logger } from '../utils/logger.js';

const READY_STATE_MAP: Record<number, string> = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting'
};

/**
 * Connects Mongoose to MongoDB with sensible timeouts.
 */
export async function connectDatabase(mongoUri: string): Promise<typeof mongoose> {
  if (!mongoUri) {
    throw new Error('Cannot connect to MongoDB: MONGODB_URI is missing.');
  }

  mongoose.set('strictQuery', true);

  await mongoose.connect(mongoUri, {
    serverSelectionTimeoutMS: 5000
  });

  logger.info('MongoDB connected', {
    host: mongoose.connection.host,
    name: mongoose.connection.name
  });

  return mongoose;
}

/**
 * Gracefully closes the active Mongoose connection.
 */
export async function disconnectDatabase(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    logger.info('MongoDB disconnected', {});
  }
}

/**
 * Returns current MongoDB connection state metadata.
 */
export function getDatabaseState() {
  const readyState = mongoose.connection.readyState;
  return {
    status: READY_STATE_MAP[readyState] ?? 'unknown',
    readyState
  };
}
