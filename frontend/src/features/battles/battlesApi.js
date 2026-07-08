import axiosInstance from '../../services/axiosInstance';

export const createBattleApi = async (topicId) => {
  const { data } = await axiosInstance.post('/battles', { topicId });
  return data.data.battle;
};

export const getBattleByCodeApi = async (code) => {
  const { data } = await axiosInstance.get(`/battles/code/${code}`);
  return data.data.battle;
};

export const joinBattleApi = async (code) => {
  const { data } = await axiosInstance.post(`/battles/join/${code}`);
  return data.data; // { battle, questions }
};

export const getBattleQuestionsApi = async (battleId) => {
  const { data } = await axiosInstance.get(`/battles/${battleId}/questions`);
  return data.data; // { battle, questions }
};

export const submitBattleApi = async (battleId, answers) => {
  const { data } = await axiosInstance.post(`/battles/${battleId}/submit`, { answers });
  return data.data;
};

export const getMyBattlesApi = async () => {
  const { data } = await axiosInstance.get('/battles');
  return data.data.battles;
};

export const getLeaderboardApi = async () => {
  const { data } = await axiosInstance.get('/battles/leaderboard');
  return data.data.leaderboard;
};
