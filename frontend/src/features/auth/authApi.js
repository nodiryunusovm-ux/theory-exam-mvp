import axiosInstance from '../../services/axiosInstance';

export const registerApi = async ({ name, email, password, confirmPassword, referralCode }) => {
  const { data } = await axiosInstance.post('/auth/register', {
    name,
    email,
    password,
    confirmPassword,
    ...(referralCode && { referralCode }),
  });
  return data.data; // { user, token }
};

export const loginApi = async ({ email, password }) => {
  const { data } = await axiosInstance.post('/auth/login', { email, password });
  return data.data; // { user, token }
};

export const getMeApi = async () => {
  const { data } = await axiosInstance.get('/auth/me');
  return data.data; // { user }
};
export const forgotPasswordApi = async (email) => {
  const { data } = await axiosInstance.post('/auth/forgot-password', { email });
  return data.message;
};

export const resetPasswordApi = async ({ email, token, password, confirmPassword }) => {
  const { data } = await axiosInstance.post('/auth/reset-password', {
    email, token, password, confirmPassword,
  });
  return data.message;
};

// ── Log in with Telegram ────────────────────────────────────────────────

/** Whether the server has Telegram login configured (cached for the page's lifetime). */
let telegramConfigPromise = null;
export const getTelegramConfigApi = () => {
  telegramConfigPromise ||= axiosInstance.get('/auth/telegram/config')
    .then(({ data }) => data.data)
    .catch(() => { telegramConfigPromise = null; return { enabled: false }; });
  return telegramConfigPromise;
};

export const getTelegramLoginUrlApi = async ({ state, codeChallenge }) => {
  const { data } = await axiosInstance.post('/auth/telegram/url', { state, codeChallenge });
  return data.data; // { url, redirectUri }
};

export const telegramCallbackApi = async ({ code, codeVerifier, redirectUri, referralCode }) => {
  const { data } = await axiosInstance.post('/auth/telegram/callback', {
    code, codeVerifier, redirectUri,
    ...(referralCode && { referralCode }),
  });
  return data.data; // { user, token, isNew }
};

/** Mini App: sign in with the launch data Telegram signed. */
export const telegramWebAppLoginApi = async (initData, referralCode) => {
  const { data } = await axiosInstance.post('/auth/telegram/webapp', { initData, ...(referralCode && { referralCode }) });
  return data.data; // { user, token, isNew }
};
