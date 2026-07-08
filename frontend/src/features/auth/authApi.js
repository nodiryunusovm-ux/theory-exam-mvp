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
