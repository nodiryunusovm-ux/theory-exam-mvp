/**
 * Runs the API on this computer with no MongoDB installation needed.
 *
 *   npm run dev:local
 *
 * - Starts a real MongoDB server through `mongodb-memory-server` (the binary
 *   is downloaded once, ~100 MB, into node_modules/.cache).
 * - Data is kept between runs in backend/.local-db (delete it to start over).
 * - On the first run, fills the database with demo topics, questions and an
 *   admin account (see scripts/seed-demo.js).
 * - Ignores MONGO_URI from .env; use `npm run dev` for a real database.
 *
 * MongoDB Compass can connect to: mongodb://127.0.0.1:27018
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { seedDemoIfEmpty, renameLegacyDemoAdmin } from './seed-demo.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = path.join(__dirname, '..', '.local-db');
const DB_NAME = 'theory-exam-mvp';
const PORT = Number(process.env.LOCAL_MONGO_PORT) || 27018;

fs.mkdirSync(DB_PATH, { recursive: true });

// eslint-disable-next-line no-console
console.log('⏳ Starting local MongoDB (the first run downloads it, this can take a few minutes)…');

let mongod;
try {
  mongod = await MongoMemoryServer.create({
    instance: { dbPath: DB_PATH, storageEngine: 'wiredTiger', port: PORT },
  });
} catch (err) {
  // eslint-disable-next-line no-console
  console.error(`❌ Could not start local MongoDB: ${err.message}`);
  // eslint-disable-next-line no-console
  console.error(`   If port ${PORT} is busy, set LOCAL_MONGO_PORT to another port.`);
  process.exit(1);
}

const uri = mongod.getUri(DB_NAME);
process.env.MONGO_URI = uri; // read by src/config/env.js (dotenv won't override it)
// eslint-disable-next-line no-console
console.log(`✅ Local MongoDB is running: ${uri}`);

await mongoose.connect(uri);
await renameLegacyDemoAdmin();
await seedDemoIfEmpty();
await mongoose.disconnect();

const stop = async () => {
  try { await mongod.stop({ doCleanup: false }); } catch { /* already stopped */ }
  process.exit(0);
};
process.on('SIGINT', stop);
process.on('SIGTERM', stop);

await import('../src/server.js');
