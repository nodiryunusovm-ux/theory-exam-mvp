import app from './app.js';
import { connectDB } from './config/db.js';
import { env } from './config/env.js';
import { ensureAdminFromEnv } from './services/adminBootstrap.service.js';
import { runMigrations } from './services/migrations.service.js';

const startServer = async () => {
  await connectDB();
  await runMigrations();
  await ensureAdminFromEnv();

  app.listen(env.port, () => {
    // eslint-disable-next-line no-console
    console.log(`🚀 Server running in ${env.nodeEnv} mode on port ${env.port}`);
  });
};

startServer();
