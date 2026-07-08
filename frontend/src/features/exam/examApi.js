import axiosInstance from '../../services/axiosInstance';

export const startExamApi = async () => {
  const { data } = await axiosInstance.post('/exam/start');
  return data.data; // { attemptId, questions, timeRemaining, resumed }
};

export const submitExamApi = async (attemptId, answers, timedOut = false) => {
  const { data } = await axiosInstance.post(`/exam/${attemptId}/submit`, {
    answers,
    timedOut,
  });
  return data.data;
};

export const getExamHistoryApi = async () => {
  const { data } = await axiosInstance.get('/exam/history');
  return data.data.history;
};
