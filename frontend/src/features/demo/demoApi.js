import axiosInstance from '../../services/axiosInstance';

// Demo test for visitors without an account (no login needed).

export const getDemoInfoApi = async () => {
  const { data } = await axiosInstance.get('/demo/info');
  return data.data; // { available, questionCount, totalQuestions }
};

export const startDemoApi = async () => {
  const { data } = await axiosInstance.post('/demo/start');
  return data.data; // { token, questions }
};

export const checkDemoAnswerApi = async (token, questionId, selectedOption) => {
  const { data } = await axiosInstance.post('/demo/check', { token, questionId, selectedOption });
  return data.data; // { isCorrect, correctOption, explanation_uz, explanation_ru, video }
};

// The last demo result, shown on the registration page.
const RESULT_KEY = 'tezzprava_demo_result';

export const saveDemoResult = (correct, total) => {
  try {
    localStorage.setItem(RESULT_KEY, JSON.stringify({ correct, total, at: Date.now() }));
  } catch { /* storage unavailable: nothing to show later */ }
};

/** Returns { correct, total } if the visitor finished a demo in the last 7 days. */
export const loadDemoResult = () => {
  try {
    const r = JSON.parse(localStorage.getItem(RESULT_KEY) || 'null');
    if (!r || !Number.isInteger(r.correct) || !Number.isInteger(r.total) || r.total <= 0) return null;
    if (Date.now() - r.at > 7 * 86400000) return null;
    return r;
  } catch {
    return null;
  }
};
