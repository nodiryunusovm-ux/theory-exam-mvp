import axios from 'axios';

// Vite exposes env vars prefixed with VITE_ on import.meta.env
const baseURL = import.meta.env.VITE_API_URL || '/api';

const axiosInstance = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Attach the JWT (if present) to every outgoing request.
axiosInstance.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Normalize error responses so calling code can rely on a consistent shape.
axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error.response?.data?.message || error.message || 'Something went wrong. Please try again.';
    const fieldErrors = error.response?.data?.errors || [];
    // Machine-readable reason from the API (e.g. 'DAILY_LIMIT'), for translated messages.
    const code = error.response?.data?.code;
    return Promise.reject({ message, fieldErrors, status: error.response?.status, code });
  }
);

export default axiosInstance;
