import axiosInstance from '../../services/axiosInstance';

export const getDashboardApi = async () => {
  const { data } = await axiosInstance.get('/users/dashboard');
  return data.data; // { user, stats }
};

export const getTestHistoryApi = async () => {
  const { data } = await axiosInstance.get('/tests/history');
  return data.data.history;
};

export const getProgressApi = async () => {
  const { data } = await axiosInstance.get('/users/progress');
  return data.data; // { readiness, level, mistakes, weakTopics, ... }
};
