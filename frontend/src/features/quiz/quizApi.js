import axiosInstance from '../../services/axiosInstance';

export const startTestApi = async (topicId) => {
  const { data } = await axiosInstance.post('/tests/start', { topicId });
  return data.data; // { attemptId, questions, topicTitle }
};

/** A test of the questions answered wrong last time (any topic). */
export const startMistakesTestApi = async () => {
  const { data } = await axiosInstance.post('/tests/mistakes/start');
  return data.data; // { attemptId, questions, mode: 'mistakes' }
};

export const submitTestApi = async (attemptId, answers) => {
  const { data } = await axiosInstance.post(`/tests/${attemptId}/submit`, { answers });
  return data.data; // full result object
};

export const getTestHistoryApi = async () => {
  const { data } = await axiosInstance.get('/tests/history');
  return data.data.history;
};
