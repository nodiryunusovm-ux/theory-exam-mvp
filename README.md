# tezzPrava — Driving Theory Exam Prep Platform

Platform for preparing for the driving theory exam, in Uzbek and Russian.
Learners practice by topic, take a timed exam simulation, compete in
head-to-head battles, earn XP and levels, and can upgrade to Premium
through Payme or Click.

## Tech Stack

**Frontend:** React 19 + Vite + Tailwind CSS v4 + React Router
**Backend:** Node.js + Express + MongoDB (Mongoose) + JWT

## Features

- **Topics & practice tests** — 20 random questions per test, options shuffled per attempt; correct answers never leave the server until the test is submitted
- **Exam simulator** (Premium) — 20 questions from all topics, 30-minute timer enforced on the server, pass mark 70%
- **Battles** — invite a friend by code; same questions, different option order; ties are broken by time measured on the server
- **Gamification** — XP, levels, daily streak, leaderboard
- **Free plan limit** — 3 tests per day (Premium: unlimited)
- **Referrals** — +3 days Premium for both sides after the invited friend completes their first test
- **Payments** — Payme (Merchant API) and Click (SHOP API); paid time is added on top of any remaining Premium
- **Password reset by email** (SMTP: Gmail App Password or Resend)
- **Admin panel** — topics, questions (4 answers, 1 correct), images, uploaded videos or YouTube links
- **UZ / RU interface**, light/dark theme

## Project Structure

```
theory-exam-mvp/
├── backend/                 # Express API
│   ├── scripts/             # one-off data migrations
│   └── src/
│       ├── config/          # env validation, DB connection, upload storage
│       ├── models/          # Mongoose schemas
│       ├── routes/          # endpoint definitions
│       ├── controllers/     # req/res handling
│       ├── services/        # business logic (tests, exam, battles, payments…)
│       ├── middleware/      # auth, premium, rate limit, validation, errors
│       ├── validators/      # express-validator chains
│       └── utils/           # ApiError, grading, subscription helpers, JWT
│
└── frontend/                # React SPA
    └── src/
        ├── components/      # ui/ and layout/
        ├── features/        # API clients and feature components
        ├── pages/           # route-level screens
        ├── context/         # auth, language, theme
        ├── i18n/            # uz.js, ru.js
        ├── routes/          # AppRoutes, ProtectedRoute, AdminRoute
        └── services/        # axios instance, media URL helper
```

## Prerequisites

- Node.js 18+
- MongoDB — local, or a free [MongoDB Atlas](https://www.mongodb.com/cloud/atlas/register) cluster

## Quick Start (local, no MongoDB install)

On Windows: install [Node.js LTS](https://nodejs.org), then double-click
**`start-windows.bat`** (instructions in Russian: `ЗАПУСК.txt`). It creates the
`.env` files, installs dependencies, starts the API and the site and opens
http://localhost:5173.

Any OS, by hand:

```bash
cd backend && npm install && cp .env.example .env && npm run dev:local
# in another terminal
cd frontend && npm install && cp .env.example .env && npm run dev
```

`npm run dev:local` starts an embedded MongoDB (downloaded once by
`mongodb-memory-server`), keeps its data in `backend/.local-db`, and on the
first run adds demo data: 3 topics, 15 questions (UZ/RU) and a local admin
account — the credentials are at the top of `backend/scripts/seed-demo.js`.

## Setup

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env
```

Required in `.env`:
- `MONGO_URI` — MongoDB connection string
- `JWT_SECRET` — a long random string:
  ```bash
  node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
  ```
- `CLIENT_URL` — the frontend's URL (CORS, email links, payment return URL)

Optional: SMTP settings (password reset), Payme and Click credentials,
`TRUST_PROXY` (see `.env.example`).

```bash
npm run dev
```

The API runs on **http://localhost:5000**; check `http://localhost:5000/api/health`.

### 2. Frontend

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

The app runs on **http://localhost:5173**.

In development the app always calls same-origin `/api` and `/uploads`, and
the Vite dev server forwards them to the backend that `VITE_API_URL` points
to (default `http://localhost:5000/api`). In a production build the app calls
`VITE_API_URL` directly (e.g. `https://api.example.com/api`), and uploaded
images and videos are loaded from the same host.

### 3. Make yourself an admin

Register in the app, then in MongoDB set `role: "admin"` on your user document.

## Deployment

`render.yaml` describes the API (Render web service) and the site (Render
static site); the database is MongoDB Atlas. Step-by-step guide in Russian,
including a custom domain and switching payments on: **[DEPLOY.md](DEPLOY.md)**.

Production settings worth knowing:
- `CLIENT_URL` can list several site addresses, comma-separated (hosting
  address + your domain); the first is used in email and payment links.
- `ADMIN_EMAIL` / `ADMIN_PASSWORD` create the first admin on an empty database.
- Payme / Click buttons appear only when all of that provider's keys are set.

## Payments

Webhook URLs to register with the providers:

| Provider | URL |
|---|---|
| Payme | `https://<your-api>/api/payment/payme/webhook` |
| Click (Prepare & Complete) | `https://<your-api>/api/payment/click/webhook` |

- **Payme** authenticates with `Basic base64("Paycom:" + PAYME_KEY)`. Use the test key with `PAYME_ENV=test` and the Payme sandbox.
- **Click** requests are verified with the MD5 `sign_string`; on Complete it includes `merchant_prepare_id`.
- Webhooks are excluded from the general rate limit.

## API Overview

All protected routes expect `Authorization: Bearer <token>`.

| Area | Endpoints |
|---|---|
| Auth | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/forgot-password`, `POST /api/auth/reset-password` |
| Dashboard | `GET /api/users/dashboard` |
| Topics | `GET /api/topics`, `GET /api/topics/:id`; admin: `POST`, `PATCH`, `DELETE`, `POST /:id/thumbnail` |
| Questions (admin) | `GET /api/questions?topicId=`, `GET/PATCH/DELETE /api/questions/:id`, image & video upload, YouTube link |
| Tests | `POST /api/tests/start`, `POST /api/tests/:id/submit`, `GET /api/tests/history`, `GET /api/tests/:id/result` |
| Exam (Premium) | `POST /api/exam/start`, `POST /api/exam/:id/submit`, `GET /api/exam/history` |
| Battles | `GET/POST /api/battles`, `GET /api/battles/code/:code`, `POST /api/battles/join/:code`, `GET /api/battles/:id/questions`, `POST /api/battles/:id/submit`, `GET /api/battles/leaderboard` |
| Referral | `GET /api/referral/my-code`, `GET /api/referral/stats` |
| Payment | `GET /api/payment/info`, `POST /api/payment/{payme,click}/checkout`, webhooks above |

Errors look like `{ success: false, message, code?, errors? }`. `code` is set
for cases the UI translates, e.g. `DAILY_LIMIT` and `PREMIUM_REQUIRED`.

## Migrating Old Question Data

If your database has questions from before the per-question image/video
refactor (old `options[]`, `imageUrl`, `explanationVideoUrl` on Question;
`videoUrl` on Topic), convert them to the new schema (`answers[]`, `image{}`, `video{}`):

```bash
cd backend
npm run migrate:questions          # dry run — shows what would change
npm run migrate:questions:apply    # applies, after writing a backup
```

The script is safe to re-run, backs up every Question and Topic to
`backend/scripts/backups/<timestamp>/`, and asks for confirmation (skip with `-- --yes`).

## Production Notes

- Uploaded media is stored on the server's disk (`backend/uploads`). On hosts with an ephemeral disk (Render, Railway, Heroku) use a persistent volume or move media to object storage (Cloudinary, S3).
- Set `TRUST_PROXY` correctly so rate limiting sees real client IPs.
- Consider moving the JWT from `localStorage` to an httpOnly cookie.
- There are no automated tests yet.
