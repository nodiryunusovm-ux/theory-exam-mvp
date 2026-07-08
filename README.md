# RoadReady — Driving Theory Exam Prep Platform (MVP)

Phase 1 MVP for a driving theory exam preparation platform. This phase validates
core demand with a landing page, authentication, and a basic dashboard —
**no questions, tests, payments, referrals, or battles yet** (Phase 2).

## Tech Stack

**Frontend:** React 19 + Vite + Tailwind CSS v4 + React Router
**Backend:** Node.js + Express + MongoDB (Mongoose) + JWT

## Project Structure

```
theory-exam-mvp/
├── backend/                 # Express API
│   └── src/
│       ├── config/          # env validation, DB connection
│       ├── models/          # Mongoose schemas
│       ├── routes/          # endpoint definitions
│       ├── controllers/     # req/res handling
│       ├── services/        # business logic
│       ├── middleware/      # auth guard, error handler, validation
│       ├── validators/      # express-validator chains
│       └── utils/           # ApiError, asyncHandler, JWT signing
│
└── frontend/                 # React SPA
    └── src/
        ├── components/
        │   ├── ui/           # Button, Input, Card, Badge, Spinner
        │   └── layout/        # Navbar, Footer, Container
        ├── features/
        │   ├── landing/       # 6 landing page sections
        │   ├── auth/          # Register/Login forms + API calls
        │   └── dashboard/     # StatCard, WelcomeBanner + API calls
        ├── pages/             # route-level screens
        ├── context/           # AuthContext (global session state)
        ├── routes/            # AppRoutes, ProtectedRoute
        ├── services/          # axios instance
        └── hooks/             # useAuth
```

## Prerequisites

- Node.js 18+
- A MongoDB instance — either:
  - Local: [Install MongoDB Community](https://www.mongodb.com/docs/manual/installation/), or
  - Free cloud instance: [MongoDB Atlas](https://www.mongodb.com/cloud/atlas/register)

## Setup

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env
```

Edit `.env` and fill in:
- `MONGO_URI` — your MongoDB connection string
- `JWT_SECRET` — a long random string. Generate one with:
  ```bash
  node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
  ```

Start the API:
```bash
npm run dev
```
The API runs on **http://localhost:5000** by default. Visit `http://localhost:5000/api/health` to confirm it's up.

### 2. Frontend

In a separate terminal:
```bash
cd frontend
npm install
cp .env.example .env
```

The default `.env.example` already points `VITE_API_URL` at `http://localhost:5000/api` — adjust if your backend runs elsewhere.

Start the dev server:
```bash
npm run dev
```
The app runs on **http://localhost:5173**.

### 3. Open the app

Go to `http://localhost:5173` — you should see the landing page. Click **Start Free** to register, which will create a real user in your MongoDB database and redirect you to the dashboard.

## API Reference (Phase 1)

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/api/health` | Public | Health check |
| POST | `/api/auth/register` | Public | Create account → `{ user, token }` |
| POST | `/api/auth/login` | Public | Authenticate → `{ user, token }` |
| GET | `/api/auth/me` | Bearer token | Get current session user |
| GET | `/api/users/dashboard` | Bearer token | Dashboard stats |

All protected routes expect `Authorization: Bearer <token>`.

## User Model

```js
{
  name: String,
  email: String,        // unique, lowercase
  password: String,     // bcrypt-hashed, never returned in API responses
  role: 'user' | 'admin',          // default 'user'
  subscription: 'free' | 'premium', // default 'free'
  xp: Number,            // default 0
  level: Number,         // default 1
  streak: Number,        // default 0
  createdAt, updatedAt
}
```

## Design System

The visual identity ("Open Road") is inspired by highway signage rather than
generic SaaS templates — amber signal/caution color as primary, deep route-green
for success states, asphalt dark sections, and a dashed "route line" motif used
as a recurring structural device. Tokens are defined in `frontend/src/index.css`
via Tailwind v4's `@theme` directive.

## What's Implemented (Phase 1)

- ✅ Landing page (Hero, Features, How It Works, Gamification Preview, Pricing Preview, Final CTA)
- ✅ Registration with validation, bcrypt hashing, email uniqueness
- ✅ Login with JWT issuance
- ✅ Persistent login (session restored from token on page reload)
- ✅ Protected routes (frontend `ProtectedRoute` + backend `protect` middleware)
- ✅ Dashboard with live stats from the API (XP, Level, Streak, Completed Tests, Correct Answer Rate)
- ✅ Mobile responsive throughout
- ✅ Centralized error handling, consistent API response shape

## Explicitly Out of Scope (Phase 2)

Tests/Questions, Payments, Referrals, Battles, Premium plan logic — these are
visually previewed (Gamification & Pricing sections) but not functionally built yet.

## Migrating Old Question Data (if upgrading from an earlier version)

If your database has questions created before the per-question image/video
refactor (old `options[]` field, `imageUrl`, `explanationVideoUrl` on
Question; `videoUrl` on Topic), run the migration script to convert them
to the new schema (`answers[]`, `image{}`, `video{}`).

```bash
cd backend

# 1. Dry run first — shows what WOULD change, writes nothing
npm run migrate:questions

# 2. If the preview looks right, apply for real (writes a backup first)
npm run migrate:questions:apply
```

The script:
- Is **safe to re-run** — already-migrated documents are skipped automatically.
- **Backs up** every Question and Topic document to
  `backend/scripts/backups/<timestamp>/` before writing anything.
- Asks for confirmation before applying (skip with `-- --yes`).
- Reports any topics that still have an old per-topic `videoUrl` — these
  need a manual decision (the new schema has no topic-level video field),
  since there's no reliable way to know which question that video
  belonged to.

## Notes for Production Hardening

This MVP is structured to validate demand quickly. Before scaling beyond an MVP:
- Move JWT from `localStorage` to an httpOnly cookie to reduce XSS exposure
- Add rate limiting on `/api/auth/*` endpoints
- Add automated tests (explicitly excluded from Phase 1 per scope)
- Add request logging / monitoring (Morgan is dev-only currently)
