import axiosInstance from '../../services/axiosInstance';

export const getTopicsApi = async () => {
  const { data } = await axiosInstance.get('/topics');
  return data.data.topics;
};

export const getTopicApi = async (id) => {
  const { data } = await axiosInstance.get(`/topics/${id}`);
  return data.data.topic;
};

export const createTopicApi = async (body) => {
  const { data } = await axiosInstance.post('/topics', body);
  return data.data.topic;
};

export const updateTopicApi = async (id, body) => {
  const { data } = await axiosInstance.patch(`/topics/${id}`, body);
  return data.data.topic;
};

export const deleteTopicApi = async (id) => {
  await axiosInstance.delete(`/topics/${id}`);
};

export const uploadTopicThumbnailApi = async (id, file) => {
  const form = new FormData();
  form.append('thumbnail', file);
  const { data } = await axiosInstance.post(`/topics/${id}/thumbnail`, form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data.data.topic;
};
