// Uploaded images/videos are served by the backend at /uploads/...
// The backend's origin is derived from VITE_API_URL ("https://api.example.com/api"
// → "https://api.example.com"). With the default "/api" it is the same origin,
// which works with the Vite dev proxy and with a reverse proxy in production.
const apiUrl = import.meta.env.VITE_API_URL || '/api';

export const API_ORIGIN = apiUrl.replace(/\/api\/?$/, '');

/** Full URL for a stored media path; absolute URLs (YouTube, CDN) pass through. */
export const mediaUrl = (path) => {
  if (!path) return '';
  if (/^https?:\/\//i.test(path)) return path;
  return `${API_ORIGIN}${path.startsWith('/') ? '' : '/'}${path}`;
};
