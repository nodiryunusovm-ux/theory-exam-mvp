import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import path from 'path';
import { fileURLToPath } from 'url';

import { env } from './config/env.js';
import authRoutes from './routes/auth.routes.js';
import userRoutes from './routes/user.routes.js';
import topicRoutes from './routes/topic.routes.js';
import questionRoutes from './routes/question.routes.js';
import testRoutes from './routes/test.routes.js';
import battleRoutes from './routes/battle.routes.js';
import paymentRoutes from './routes/payment.routes.js';
import examRoutes from './routes/exam.routes.js';
import referralRoutes from './routes/referral.routes.js';
import demoRoutes from './routes/demo.routes.js';
import telegramRoutes from './routes/telegram.routes.js';
import { notFound } from './middleware/notFound.middleware.js';
import { errorHandler } from './middleware/error.middleware.js';
import { apiLimiter } from './middleware/rateLimit.middleware.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// Behind a hosting proxy (Render, Railway, Nginx…) every request comes from
// the proxy's IP unless Express trusts X-Forwarded-For. Without this, the
// rate limiters below would count ALL users as one client.
if (env.trustProxy) {
  app.set('trust proxy', env.trustProxy);
}

// --- Core middleware ---
app.use(
  cors({
    origin: env.clientUrls,
    credentials: true,
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

if (env.nodeEnv === 'development') {
  app.use(morgan('dev'));
}

// --- Serve uploaded videos and images statically ---
// Videos support Range requests (needed for video seeking in the browser)
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

// --- Health check ---
app.get('/api/health', (req, res) => {
  res.status(200).json({ success: true, message: 'API is healthy' });
});
// --- Telegram bot webhook: before the general rate limit (Telegram may send many updates) ---
app.use('/api/telegram', telegramRoutes);

// --- General rate limiting for all API routes (auth routes have their own stricter limiter) ---
app.use('/api', apiLimiter);

// --- Routes ---
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/topics', topicRoutes);
app.use('/api/questions', questionRoutes);
app.use('/api/tests', testRoutes);
app.use('/api/battles', battleRoutes);
app.use('/api/payment', paymentRoutes);
app.use('/api/exam', examRoutes);
app.use('/api/referral', referralRoutes);
app.use('/api/demo', demoRoutes);

// --- Error handling (must be last) ---
app.use(notFound);
app.use(errorHandler);

export default app;
