import { API_BASE_URL } from '../config/api';

// Uploaded images/videos are served by the backend at /uploads/...
// The backend's origin is derived from the API URL ("https://api.example.com/api"
// → "https://api.example.com"). With "/api" it is the same origin, which works
// with the Vite dev proxy and with a reverse proxy in production.
const apiUrl = API_BASE_URL;

export const API_ORIGIN = apiUrl.replace(/\/api\/?$/, '');

/** Full URL for a stored media path; absolute URLs (YouTube, CDN) pass through. */
export const mediaUrl = (path) => {
  if (!path) return '';
  if (/^https?:\/\//i.test(path)) return path;
  return `${API_ORIGIN}${path.startsWith('/') ? '' : '/'}${path}`;
};
