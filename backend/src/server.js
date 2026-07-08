import app from './app.js';
import { connectDB } from './config/db.js';
import { env } from './config/env.js';

const startServer = async () => {
  await connectDB();

  app.listen(env.port, () => {
    // eslint-disable-next-line no-console
    console.log(`🚀 Server running in ${env.nodeEnv} mode on port ${env.port}`);
  });
};

startServer();
