import axiosInstance from '../../services/axiosInstance';

export const getQuestionsApi = async (topicId, page = 1, limit = 50) => {
  const { data } = await axiosInstance.get(`/questions?topicId=${topicId}&page=${page}&limit=${limit}`);
  return data.data; // { questions, total, page, totalPages }
};

export const createQuestionApi = async (body) => {
  const { data } = await axiosInstance.post('/questions', body);
  return data.data.question;
};

export const updateQuestionApi = async (id, body) => {
  const { data } = await axiosInstance.patch(`/questions/${id}`, body);
  return data.data.question;
};

export const deleteQuestionApi = async (id) => {
  await axiosInstance.delete(`/questions/${id}`);
};

// Image
export const uploadQuestionImageApi = async (id, file, altData = {}) => {
  const form = new FormData();
  form.append('image', file);
  if (altData.alt_uz) form.append('alt_uz', altData.alt_uz);
  if (altData.alt_ru) form.append('alt_ru', altData.alt_ru);
  const { data } = await axiosInstance.post(`/questions/${id}/image`, form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data.data.question;
};

export const deleteQuestionImageApi = async (id) => {
  const { data } = await axiosInstance.delete(`/questions/${id}/image`);
  return data.data.question;
};

// Video — file upload
export const uploadQuestionVideoApi = async (id, file, videoData = {}, onProgress) => {
  const form = new FormData();
  form.append('video', file);
  Object.entries(videoData).forEach(([k, v]) => { if (v) form.append(k, v); });
  const { data } = await axiosInstance.post(`/questions/${id}/video`, form, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress: (e) => { if (onProgress) onProgress(Math.round((e.loaded * 100) / e.total)); },
  });
  return data.data.question;
};

// Video — YouTube URL
export const setYoutubeVideoApi = async (id, youtubeUrl, videoData = {}) => {
  const { data } = await axiosInstance.post(`/questions/${id}/video-youtube`, {
    youtubeUrl, ...videoData,
  });
  return data.data.question;
};

export const deleteQuestionVideoApi = async (id) => {
  const { data } = await axiosInstance.delete(`/questions/${id}/video`);
  return data.data.question;
};
