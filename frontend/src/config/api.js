// Base URL of the backend API.
//
// In development (`npm run dev`) the app always calls same-origin "/api":
// the Vite dev server forwards /api and /uploads to the backend named in
// VITE_API_URL (see vite.config.js). No cross-origin requests, so it works
// in any browser and over the local network.
//
// In production builds VITE_API_URL is used as-is, e.g.
// "https://api.example.com/api". Leave it unset only when a reverse proxy
// serves the API on the same origin under /api.
export const API_BASE_URL = import.meta.env.DEV
  ? '/api'
  : import.meta.env.VITE_API_URL || '/api';
