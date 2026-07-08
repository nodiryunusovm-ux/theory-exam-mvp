import mongoose from 'mongoose';
import { env } from './env.js';

/**
 * Connects to MongoDB. Exits the process on failure since the API
 * is useless without a database — better to fail loudly at boot
 * than to silently serve 500s on every request.
 */
export const connectDB = async () => {
  try {
    const conn = await mongoose.connect(env.mongoUri);
    // eslint-disable-next-line no-console
    console.log(`✅ MongoDB connected: ${conn.connection.host}`);
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error(`❌ MongoDB connection error: ${error.message}`);
    process.exit(1);
  }
};
