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

export const getTelegramLoginUrlApi = async ({ binding, referralCode }) => {
  const { data } = await axiosInstance.post('/auth/telegram/url', {
    binding,
    ...(referralCode && { referralCode }),
  });
  return data.data.url;
};

export const telegramCallbackApi = async ({ code, state, binding }) => {
  const { data } = await axiosInstance.post('/auth/telegram/callback', { code, state, binding });
  return data.data; // { user, token, isNew }
};
